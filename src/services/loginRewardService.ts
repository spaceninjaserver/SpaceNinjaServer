import type { IInventoryChanges } from "../types/purchaseTypes.ts";
import type { TAccountDocument } from "./loginService.ts";
import type { ILegacyLoginReward } from "../types/loginTypes.ts";
import type { TEquipmentKey } from "../types/inventoryTypes/inventoryTypes.ts";
import { getRandomElement, getRandomReward, mixSeeds, SRng } from "./rngService.ts";
import type { TInventoryDatabaseDocument } from "../models/inventoryModels/inventoryModel.ts";
import { addBooster, updateCurrency } from "./inventoryService.ts";
import { handleStoreItemAcquisition } from "./purchaseService.ts";
import {
    ExportBoosters,
    ExportRecipes,
    ExportWarframes,
    ExportWeapons,
    type TRarity
} from "warframe-public-export-plus";
import {
    fromStoreItem,
    getBoosterPack,
    getLegacyLoginRewardsManifest,
    getXpPerRankSquared,
    toStoreItem
} from "./itemDataService.ts";
import { logger } from "../utils/logger.ts";
import gameToBuildVersionInt from "../constants/gameToBuildVersionInt.ts";
import { wikiDateToBuildVersionInt } from "../helpers/versionHelper.ts";

export interface ILoginRewardsReponse {
    DailyTributeInfo: {
        Rewards?: ILoginReward[]; // only set on first call of the day
        IsMilestoneDay?: boolean;
        IsChooseRewardSet?: boolean;
        IsHiddenRewardSet?: boolean; // Seems to be the ~U18 equivalent of IsChooseRewardSet
        LoginDays?: number; // when calling multiple times per day, this is already incremented to represent "tomorrow"
        NextMilestoneReward?: "";
        NextMilestoneDay?: number; // seems to not be used if IsMilestoneDay
        HasChosenReward?: boolean;
        NewInventory?: IInventoryChanges;
        ChosenReward?: ILoginReward;
    };
    LastLoginRewardDate?: number; // only set on first call of the day; today at 0 UTC
}

export interface ILoginReward {
    //_id: IOid;
    RewardType: string;
    //CouponType: "CPT_PLATINUM";
    Icon?: string;
    ItemType?: string; // pre-daily tribute
    StoreItemType: string; // uniquely identifies the reward
    //ProductCategory: "Pistols";
    Amount: number;
    ScalingMultiplier: number;
    //Durability: "COMMON";
    //DisplayName: "";
    Duration?: number;
    //CouponSku: number;
    //Rarity: number;
    Transmission: string;
    HiddenSetIndex?: number; // pre-U23.10, unsure what for
}

const scaleAmount = (day: number, amount: number, scalingMultiplier: number): number => {
    const divisor = 200 / (amount * scalingMultiplier);
    return amount + Math.min(day, 3000) / divisor;
};

// Always produces the same result for the same account _id & LoginDays pair.
export const isLoginRewardAChoice = (account: TAccountDocument): boolean => {
    const accountSeed = parseInt(account._id.toString().substring(16), 16);
    const rng = new SRng(mixSeeds(accountSeed, account.LoginDays));
    return rng.randomFloat() < 0.25;
};

// Always produces the same result for the same account _id & LoginDays pair.
export const getRandomLoginRewards = async (
    account: TAccountDocument,
    inventory: TInventoryDatabaseDocument,
    buildVersion: number
): Promise<ILoginReward[]> => {
    const accountSeed = parseInt(account._id.toString().substring(16), 16);
    const rng = new SRng(mixSeeds(accountSeed, account.LoginDays));
    const pick_a_door = rng.randomFloat() < 0.25;
    const rewards = [await getRandomLoginReward(rng, account.LoginDays, inventory, buildVersion)];
    if (pick_a_door) {
        do {
            const reward = await getRandomLoginReward(rng, account.LoginDays, inventory, buildVersion);
            if (!rewards.find(x => x.StoreItemType == reward.StoreItemType)) {
                rewards.push(reward);
            }
        } while (rewards.length != 3);
    }
    return rewards;
};

const getRandomLoginReward = async (
    rng: SRng,
    day: number,
    inventory: TInventoryDatabaseDocument,
    buildVersion: number
): Promise<ILoginReward> => {
    const filteredPool = randomRewards.filter(r => {
        return !r.minBuildVersionInt || buildVersion >= r.minBuildVersionInt;
    });
    const resultPool: (ILoginReward & { probability: number })[] = [];
    const rarityCounts: Record<TRarity, number> = { COMMON: 0, UNCOMMON: 0, RARE: 0, LEGENDARY: 0 };
    for (const entry of filteredPool) {
        ++rarityCounts[entry.Rarity];
    }
    for (const entry of filteredPool) {
        resultPool.push({
            ...entry,
            probability: randomRewardsWeights[entry.Rarity] / rarityCounts[entry.Rarity]
        });
    }
    const reward = rng.randomReward(resultPool)!;
    //const reward = randomRewards.find(x => x.RewardType == "RT_BOOSTER")!;
    let storeItemType: string = reward.StoreItemType;
    if (reward.RewardType == "RT_RANDOM_RECIPE") {
        const masteredItems = new Set();
        for (const entry of inventory.XPInfo) {
            masteredItems.add(entry.ItemType);
        }
        const unmasteredItems = new Set();
        for (const [uniqueName, data] of Object.entries(ExportWeapons)) {
            if (
                data.totalDamage != 0 &&
                data.variantType == "VT_NORMAL" &&
                !masteredItems.has(uniqueName) &&
                data.introducedAt
            ) {
                if (buildVersion >= wikiDateToBuildVersionInt(data.introducedAt)) {
                    unmasteredItems.add(uniqueName);
                }
            }
        }
        for (const [uniqueName, data] of Object.entries(ExportWarframes)) {
            if (data.variantType == "VT_NORMAL" && !masteredItems.has(uniqueName) && data.introducedAt) {
                if (buildVersion >= wikiDateToBuildVersionInt(data.introducedAt)) {
                    unmasteredItems.add(uniqueName);
                }
            }
        }
        const eligibleRecipes: string[] = [];
        for (const [uniqueName, recipe] of Object.entries(ExportRecipes)) {
            if (!recipe.excludeFromMarket && unmasteredItems.has(recipe.resultType)) {
                eligibleRecipes.push(uniqueName);
            }
        }
        if (eligibleRecipes.length == 0) {
            // This account has all applicable warframes and weapons already mastered (filthy cheater), need a different reward.
            return await getRandomLoginReward(rng, day, inventory, buildVersion);
        }
        storeItemType = toStoreItem(rng.randomElement(eligibleRecipes)!);
    } else if (reward.StoreItemType == "/Lotus/StoreItems/Types/BoosterPacks/LoginRewardRandomProjection") {
        const boosterPackType =
            buildVersion >= gameToBuildVersionInt["18.16.0"]
                ? "/Lotus/Types/BoosterPacks/LoginRewardRandomProjection"
                : "/Lotus/Types/BoosterPacks/RandomKey";
        const boosterPack = await getBoosterPack(boosterPackType, buildVersion);
        storeItemType = toStoreItem(rng.randomElement(boosterPack!.components)!.Item);
    }
    return {
        //_id: toOid(new Types.ObjectId()),
        RewardType: reward.RewardType,
        //CouponType: "CPT_PLATINUM",
        Icon: reward.Icon ?? "",
        ItemType: storeItemType ? fromStoreItem(storeItemType) : "",
        StoreItemType: storeItemType,
        //ProductCategory: "Pistols",
        Amount: reward.Duration
            ? 1
            : Math.round(
                  scaleAmount(day, reward.Amount, reward.ScalingMultiplier) *
                      (inventory.dailyTributeRewardMultiplier ?? 1)
              ),
        ScalingMultiplier: reward.ScalingMultiplier,
        //Durability: "COMMON",
        //DisplayName: "",
        Duration: reward.Duration
            ? Math.round(
                  reward.Duration *
                      scaleAmount(day, 1, reward.ScalingMultiplier) *
                      (inventory.dailyTributeRewardMultiplier ?? 1)
              )
            : 0,
        //CouponSku: 0,
        //Rarity: 0,
        Transmission: reward.Transmission
    };
};

export const claimLoginReward = async (
    inventory: TInventoryDatabaseDocument,
    reward: ILoginReward
): Promise<IInventoryChanges> => {
    switch (reward.RewardType) {
        case "RT_RESOURCE":
        case "RT_STORE_ITEM":
        case "RT_RECIPE":
        case "RT_RANDOM_RECIPE":
            return (await handleStoreItemAcquisition(reward.StoreItemType, inventory, reward.Amount, undefined, true))
                .InventoryChanges;

        case "RT_CREDITS":
            return updateCurrency(inventory, -reward.Amount, false);

        case "RT_BOOSTER": {
            logger.debug(`claim login reward`, reward); // all other paths already log in some other way
            const ItemType = ExportBoosters[reward.StoreItemType].typeName;
            const ExpiryDate = 3600 * reward.Duration!;
            addBooster(ItemType, ExpiryDate, inventory);
            return {
                Boosters: [{ ItemType, ExpiryDate }]
            };
        }
    }
    throw new Error(`unknown login reward type: ${reward.RewardType}`);
};

export const setAccountGotLoginRewardToday = (
    account: TAccountDocument,
    inventory: Pick<TInventoryDatabaseDocument, "incrementDailyTributeBy50">
): void => {
    if (inventory.incrementDailyTributeBy50) {
        account.LoginDays = Math.max(50, (Math.trunc(account.LoginDays / 50) + 1) * 50);
    } else {
        account.LoginDays += 1;
    }
    account.LastLoginRewardDate = Math.trunc(Date.now() / 86400000) * 86400;
};

export const setAccountGotLegacyLoginRewardToday = (account: TAccountDocument): void => {
    const today = Math.trunc(Date.now() / 86400000) * 86400;
    account.LegacyLoginStreak = account.LastLegacyLoginRewardDate == today - 86400 ? account.LegacyLoginStreak + 1 : 1;
    account.LastLegacyLoginRewardDate = today;
};

const randomRewardsWeights: Record<TRarity, number> = {
    COMMON: 151,
    UNCOMMON: 44, // only used by pre-U18 rewards
    RARE: 4,
    LEGENDARY: 0
};

const randomRewards: (ILoginReward & { Rarity: TRarity; minBuildVersionInt?: number })[] = [
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/MiscItems/OxiumAlloy",
        Amount: 100,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Ordis/DDayTribOrdis",
        minBuildVersionInt: gameToBuildVersionInt["12.1.2"] // Should be U11.9
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Gallium",
        Amount: 1,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo"
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/Research/ChemFragment",
        Amount: 2,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo",
        minBuildVersionInt: gameToBuildVersionInt["8.0.0"]
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Morphic",
        Amount: 1,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo"
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/Research/EnergyFragment",
        Amount: 2,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo",
        minBuildVersionInt: gameToBuildVersionInt["8.0.0"]
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/MiscItems/NeuralSensor",
        Amount: 1,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo"
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/Research/BioFragment",
        Amount: 2,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo",
        minBuildVersionInt: gameToBuildVersionInt["8.0.0"]
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Neurode",
        Amount: 1,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo"
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/MiscItems/OrokinCell",
        Amount: 1,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo"
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Cryotic",
        Amount: 50,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo",
        minBuildVersionInt: gameToBuildVersionInt["15.0.0"] // Should be U14.5
    },
    {
        RewardType: "RT_RESOURCE",
        StoreItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Tellurium",
        Amount: 1,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Darvo/DDayTribDarvo",
        minBuildVersionInt: gameToBuildVersionInt["15.14.1"] // Should be U15.7.2
    },
    {
        RewardType: "RT_CREDITS",
        StoreItemType: "",
        Icon: "/Lotus/Interface/Icons/StoreIcons/Currency/CreditsLarge.png",
        Amount: 10000,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Simaris/DDayTribSmrs"
    },
    {
        RewardType: "RT_BOOSTER",
        StoreItemType: "/Lotus/Types/StoreItems/Boosters/AffinityBoosterStoreItem",
        Amount: 1,
        ScalingMultiplier: 2,
        Duration: 3,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Simaris/DDayTribSmrs"
    },
    {
        RewardType: "RT_BOOSTER",
        StoreItemType: "/Lotus/Types/StoreItems/Boosters/CreditBoosterStoreItem",
        Amount: 1,
        ScalingMultiplier: 2,
        Duration: 3,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Simaris/DDayTribSmrs"
    },
    {
        RewardType: "RT_BOOSTER",
        StoreItemType: "/Lotus/Types/StoreItems/Boosters/ResourceAmountBoosterStoreItem",
        Amount: 1,
        ScalingMultiplier: 2,
        Duration: 3,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Simaris/DDayTribSmrs",
        minBuildVersionInt: gameToBuildVersionInt["11.1.3"] // Wiki says its in game since Vanilla
    },
    {
        RewardType: "RT_BOOSTER",
        StoreItemType: "/Lotus/Types/StoreItems/Boosters/ResourceDropChanceBoosterStoreItem",
        Amount: 1,
        ScalingMultiplier: 2,
        Duration: 3,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Simaris/DDayTribSmrs",
        minBuildVersionInt: gameToBuildVersionInt["11.1.3"] // Wiki says its in game since Vanilla
    },
    {
        RewardType: "RT_STORE_ITEM",
        StoreItemType: "/Lotus/StoreItems/Upgrades/Mods/FusionBundles/RareFusionBundle",
        Amount: 1,
        ScalingMultiplier: 1,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Maroo/DDayTribMaroo",
        minBuildVersionInt: gameToBuildVersionInt["18.18.0"]
    },
    {
        RewardType: "RT_RECIPE",
        StoreItemType: "/Lotus/StoreItems/Types/Recipes/Components/FormaBlueprint",
        Amount: 1,
        ScalingMultiplier: 0.5,
        Rarity: "RARE",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Maroo/DDayTribMaroo"
    },
    {
        RewardType: "RT_RANDOM_RECIPE",
        StoreItemType: "",
        Amount: 1,
        ScalingMultiplier: 0,
        Rarity: "COMMON",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Teshin/DDayTribTeshin"
    },
    {
        RewardType: "RT_STORE_ITEM",
        StoreItemType: "/Lotus/StoreItems/Types/BoosterPacks/LoginRewardRandomProjection",
        Amount: 1,
        ScalingMultiplier: 1,
        Rarity: "RARE",
        Transmission: "/Lotus/Sounds/Dialog/DailyTribute/Ordis/DDayTribOrdis"
    }
];

export const legacyMilestones: (ILoginReward & { minBuildVersionInt?: number })[] = [
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/LoginPackA",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/SundialGun/SundialPistol",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/LoginPackB",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Upgrades/Mods/Melee/Expert/WeaponFireRateModExpert",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/LoginPackC",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/SunDialAxe/SundialAxeWeapon",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["18.16.0"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/LoginPackD",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Upgrades/Mods/Warframe/Expert/VigorModExpert",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/LoginPackE",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/LoginPrimary/SundialRifle",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["18.16.0"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/LoginPackF",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/PrimedShredMod",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["21.0.0"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Language/Bundles/LoginPackGName",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["22.0.0"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/SwordsAndBoards/SundialSwordBoard/SundialBoardSword",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["22.2.4"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/Login750Pack",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["22.6.0.1"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/TnSundialCape",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["22.10.1"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/Login850Pack",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["22.16.0"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/StoreItems/Upgrades/Mods/Warframe/Expert/AvatarKnockdownResistanceModExpert",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: ""
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/Login950Pack",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["23.2.0"]
    },
    {
        RewardType: "RT_STORE_ITEM",
        Icon: "",
        StoreItemType: "/Lotus/Types/StoreItems/Packages/SundialArmorBundle",
        Amount: 1,
        ScalingMultiplier: 1,
        Duration: 0,
        Transmission: "",
        minBuildVersionInt: gameToBuildVersionInt["23.9.1"]
    }
];

export const getLegacyLoginRewards = async (
    loginStreak: number,
    inventory: TInventoryDatabaseDocument,
    buildVersion: number
): Promise<ILegacyLoginReward[]> => {
    const tier = loginStreak >= 7 ? 3 : loginStreak >= 3 ? 2 : 1;
    const manifest = await getLegacyLoginRewardsManifest(buildVersion);
    const pool = manifest
        .filter(reward => reward.Tier == tier)
        .map(reward => ({
            ...reward,
            Amount: Math.max(1, Math.round(reward.Amount * (inventory.dailyTributeRewardMultiplier ?? 1)))
        }));
    if (buildVersion < gameToBuildVersionInt["5.2.0"]) {
        for (const reward of pool) {
            if (reward.RewardType == "RT_ITEM_XP") {
                const items = inventory[reward.ProductCategory as TEquipmentKey].filter(({ ItemType, XP }) => {
                    const introducedAt = (
                        (ExportWarframes[ItemType] ?? ExportWeapons[ItemType]) as { introducedAt?: number } | undefined
                    )?.introducedAt;
                    return (
                        !!introducedAt &&
                        buildVersion >= wikiDateToBuildVersionInt(introducedAt) &&
                        (XP ?? 0) < getXpPerRankSquared(ItemType) * 30 ** 2
                    );
                });
                reward.ItemType = getRandomElement(items)?.ItemType ?? "";
            }
        }
        const usableRewards = pool.filter(reward => reward.RewardType != "RT_ITEM_XP" || reward.ItemType);
        while (usableRewards.length < 3) {
            usableRewards.push(...usableRewards);
        }
        return usableRewards;
    }
    if (buildVersion < gameToBuildVersionInt["8.0.0"]) {
        // client picks from the pool itself: U5.1 lets choose 1 of 3, later versions roll by rarity
        return pool;
    }
    return [
        getRandomReward(pool.map(reward => ({ reward, probability: randomRewardsWeights[reward.Rarity] })))!.reward
    ];
};

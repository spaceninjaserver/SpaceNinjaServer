import { allDailyAffiliationKeys } from "../helpers/dailyAffiliationHelpers.ts";
import type {
    IMissionReward as IMissionRewardExternal,
    IRegion,
    IReward,
    TMissionDeck,
    TMissionType,
    TRarity
} from "warframe-public-export-plus";
import {
    ExportAnimals,
    ExportEnemies,
    ExportFusionBundles,
    ExportGear,
    ExportRelics,
    ExportRewards,
    ExportRecipes,
    ExportResources
} from "warframe-public-export-plus";
import type { IMissionInventoryUpdateRequest, IRewardInfo } from "../types/requestTypes.ts";
import { logger } from "../utils/logger.ts";
import type { IRngResult } from "./rngService.ts";
import { SRng, generateRewardSeed, getRandomElement, getRandomInt, getRandomReward } from "./rngService.ts";
import type {
    IDailyAffiliations,
    ILastSortieRewardDatabase,
    IMission,
    IWeeklyMissionChallengeInfo,
    TEquipmentKey
} from "../types/inventoryTypes/inventoryTypes.ts";
import { equipmentKeys } from "../types/inventoryTypes/inventoryTypes.ts";
import {
    addBooster,
    addCalendarProgress,
    addChallenges,
    addConsumables,
    addCrewShipAmmo,
    addCrewShipRawSalvage,
    addEmailItem,
    addFocusXpIncreases,
    addFusionPoints,
    addFusionTreasures,
    addItem,
    addKahlProgress,
    addLevelKeys,
    addLoreFragmentScans,
    addMiscItem,
    addMiscItems,
    addMiscItemsComplex,
    addMissionComplete,
    addMods,
    addRecipes,
    addShipDecorations,
    addSkin,
    addStanding,
    applyClientEquipmentUpdates,
    combineInventoryChanges,
    CurrencyType,
    ensureUserHasSteelPathRewards,
    getDialogue,
    giveNemesisPetRecipe,
    giveNemesisWeaponRecipe,
    giveThousandYearFishDeco,
    isEligibleForThousandYearFishDeco,
    processGoalProgressUpdates,
    resetKahlWeeklyMission,
    updateCurrency,
    updateEntratiVault,
    updateIncentiveStates,
    takeUnfoldedRiven,
    updateSyndicate
} from "./inventoryService.ts";
import { addQuestKey, updateQuestKey } from "./questService.ts";
import { Types } from "mongoose";
import type { IAffiliationMods, IInventoryChanges } from "../types/purchaseTypes.ts";
import {
    eidolonIncursionRewards,
    fromStoreItem,
    isStoreItem,
    getFusionCoreTypeName,
    getKey,
    getLevelKeyRewards,
    getMissionDeck,
    getRegion,
    getSortieRewards,
    getSortieRewardsManifest,
    getUpgrade,
    supplementalRecipes,
    toStoreItem
} from "./itemDataService.ts";
import type { TInventoryDatabaseDocument } from "../models/inventoryModels/inventoryModel.ts";
import { getEntriesUnsafe } from "../utils/ts-utils.ts";
import { catBreadHash } from "../helpers/stringHelpers.ts";
import { handleStoreItemAcquisition } from "./purchaseService.ts";
import type { IMissionCredits, IMissionReward, INemesisTaxInfo, IRecoveredItemInfo } from "../types/missionTypes.ts";
import { crackRelic, ensureRelicRewardIsCorrect } from "../helpers/relicHelper.ts";
import { createMessage } from "./inboxService.ts";
import {
    generateNemesisProfile,
    getFallbackHelmet,
    getInfestedLichItemRewards,
    getInfNodes,
    getKillTokenRewardCount,
    getNemesisManifest,
    getNemesisPasscode,
    getNemesisTaxInfo
} from "../helpers/nemesisHelpers.ts";
import { Loadout } from "../models/inventoryModels/loadoutModel.ts";
import {
    getLiteSortie,
    getLegacySortie,
    getSortie,
    LEGACY_SORTIE_ASSASSINATION,
    getWorldState,
    populateConstructionEvents,
    idToBountyCycle,
    idToWeek,
    pushClassicBounties,
    getAlertByOid,
    getNodeFromGalleonRescueAlertOid
} from "./worldStateService.ts";
import { config, shouldDoServerQol } from "./configService.ts";
import { unixTimesInMs } from "../constants/timeConstants.ts";
import libraryDailyTasks from "../../static/fixed_responses/libraryDailyTasks.json" with { type: "json" };
import type { IGoal, ISyndicateJob, ISyndicateMissionInfo } from "../types/worldStateTypes.ts";
import { convertFromLegacyFingerprint, fromOid, idToDay, toObjectId, toOid2 } from "../helpers/inventoryHelpers.ts";
import type { TAccountDocument } from "./loginService.ts";
import type { ITypeCount } from "../types/commonTypes.ts";
import type { IEquipmentClient } from "../types/equipmentTypes.ts";
import { Guild } from "../models/guildModel.ts";
import { handleGuildGoalProgress } from "./guildService.ts";
import { importLoadOutConfig } from "./importService.ts";
import gameToBuildVersionInt from "../constants/gameToBuildVersionInt.ts";
import { getInvasionByOid, updateQualifyingInvasions } from "./invasionService.ts";
import { libraryTargetToAvatar } from "../constants/synthesis.ts";
import { nightwalkEmailItems } from "../constants/emailItems.ts";
import { buildVersionToInt, wikiDateToBuildVersionInt } from "../helpers/versionHelper.ts";
import baro from "../constants/baro.ts";
import { duviriBonusRewards, eDuviriTier } from "../constants/duviri.ts";

const unpackDuviriTier = (T: number = 0): { tier: number; bonusTier: number } => {
    const tier = T % 64;
    // The Circuit sends the stage number instead of a bonus tier.
    return {
        tier,
        bonusTier: tier == eDuviriTier.ENDLESS_INTRINSICS || tier == eDuviriTier.ENDLESS_BOON ? 0 : Math.trunc(T / 64)
    };
};

const getRotations = async (
    rewardInfo: IRewardInfo,
    buildVersion: number,
    tierOverride?: number
): Promise<number[]> => {
    // For Spy missions, e.g. 3 vaults cracked = A, B, C
    if (rewardInfo.VaultsCracked) {
        const rotations: number[] = [];
        for (let i = 0; i != rewardInfo.VaultsCracked; ++i) {
            rotations.push(Math.min(i, 2));
        }
        return rotations;
    }

    // For isleweaver, simply roll A & B. (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/3182)
    const { tier } = unpackDuviriTier(rewardInfo.T);
    if (tier == eDuviriTier.MURMURINVASIONFINAL_REWARDS || tier == eDuviriTier.STEELMURMURINVASIONFINAL_REWARDS) {
        return [0, 1];
    }

    const region = await getRegion(rewardInfo.node, buildVersion);
    const missionType: TMissionType | undefined = region?.missionType;

    // Disruption uses 'rewardTierOverrides' to tell us (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/2599)
    // Note that this may stick in lab conquest so we need to filter by mission type (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/2768)
    if (missionType == "MT_ARTIFACT") {
        return rewardInfo.rewardTierOverrides ?? [];
    }

    if (missionType == "MT_RESCUE" && rewardInfo.rewardTier !== undefined) {
        return [rewardInfo.rewardTier];
    }

    // For Oldpeace 12MinWar missions
    // e.g. "CustomEOMTags":["12MinWarNumObjectives0"] & "CustomEOMTags":["12MinWarObjectiveComplete1","12MinWarObjectiveComplete2","12MinWarObjectiveComplete3","12MinWarNumObjectives9"]
    if (rewardInfo.CustomEOMTags) {
        const CustomEOMTags = rewardInfo.CustomEOMTags;
        if (CustomEOMTags[CustomEOMTags.length - 1].substring(0, 21) == "12MinWarNumObjectives") {
            // after the task is completed, you will receive 1 C round reward
            const rotations = [2];
            for (let a = 1; a < CustomEOMTags.length; ++a) {
                // For each 3 commands completed, CustomEOMTags + 1, you will receive 1 A round reward
                // e.g. rotations == [2] & [2, 0, 0, 0]
                rotations.push(0);
            }
            for (let b = 0; b < Number(CustomEOMTags[CustomEOMTags.length - 1].substring(21)); ++b) {
                // for each 1 command completed, 12MinWarNumObjectives + 1, you will receive 1 B round reward
                // e.g. rotations == [2] & [2, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1]
                rotations.push(1);
            }
            return rotations;
        }
    }

    if (rewardInfo.node == "SolNode105" && shouldDoServerQol("tylRegorDropsTwoEquinoxParts", buildVersion)) {
        // U42 QoL change:
        // Defeating Tyl Regor now rewards two Equinox Component Blueprints — one guaranteed for the Night and Day Aspect each.
        return [0, 1];
    }

    // 'rewardQualifications' may stick from previous missions for non-endless missions done after them
    // - via railjack (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/2586, https://onlyg.it/OpenWF/SpaceNinjaServer/issues/2612)
    // - via lab conquest (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/2768)
    switch (region?.missionName) {
        case "/Lotus/Language/Missions/MissionName_Railjack":
        case "/Lotus/Language/Missions/MissionName_RailjackVolatile":
        case "/Lotus/Language/Missions/MissionName_RailjackExterminate":
        case "/Lotus/Language/Missions/MissionName_RailjackAssassinate":
        case "/Lotus/Language/Missions/MissionName_Assassination":
        case "/Lotus/Language/Missions/MissionName_Exterminate":
            return [0];
    }

    const rotationCount = rewardInfo.rewardQualifications?.length || 0;

    // Empty or absent rewardQualifications should not give rewards when:
    // - Completing only 1 zone of (E)SO (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/1823)
    // - Aborting a railjack mission (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/1741)
    if (rotationCount == 0 && missionType != "MT_ENDLESS_EXTERMINATION" && missionType != "MT_RAILJACK") {
        return [0];
    }

    const rotationPattern =
        tierOverride === undefined
            ? [0, 0, 1, 2] // A, A, B, C
            : [tierOverride];
    const rotatedValues = [];

    for (let i = 0; i < rotationCount; i++) {
        rotatedValues.push(rotationPattern[i % rotationPattern.length]);
    }

    return rotatedValues;
};

const getRandomRewardByChance = (pool: readonly IReward[], rng?: SRng): IRngResult | undefined => {
    if (rng) {
        const res = rng.randomReward(pool as readonly IRngResult[]);
        rng.randomFloat(); // something related to rewards multiplier
        return res;
    }
    return getRandomReward(pool as readonly IRngResult[]);
};

//type TMissionInventoryUpdateKeys = keyof IMissionInventoryUpdateRequest;
//const ignoredInventoryUpdateKeys = ["FpsAvg", "FpsMax", "FpsMin", "FpsSamples"] satisfies TMissionInventoryUpdateKeys[]; // for keys with no meaning for this server
//type TignoredInventoryUpdateKeys = (typeof ignoredInventoryUpdateKeys)[number];
//const knownUnhandledKeys: readonly string[] = ["test"] as const; // for unimplemented but important keys

interface MissionInventoryUpdatesReturnType {
    InventoryChanges: IInventoryChanges;
    ProcessedWeeklyMissionChallengeInfos?: IWeeklyMissionChallengeInfo[];
}

export const addMissionInventoryUpdates = async (
    account: TAccountDocument,
    buildVersion: number,
    inventory: TInventoryDatabaseDocument,
    inventoryUpdates: IMissionInventoryUpdateRequest
): Promise<MissionInventoryUpdatesReturnType> => {
    const ret: MissionInventoryUpdatesReturnType = {
        InventoryChanges: {}
    };
    if (inventoryUpdates.Missions && inventoryUpdates.EndOfMatchUpload) {
        const node = await getRegion(inventoryUpdates.Missions.Tag, buildVersion);
        if (
            node &&
            node.miscItemFee &&
            !inventoryUpdates.SortieId && // Entry is free for sortie missions (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/4183)
            !inventory.noNodeEntryFees
        ) {
            addMiscItems(inventory, [
                {
                    ItemType: node.miscItemFee.ItemType,
                    ItemCount: node.miscItemFee.ItemCount * -1
                }
            ]);
        }
    }
    if (
        inventoryUpdates.KeyToRemove &&
        !inventory.dontSubtractKeys &&
        (inventoryUpdates.EndOfMatchUpload || !("EndOfMatchUpload" in inventoryUpdates)) // https://onlyg.it/OpenWF/SpaceNinjaServer/issues/3910
    ) {
        if (!inventoryUpdates.KeyOwner || inventory.accountOwnerId.equals(inventoryUpdates.KeyOwner)) {
            addLevelKeys(inventory, [
                {
                    ItemType: inventoryUpdates.KeyToRemove,
                    ItemCount: -1
                }
            ]);
        }
    }
    if (inventoryUpdates.RewardInfo) {
        if (inventoryUpdates.RewardInfo.periodicMissionTag) {
            const tag = inventoryUpdates.RewardInfo.periodicMissionTag;
            if (!inventory.alertsRepeatable) {
                const existingCompletion = inventory.PeriodicMissionCompletions.find(
                    completion => completion.tag === tag
                );

                if (existingCompletion) {
                    existingCompletion.date = new Date();
                } else {
                    inventory.PeriodicMissionCompletions.push({
                        tag: tag,
                        date: new Date()
                    });
                }
            }
            if (tag.startsWith("TreasureHunt")) {
                // client supposed send it at its own, but some of them have problem with that
                await addChallenges(buildVersion, inventory, [{ Name: "MCCompleteTreasureHunt", Progress: 1 }]);
            }
        }
        if (inventoryUpdates.RewardInfo.NemesisAbandonedRewards) {
            inventory.NemesisAbandonedRewards = inventoryUpdates.RewardInfo.NemesisAbandonedRewards;
        }
        if (inventoryUpdates.RewardInfo.NemesisHenchmenKills && inventory.Nemesis) {
            let HenchmenKilledMultiplier = 1;
            switch (inventory.Nemesis.Faction) {
                case "FC_GRINEER":
                    HenchmenKilledMultiplier = inventory.nemesisHenchmenKillsMultiplierGrineer ?? 1;
                    break;
                case "FC_CORPUS":
                    HenchmenKilledMultiplier = inventory.nemesisHenchmenKillsMultiplierCorpus ?? 1;
                    break;
            }
            inventory.Nemesis.HenchmenKilled +=
                inventoryUpdates.RewardInfo.NemesisHenchmenKills * HenchmenKilledMultiplier;
        }
        if (inventoryUpdates.RewardInfo.NemesisHintProgress && inventory.Nemesis) {
            let HintProgressMultiplier = 1;
            switch (inventory.Nemesis.Faction) {
                case "FC_GRINEER":
                    HintProgressMultiplier = inventory.nemesisHintProgressMultiplierGrineer ?? 1;
                    break;
                case "FC_CORPUS":
                    HintProgressMultiplier = inventory.nemesisHintProgressMultiplierCorpus ?? 1;
                    break;
            }
            inventory.Nemesis.HintProgress += inventoryUpdates.RewardInfo.NemesisHintProgress * HintProgressMultiplier;
            if (inventory.Nemesis.Faction != "FC_INFESTATION" && inventory.Nemesis.Hints.length != 3) {
                const progressNeeded = [35, 60, 100][inventory.Nemesis.Hints.length];
                if (inventory.Nemesis.HintProgress >= progressNeeded) {
                    inventory.Nemesis.HintProgress -= progressNeeded;
                    const passcode = getNemesisPasscode(inventory.Nemesis);
                    const Hints = inventory.Nemesis.Hints;
                    const rng = new SRng(inventory.Nemesis.fp);
                    inventory.Nemesis.Hints.push(
                        passcode.filter(code => !Hints.includes(code))[
                            rng.randomInt(0, 2 - inventory.Nemesis.Hints.length)
                        ]
                    );
                }
            }
        }
        if (inventoryUpdates.RewardInfo.jobId) {
            // e.g. for Profit-Taker Phase 1:
            // JobTier: -6,
            // jobId: '/Lotus/Types/Gameplay/Venus/Jobs/Heists/HeistProfitTakerBountyOne_-6_SolarisUnitedHub1_663a71c80000000000000025_EudicoHeists',
            // This is sent multiple times, with JobStage starting at 0 and incrementing each time, but only the final upload has GS_SUCCESS.

            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const [bounty, tier, hub, id, tag] = inventoryUpdates.RewardInfo.jobId.split("_");
            if (
                (tag == "EudicoHeists" && inventoryUpdates.MissionStatus == "GS_SUCCESS") ||
                (tag == "NokkoColony" && inventoryUpdates.RewardInfo.JobStage == 4)
            ) {
                inventory.CompletedJobChains ??= [];
                let chain = inventory.CompletedJobChains.find(x => x.LocationTag == tag);
                if (!chain) {
                    chain =
                        inventory.CompletedJobChains[
                            inventory.CompletedJobChains.push({ LocationTag: tag, Jobs: [] }) - 1
                        ];
                }
                if (!chain.Jobs.includes(bounty)) {
                    chain.Jobs.push(bounty);
                    if (bounty == "/Lotus/Types/Gameplay/Venus/Jobs/Heists/HeistProfitTakerBountyThree") {
                        await createMessage(inventory.accountOwnerId, [
                            {
                                sub: "/Lotus/Language/SolarisHeists/HeavyCatalystInboxTitle",
                                sndr: "/Lotus/Language/Bosses/Ordis",
                                msg: "/Lotus/Language/SolarisHeists/HeavyCatalystInboxMessage",
                                icon: "/Lotus/Interface/Icons/Npcs/Ordis.png",
                                att: ["/Lotus/Types/Restoratives/HeavyWeaponSummon"],
                                highPriority: true
                            }
                        ]);
                        await addItem(inventory, "/Lotus/Types/Items/MiscItems/HeavyWeaponCatalyst", 1);
                    }
                }
            }
        }
    }
    for (const [key, value] of getEntriesUnsafe(inventoryUpdates)) {
        if (value === undefined) {
            logger.error(`Inventory update key ${key} has no value`);
            continue;
        }
        switch (key) {
            case "RegularCredits":
                inventory.RegularCredits += value;
                break;
            case "QuestKeys":
                await updateQuestKey(inventory, value);
                break;
            case "AffiliationChanges":
                // Update 'Standing' and 'Title'. Associated alignment & limit bin updates are also provided by the client.
                await updateSyndicate(inventory, buildVersion, value);
                break;
            // Incarnon Challenges
            case "EvolutionProgress": {
                for (const evoProgress of value) {
                    const entry = inventory.EvolutionProgress
                        ? inventory.EvolutionProgress.find(entry => entry.ItemType == evoProgress.ItemType)
                        : undefined;
                    if (entry) {
                        entry.Progress = evoProgress.Progress;
                        entry.Rank = evoProgress.Rank;
                    } else {
                        inventory.EvolutionProgress ??= [];
                        inventory.EvolutionProgress.push(evoProgress);
                    }
                }
                break;
            }
            case "Missions":
                addMissionComplete(inventory, value);
                if (value.Tier) {
                    await ensureUserHasSteelPathRewards(inventory);
                }
                if (value.Completes && value.Tag in nightwalkEmailItems) {
                    await addEmailItem(
                        inventory,
                        nightwalkEmailItems[value.Tag],
                        {},
                        buildVersion,
                        gameToBuildVersionInt["44.1.4.1"] + 1
                    );
                }
                break;
            case "CompletedAlerts":
                for (const alertId of value) {
                    const node = getNodeFromGalleonRescueAlertOid(alertId);
                    if (node) {
                        addMissionComplete(inventory, { Tag: node, Completes: 1 });
                    }
                }
                if (!inventory.alertsRepeatable) {
                    for (const alertId of value) {
                        if (!inventory.CompletedAlerts.includes(alertId)) {
                            inventory.CompletedAlerts.push(alertId);
                        }
                    }
                }
                break;
            case "LastRegionPlayed":
                if (!(config.unfaithfulBugFixes?.ignore1999LastRegionPlayed && value === "1999MapName")) {
                    inventory.LastRegionPlayed = value;
                }
                break;
            case "RawUpgrades":
                addMods(inventory, value);
                break;
            case "CollectedQuestKeys":
                for (const questKey of value) {
                    addQuestKey(inventory, { ItemType: questKey });
                }
                break;
            case "MiscItems":
            case "BonusMiscItems": {
                const miscItems: ITypeCount[] = [];
                const recipes: ITypeCount[] = [];
                const consumables: ITypeCount[] = [];
                // Some old versions puts Recipes and Consumables into MiscItems, so we need to separate them out to add them to the correct place
                // https://onlyg.it/OpenWF/SpaceNinjaServer/issues/4019
                for (const item of value) {
                    if (item.ItemType in ExportRecipes || item.ItemType in supplementalRecipes) {
                        recipes.push(item);
                    } else if (item.ItemType in ExportGear) {
                        consumables.push(item);
                    } else {
                        miscItems.push(item);
                    }
                }
                addMiscItemsComplex(inventory, miscItems);
                addRecipes(inventory, recipes);
                addConsumables(inventory, consumables);
                break;
            }
            case "Consumables":
                if (inventory.dontSubtractConsumables) {
                    addConsumables(
                        inventory,
                        value.filter(x => x.ItemCount > 0)
                    );
                } else {
                    addConsumables(inventory, value);
                }
                break;
            case "Recipes":
                addRecipes(inventory, value);
                break;
            case "ChallengeProgress":
                await addChallenges(
                    buildVersion,
                    inventory,
                    value,
                    inventoryUpdates.SeasonChallengeCompletions,
                    ret.InventoryChanges
                );
                break;
            case "FusionTreasures":
                for (const treasure of value) {
                    if ("ItemId" in treasure) {
                        inventory.HybridFusionTreasures.push({
                            ItemType: treasure.ItemType,
                            Sockets: 0
                        });
                    } else {
                        if (treasure.Sockets) {
                            throw new Error(`Filled ayatan treasures do not spawn in missions`);
                        }
                        for (let i = 0; i < treasure.ItemCount; ++i) {
                            inventory.HybridFusionTreasures.push({
                                ItemType: treasure.ItemType,
                                Sockets: 0
                            });
                        }
                    }
                }
                break;
            case "CrewShipRawSalvage":
                addCrewShipRawSalvage(inventory, value);
                break;
            case "CrewShipAmmo":
                addCrewShipAmmo(inventory, value);
                break;
            case "ShipDecorations":
                // e.g. when getting a 50+ score in happy zephyr, this is how the poster is given.
                addShipDecorations(inventory, value);
                break;
            case "LevelKeys":
                // Void keys are given this way in the relevant versions.
                addLevelKeys(inventory, inventory.dontSubtractKeys ? value.filter(x => x.ItemCount > 0) : value);
                break;
            case "FusionBundles": {
                let fusionPointsDelta = 0;
                for (const fusionBundle of value) {
                    fusionPointsDelta += addFusionPoints(
                        inventory,
                        ExportFusionBundles[fusionBundle.ItemType].fusionPoints * fusionBundle.ItemCount
                    );
                }
                ret.InventoryChanges.FusionPoints = fusionPointsDelta;
                break;
            }
            case "EmailItems": {
                for (const tc of value) {
                    await addEmailItem(inventory, tc.ItemType);
                }
                break;
            }
            case "FocusXpIncreases": {
                addFocusXpIncreases(inventory, value);
                break;
            }
            case "PlayerSkillGains": {
                inventory.PlayerSkills.LPP_SPACE += value.LPP_SPACE ?? 0;
                inventory.PlayerSkills.LPP_DRIFTER += value.LPP_DRIFTER ?? 0;
                break;
            }
            case "CustomMarkers": {
                value.forEach(markers => {
                    const map = inventory.CustomMarkers
                        ? inventory.CustomMarkers.find(entry => entry.tag == markers.tag)
                        : undefined;
                    if (map) {
                        map.markerInfos = markers.markerInfos;
                    } else {
                        inventory.CustomMarkers ??= [];
                        inventory.CustomMarkers.push(markers);
                    }
                });
                break;
            }
            case "LoreFragmentScans":
                addLoreFragmentScans(inventory, value);
                if (!inventory.receivedThousandYearFishDeco && isEligibleForThousandYearFishDeco(inventory)) {
                    await giveThousandYearFishDeco(inventory);
                }
                break;
            case "LibraryScans":
                value.forEach(scan => {
                    let synthesisIgnored = true;
                    if (inventory.LibraryPersonalTarget) {
                        const taskAvatar = libraryTargetToAvatar[inventory.LibraryPersonalTarget];
                        const taskAvatars = libraryDailyTasks.find(x => x.indexOf(taskAvatar) != -1)!;
                        if (taskAvatars.indexOf(scan.EnemyType) != -1) {
                            let progress = inventory.LibraryPersonalProgress.find(
                                x => x.TargetType == inventory.LibraryPersonalTarget
                            );
                            if (!progress) {
                                progress =
                                    inventory.LibraryPersonalProgress[
                                        inventory.LibraryPersonalProgress.push({
                                            TargetType: inventory.LibraryPersonalTarget,
                                            Scans: 0,
                                            Completed: false
                                        }) - 1
                                    ];
                            }
                            progress.Scans += scan.Count;
                            if (
                                progress.Scans >=
                                (inventory.LibraryPersonalTarget ==
                                "/Lotus/Types/Game/Library/Targets/DragonframeQuestTarget"
                                    ? 3
                                    : 10)
                            ) {
                                progress.Completed = true;
                                inventory.LibraryPersonalTarget = undefined;
                            }
                            logger.debug(`synthesis of ${scan.EnemyType} added to personal target progress`);
                            synthesisIgnored = false;
                        }
                    }
                    if (
                        inventory.LibraryActiveDailyTaskInfo &&
                        inventory.LibraryActiveDailyTaskInfo.EnemyTypes.indexOf(scan.EnemyType) != -1
                    ) {
                        inventory.LibraryActiveDailyTaskInfo.Scans ??= 0;
                        inventory.LibraryActiveDailyTaskInfo.Scans += scan.Count;
                        logger.debug(`synthesis of ${scan.EnemyType} added to daily task progress`);
                        synthesisIgnored = false;
                    }
                    if (synthesisIgnored) {
                        logger.warn(`ignoring synthesis of ${scan.EnemyType} due to not knowing why you did that`);
                    }
                });
                break;
            case "CollectibleScans":
                for (const scan of value) {
                    const entry = inventory.CollectibleSeries?.find(x => x.CollectibleType == scan.CollectibleType);
                    if (entry) {
                        entry.Count = scan.Count;
                        entry.Tracking = scan.Tracking;
                        await updateIncentiveStates(inventory.accountOwnerId, entry);
                    } else {
                        logger.warn(`${scan.CollectibleType} was not found in inventory, ignoring scans`);
                    }
                }
                break;
            case "Upgrades":
                value.forEach(clientUpgrade => {
                    const id = fromOid(clientUpgrade.ItemId);
                    // U11 and below also don't initialize ItemCount since RawUpgrade doesn't exist in them
                    clientUpgrade.ItemCount ??= 1;
                    if (buildVersion < gameToBuildVersionInt["18.18.0"]) {
                        // Acquired Mods have a different UpgradeFingerprint format in pre-U18.18.0 builds, this converts them to the format the database expects
                        clientUpgrade.UpgradeFingerprint = convertFromLegacyFingerprint(
                            (clientUpgrade.UpgradeFingerprint ||= "lvl=0|")
                        );
                    }
                    const parsedFingerprint = JSON.parse(clientUpgrade.UpgradeFingerprint || "{}") as { lvl?: number };
                    if (id != "") {
                        takeUnfoldedRiven(inventory, id);
                        const upgrade = inventory.Upgrades.id(id)!;
                        upgrade.UpgradeFingerprint = clientUpgrade.UpgradeFingerprint; // primitive way to copy over the riven challenge progress
                    } else if (parsedFingerprint.lvl) {
                        // Handle Fusion Core drops
                        const coreType = getFusionCoreTypeName(
                            clientUpgrade.ItemType,
                            clientUpgrade.UpgradeFingerprint
                        );
                        if (coreType != clientUpgrade.ItemType) {
                            logger.trace(
                                `acquiring ${clientUpgrade.ItemType} ${clientUpgrade.UpgradeFingerprint} as a ${coreType}`
                            );
                        }
                        addMods(inventory, [{ ItemType: coreType, ItemCount: 1 }]);
                    } else {
                        if (buildVersion >= gameToBuildVersionInt["7.3.0"]) {
                            // U19 does not provide RawUpgrades and instead interleaves them with riven progress here
                            addMods(inventory, [
                                {
                                    ItemType: clientUpgrade.ItemType,
                                    ItemCount: Math.abs(clientUpgrade.ItemCount) // U12 seems to provide a negative quantity for mods picked up during missions (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/3863)
                                }
                            ]);
                        } else {
                            // U5 Mods
                            inventory.Upgrades.push({
                                ItemType: clientUpgrade.ItemType,
                                UpgradeFingerprint: clientUpgrade.UpgradeFingerprint
                            });
                        }
                    }
                });
                break;
            case "WeaponSkins":
                for (const item of value) {
                    addSkin(inventory, item.ItemType);
                }
                break;
            case "Boosters":
                value.forEach(booster => {
                    addBooster(booster.ItemType, booster.ExpiryDate, inventory);
                });
                break;
            case "SyndicateId": {
                if (!inventory.syndicateMissionsRepeatable && !inventory.CompletedSyndicates.includes(value)) {
                    inventory.CompletedSyndicates.push(value);
                }
                if (value.includes("KahlSyndicate")) {
                    resetKahlWeeklyMission(inventory, value);
                }
                break;
            }
            case "SortieId": {
                if (inventory.CompletedSorties.indexOf(value) == -1) {
                    inventory.CompletedSorties.push(value);
                }
                break;
            }
            case "SeasonChallengeCompletions": {
                const processedCompletions = value.map(({ challenge, id }) => ({
                    challenge: challenge.substring(challenge.lastIndexOf("/") + 1),
                    id
                }));
                inventory.SeasonChallengeHistory.push(...processedCompletions);
                break;
            }
            case "DeathMarks": {
                if (!inventory.noDeathMarks) {
                    for (const bossName of value) {
                        if (inventory.DeathMarks.indexOf(bossName) == -1) {
                            // It's a new death mark; we have to say the line.
                            await createMessage(inventory.accountOwnerId, [
                                {
                                    sub: bossName,
                                    sndr: "/Lotus/Language/G1Quests/DeathMarkSender",
                                    msg: "/Lotus/Language/G1Quests/DeathMarkMessage",
                                    icon: "/Lotus/Interface/Icons/Npcs/Stalker_d.png",
                                    highPriority: true,
                                    endDate: new Date(Date.now() + 86400_000) // TOVERIFY: This type of inbox message seems to automatically delete itself. We'll just delete it after 24 hours, but it's not clear if this is correct.
                                }
                            ]);
                        }
                    }
                    inventory.DeathMarks = value;
                }
                break;
            }
            case "KubrowPetEggs": {
                addMiscItem(inventory, "/Lotus/Types/Game/KubrowPet/Eggs/KubrowEgg", value.length);
                break;
            }
            case "DiscoveredMarkers": {
                for (const clientMarker of value) {
                    const dbMarker = inventory.DiscoveredMarkers.find(x => x.tag == clientMarker.tag);
                    if (dbMarker) {
                        dbMarker.discoveryState = clientMarker.discoveryState;
                    } else {
                        inventory.DiscoveredMarkers.push(clientMarker);
                    }
                }
                break;
            }
            case "BrandedSuits": {
                inventory.BrandedSuits ??= [];
                if (!inventory.BrandedSuits.find(x => x.equals(value.$oid))) {
                    inventory.BrandedSuits.push(new Types.ObjectId(value.$oid));

                    await createMessage(inventory.accountOwnerId, [
                        {
                            sndr: "/Lotus/Language/Menu/Mailbox_WarframeSender",
                            msg: "/Lotus/Language/G1Quests/BrandedMessage",
                            sub: "/Lotus/Language/G1Quests/BrandedTitle",
                            att: ["/Lotus/Types/Recipes/Components/BrandRemovalBlueprint"],
                            highPriority: true // TOVERIFY: I cannot find any content of this within the last 10 years so I can only assume that highPriority is set (it certainly would make sense), but I just don't know for sure that it is so on live.
                        }
                    ]);
                }
                inventory.DeathSquadable = false;
                break;
            }
            case "LockedWeaponGroup": {
                inventory.LockedWeaponGroup = {
                    s: new Types.ObjectId(value.s.$oid),
                    l: value.l ? new Types.ObjectId(value.l.$oid) : undefined,
                    p: value.p ? new Types.ObjectId(value.p.$oid) : undefined,
                    m: value.m ? new Types.ObjectId(value.m.$oid) : undefined,
                    sn: value.sn ? new Types.ObjectId(value.sn.$oid) : undefined
                };
                inventory.Harvestable = false;
                break;
            }
            case "UnlockWeapons": {
                inventory.LockedWeaponGroup = undefined;
                break;
            }
            case "IncHarvester": {
                // Unsure what to do with this
                break;
            }
            case "CurrentLoadOutIds": {
                if (value.LoadOuts) {
                    const loadout = await Loadout.findOne({ loadoutOwnerId: inventory.accountOwnerId });
                    if (loadout) {
                        for (const [loadoutId, loadoutConfig] of Object.entries(value.LoadOuts.NORMAL)) {
                            const loadoutConfigDatabase = importLoadOutConfig(loadoutConfig);
                            const dbConfig = loadout.NORMAL.id(loadoutId);
                            if (dbConfig) {
                                dbConfig.overwrite(loadoutConfigDatabase);
                            } else {
                                logger.warn(`couldn't update loadout because there's no config with id ${loadoutId}`);
                            }
                        }
                        await loadout.save();
                    }
                }
                break;
            }
            case "creditsFee": {
                if (!inventory.noNodeEntryFees) {
                    updateCurrency(inventory, value, CurrencyType.CREDITS, ret.InventoryChanges);
                }
                break;
            }
            case "GoalProgress": {
                await processGoalProgressUpdates(
                    inventory,
                    account,
                    buildVersion,
                    value,
                    inventoryUpdates.RewardInfo!.node,
                    Boolean(inventoryUpdates.Missions?.Tier)
                );
                break;
            }
            case "InvasionProgress": {
                await updateQualifyingInvasions(buildVersion, inventory, value);
                break;
            }
            case "CalendarProgress": {
                addCalendarProgress(inventory, value);
                break;
            }
            case "WeeklyMissionChallengeInfo": {
                addKahlProgress(inventory, value, ret.InventoryChanges);
                ret.ProcessedWeeklyMissionChallengeInfos = value;
                break;
            }
            case "duviriCaveOffers": {
                // Duviri cave offers (generated with the duviri seed) change after completing one of its game modes (not when aborting).
                if (inventoryUpdates.MissionStatus != "GS_QUIT") {
                    inventory.DuviriInfo!.Seed = generateRewardSeed();
                    inventory.DuviriInfo!.NumCompletions += 1;
                }
                break;
            }
            case "NemesisKillConvert":
                if (inventory.Nemesis) {
                    inventory.NemesisHistory ??= [];
                    inventory.NemesisHistory.push({
                        // Copy over all 'base' values
                        fp: inventory.Nemesis.fp,
                        d: inventory.Nemesis.d,
                        manifest: inventory.Nemesis.manifest,
                        KillingSuit: inventory.Nemesis.KillingSuit,
                        killingDamageType: inventory.Nemesis.killingDamageType,
                        ShoulderHelmet:
                            inventory.Nemesis.ShoulderHelmet || getFallbackHelmet(inventory.Nemesis.KillingSuit),
                        WeaponIdx: inventory.Nemesis.WeaponIdx,
                        AgentIdx: inventory.Nemesis.AgentIdx,
                        BirthNode: inventory.Nemesis.BirthNode,
                        Faction: inventory.Nemesis.Faction,
                        Rank: inventory.Nemesis.Rank,
                        Traded: inventory.Nemesis.Traded,
                        PrevOwners: inventory.Nemesis.PrevOwners,
                        SecondInCommand: false,
                        Weakened: inventory.Nemesis.Weakened,
                        // And set killed flag
                        k: value.killed
                    });

                    const manifest = getNemesisManifest(inventory.Nemesis.manifest);
                    const profile = generateNemesisProfile(
                        inventory.Nemesis.fp,
                        manifest,
                        inventory.Nemesis.KillingSuit
                    );
                    const att: string[] = [];
                    let countedAtt: ITypeCount[] | undefined;

                    const extraWeaponCheat = inventory.nemesisExtraWeapon ?? 0; // 0 means no extra weapon and token

                    if (value.killed) {
                        if (
                            value.weaponLoc &&
                            inventory.Nemesis.Faction != "FC_INFESTATION" // weaponLoc is "/Lotus/Language/Weapons/DerelictCernosName" for these for some reason
                        ) {
                            const weaponType = manifest.weapons[inventory.Nemesis.WeaponIdx];
                            giveNemesisWeaponRecipe(inventory, weaponType, value.nemesisName, value.weaponLoc, profile);
                            att.push(weaponType);
                            if (extraWeaponCheat >= 1) {
                                for (let i = 0; i < extraWeaponCheat; i++) {
                                    const randomIndex = Math.floor(Math.random() * manifest.weapons.length);
                                    const randomWeapon = manifest.weapons[randomIndex];
                                    giveNemesisWeaponRecipe(
                                        inventory,
                                        randomWeapon,
                                        value.nemesisName,
                                        undefined,
                                        profile
                                    );
                                    att.push(randomWeapon);
                                }
                            }
                        }
                        //if (value.petLoc) {
                        if (profile.petHead) {
                            giveNemesisPetRecipe(inventory, value.nemesisName, profile);
                            att.push(
                                {
                                    "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetParts/ZanukaPetPartHeadA":
                                        "/Lotus/Types/Recipes/ZanukaPet/ZanukaPetCompleteHeadABlueprint",
                                    "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetParts/ZanukaPetPartHeadB":
                                        "/Lotus/Types/Recipes/ZanukaPet/ZanukaPetCompleteHeadBBlueprint",
                                    "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetParts/ZanukaPetPartHeadC":
                                        "/Lotus/Types/Recipes/ZanukaPet/ZanukaPetCompleteHeadCBlueprint"
                                }[profile.petHead]
                            );
                        }
                    }

                    // "Players will receive a Lich's Ephemera regardless of whether they Vanquish or Convert them."
                    if (profile.ephemera) {
                        addSkin(inventory, profile.ephemera);
                        att.push(profile.ephemera);
                    }

                    const skinRewardStoreItem = value.killed ? manifest.firstKillReward : manifest.firstConvertReward;
                    if (Object.keys(addSkin(inventory, fromStoreItem(skinRewardStoreItem))).length != 0) {
                        att.push(skinRewardStoreItem);
                    }

                    if (inventory.Nemesis.Faction == "FC_INFESTATION") {
                        const [rotARewardStoreItem, rotBRewardStoreItem] = getInfestedLichItemRewards(
                            inventory.Nemesis.fp
                        );
                        const rotAReward = fromStoreItem(rotARewardStoreItem);
                        const rotBReward = fromStoreItem(rotBRewardStoreItem);
                        await addItem(inventory, rotAReward);
                        await addItem(inventory, rotBReward);
                        att.push(rotAReward);
                        att.push(rotBReward);

                        if (value.killed) {
                            countedAtt = [
                                {
                                    ItemType: "/Lotus/Types/Items/MiscItems/CodaWeaponBucks",
                                    ItemCount: getKillTokenRewardCount(inventory.Nemesis.fp) * (extraWeaponCheat + 1)
                                }
                            ];
                            addMiscItems(inventory, countedAtt);
                        }
                    }

                    await createMessage(inventory.accountOwnerId, [
                        {
                            sndr: value.killed ? "/Lotus/Language/Bosses/Ordis" : value.nemesisName,
                            msg: value.killed ? manifest.killMessageBody : manifest.convertMessageBody,
                            arg: [
                                {
                                    Key: "LICH_NAME",
                                    Tag: value.nemesisName
                                }
                            ],
                            att: att,
                            countedAtt: countedAtt,
                            attVisualOnly: true,
                            sub: value.killed ? manifest.killMessageSubject : manifest.convertMessageSubject,
                            icon: value.killed ? "/Lotus/Interface/Icons/Npcs/Ordis.png" : manifest.convertMessageIcon,
                            highPriority: true
                        }
                    ]);

                    inventory.Nemesis = undefined;
                }
                break;
            case "Cards":
                if (value.length > 0) {
                    const auraMods = value.map(card => ({
                        ItemType: card.ItemType.replace(
                            "/Lotus/Types/Game/MissionBuffs/",
                            "/Lotus/Upgrades/Mods/Aura/"
                        ).replace("Buff", "AuraMod"),
                        ItemCount: 1
                    }));
                    addMods(inventory, auraMods);
                }
                break;
            default:
                if (equipmentKeys.includes(key as TEquipmentKey)) {
                    applyClientEquipmentUpdates(
                        inventory,
                        value as IEquipmentClient[],
                        key as TEquipmentKey,
                        buildVersion
                    );
                } else if (allDailyAffiliationKeys.includes(key as keyof IDailyAffiliations)) {
                    inventory[key as keyof IDailyAffiliations] -= value as number;
                }
                break;
            // if (
            //     (ignoredInventoryUpdateKeys as readonly string[]).includes(key) ||
            //     knownUnhandledKeys.includes(key)
            // ) {
            //     continue;
            // }
            // logger.error(`Unhandled inventory update key: ${key}`);
        }
    }

    return ret;
};

// https://onlyg.it/OpenWF/SpaceNinjaServer/issues/1896: "it might be using an extra factor like * 4 because otherwise the ItemCounts would be chronically too low"
const rawUpgradeTaxFactor = 4;

const getTaxedItems = (
    items: ITypeCount[] | undefined,
    taxRate: number,
    owned: readonly ITypeCount[]
): ITypeCount[] => {
    const taxedItems: ITypeCount[] = [];
    for (const { ItemType, ItemCount } of items ?? []) {
        const ownedCount = owned.find(x => x.ItemType == ItemType)?.ItemCount ?? 0;
        const taxedCount = Math.min(Math.round(ItemCount * taxRate), ownedCount);
        if (taxedCount > 0) {
            taxedItems.push({ ItemType, ItemCount: taxedCount });
        }
    }
    return taxedItems;
};

const getUnsocketedFusionTreasures = (
    inventory: Pick<TInventoryDatabaseDocument, "HybridFusionTreasures">
): ITypeCount[] => {
    const treasures: ITypeCount[] = [];
    for (const { ItemType, Sockets } of inventory.HybridFusionTreasures) {
        if (!Sockets) {
            const existing = treasures.find(x => x.ItemType == ItemType);
            if (existing) {
                ++existing.ItemCount;
            } else {
                treasures.push({ ItemType, ItemCount: 1 });
            }
        }
    }
    return treasures;
};

// Includes vaulted relics, which older clients and the missionsCanGiveAllRelics cheat can still give.
const isRequiemRelic = (itemType: string): boolean => {
    return itemType in ExportRelics && ExportRelics[itemType].era == "Requiem";
};

// The Antivirus mods in the same folder are for the Technocyte Coda and are not Requiem mods.
const isRequiemMod = (itemType: string): boolean => {
    return itemType.startsWith("/Lotus/Upgrades/Mods/Immortal/Immortal");
};

const isTaxableReward = (reward: IMissionReward): boolean => {
    const itemType = fromStoreItem(reward.StoreItem);
    return (
        // Credits and Endo are taxed separately. Requiem relics and Requiem mods are not taxed.
        !reward.StoreItem.includes("/PickUps/Credits/") &&
        !(itemType in ExportFusionBundles) &&
        !isRequiemRelic(itemType) &&
        !isRequiemMod(itemType)
    );
};

interface AddMissionRewardsReturnType {
    MissionRewards: IMissionReward[];
    inventoryChanges?: IInventoryChanges;
    credits?: IMissionCredits;
    AffiliationMods: IAffiliationMods[];
    SyndicateXPItemReward?: number;
    ConquestCompletedMissionsCount?: number;
    NemesisTaxInfo?: INemesisTaxInfo;
    RecoveredItemInfo?: IRecoveredItemInfo;
}

interface IConquestReward {
    at: number;
    pool: IRngResult[];
}

const labConquestRewards: IConquestReward[] = [
    {
        at: 5,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/EntratiLabConquestRewards/EntratiLabConquestSilverRewards"
        ][0] as IRngResult[]
    },
    {
        at: 10,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/EntratiLabConquestRewards/EntratiLabConquestSilverRewards"
        ][0] as IRngResult[]
    },
    {
        at: 15,
        pool: [
            {
                type: "/Lotus/StoreItems/Types/Gameplay/EntratiLab/Resources/EntratiLanthornBundle",
                itemCount: 3,
                probability: 1
            }
        ]
    },
    {
        at: 20,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/EntratiLabConquestRewards/EntratiLabConquestGoldRewards"
        ][0] as IRngResult[]
    },
    {
        at: 28,
        pool: [
            {
                type: "/Lotus/StoreItems/Types/Items/MiscItems/DistillPoints",
                itemCount: 20,
                probability: 1
            }
        ]
    },
    {
        at: 31,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/EntratiLabConquestRewards/EntratiLabConquestGoldRewards"
        ][0] as IRngResult[]
    },
    {
        at: 34,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/EntratiLabConquestRewards/EntratiLabConquestArcaneRewards"
        ][0] as IRngResult[]
    },
    {
        at: 37,
        pool: [
            {
                type: "/Lotus/StoreItems/Types/Items/MiscItems/DistillPoints",
                itemCount: 50,
                probability: 1
            }
        ]
    }
];

// 44.0.0 - 44.0.2: a new reward at 34, arcane moved to 37, final reward to 40.
const labConquestRewardsU44_0: IConquestReward[] = [
    ...labConquestRewards.slice(0, -2),
    {
        at: 34,
        pool: [
            {
                type: "/Lotus/StoreItems/Types/Items/MiscItems/DistillPoints",
                itemCount: 20,
                probability: 1
            }
        ]
    },
    { ...labConquestRewards[labConquestRewards.length - 2], at: 37 },
    { ...labConquestRewards[labConquestRewards.length - 1], at: 40 }
];

const hexConquestRewards: IConquestReward[] = [
    {
        at: 5,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/1999ConquestRewards/1999ConquestSilverRewards"
        ][0] as IRngResult[]
    },
    {
        at: 10,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/1999ConquestRewards/1999ConquestSilverRewards"
        ][0] as IRngResult[]
    },
    {
        at: 15,
        pool: [
            {
                type: "/Lotus/StoreItems/Types/BoosterPacks/1999StickersPackEchoesArchimedea",
                itemCount: 1,
                probability: 1
            }
        ]
    },
    {
        at: 20,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/1999ConquestRewards/1999ConquestGoldRewards"
        ][0] as IRngResult[]
    },
    {
        at: 28,
        pool: [
            {
                type: "/Lotus/StoreItems/Types/Items/MiscItems/1999ConquestBucks",
                itemCount: 6,
                probability: 1
            }
        ]
    },
    {
        at: 31,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/1999ConquestRewards/1999ConquestGoldRewards"
        ][0] as IRngResult[]
    },
    {
        at: 34,
        pool: ExportRewards[
            "/Lotus/Types/Game/MissionDecks/1999ConquestRewards/1999ConquestArcaneRewards"
        ][0] as IRngResult[]
    },
    {
        at: 37,
        pool: [
            {
                type: "/Lotus/StoreItems/Types/Items/MiscItems/1999ConquestBucks",
                itemCount: 9,
                probability: 1
            }
        ]
    }
];

const hexConquestRewardsU44_0: IConquestReward[] = [
    ...hexConquestRewards.slice(0, -2),
    {
        at: 34,
        pool: [
            {
                type: "/Lotus/StoreItems/Types/Items/MiscItems/1999ConquestBucks",
                itemCount: 6,
                probability: 1
            }
        ]
    },
    { ...hexConquestRewards[hexConquestRewards.length - 2], at: 37 },
    { ...hexConquestRewards[hexConquestRewards.length - 1], at: 40 }
];

const droptableAliases: Record<string, string> = {
    "/Lotus/Types/DropTables/ManInTheWall/MITWGruzzlingArcanesDropTable":
        "/Lotus/Types/DropTables/EntratiLabDropTables/DoppelgangerDropTable",
    "/Lotus/Types/DropTables/WF1999DropTables/LasrianTankSteelPathDropTable":
        "/Lotus/Types/DropTables/WF1999DropTables/LasrianTankHardModeDropTable"
};

const eidolonCaptureDropTables = new Set([
    "/Lotus/Types/DropTables/EidolonDropTables/TeralystCapturedDropTable",
    "/Lotus/Types/DropTables/EidolonDropTables/TeralystBigCapturedDropTable",
    "/Lotus/Types/DropTables/EidolonDropTables/TeralystRainCapturedDropTable"
]);

const isEligibleForCreditReward = async (
    rewardInfo: IRewardInfo,
    missions: IMission,
    node: IRegion,
    buildVersion: number
): Promise<boolean> => {
    if (rewardInfo.sortieTag) {
        return false;
    }
    // (E)SO should not give credits for only completing zone 1, in which case it has no rewardQualifications (https://onlyg.it/OpenWF/SpaceNinjaServer/issues/1823)
    if ((await getRotations(rewardInfo, buildVersion)).length == 0) {
        return missions.Tag == "SolNode720"; // Netracells don't use rewardQualifications but probably should give credits anyway
    }
    // The rest here might not be needed anymore, but just to be sure we don't give undue credits...
    return (
        node.missionType != "MT_JUNCTION" &&
        node.missionType != "MT_LANDSCAPE" &&
        missions.Tag != "EventNode761" && // the index
        missions.Tag != "EventNode762" && // the index
        missions.Tag != "EventNode763" && // the index
        missions.Tag != "SolNode761" && // the index
        missions.Tag != "SolNode762" && // the index
        missions.Tag != "SolNode763" && // the index
        missions.Tag != "CrewBattleNode56" && // free flight pre 2019.12.13.15.04
        missions.Tag != "CrewBattleNode556" // free flight
    );
};

//TODO: return type of partial missioninventoryupdate response
export const addMissionRewards = async (
    account: TAccountDocument,
    buildVersion: number,
    inventory: TInventoryDatabaseDocument,
    {
        wagerTier: wagerTier,
        Nemesis: nemesis,
        NemesisKillConvert: NemesisKillConvert,
        RewardInfo: rewardInfo,
        LevelKeyName: levelKeyName,
        Missions: missions,
        Alerts: alerts,
        RegularCredits: creditDrops,
        VoidTearParticipantsCurrWave: voidTearWave,
        StrippedItems: strippedItems,
        AffiliationChanges: AffiliationMods,
        InvasionProgress: invasionProgress,
        EndOfMatchUpload: endOfMatchUpload,
        GoalTag: goalTag,
        ChallengeInstanceStates: challengeInstanceStates,
        FusionBundles: fusionBundles,
        MiscItems: miscItems,
        sharedSessionId,
        RawUpgrades: rawUpgrades,
        FusionTreasures: fusionTreasures
    }: IMissionInventoryUpdateRequest,
    firstCompletion: boolean
): Promise<AddMissionRewardsReturnType> => {
    AffiliationMods ??= [];

    if (!rewardInfo) {
        //TODO: if there is a case where you can have credits collected during a mission but no rewardInfo, add credits needs to be handled earlier
        if (missions?.Tag) {
            logger.debug(`Mission ${missions.Tag} did not have Reward Info `);
        }
        return { MissionRewards: [], AffiliationMods };
    }
    const isSteelPath = !!(missions?.Tier || alerts?.Tier);

    //TODO: check double reward merging
    const MissionRewards: IMissionReward[] = await getRandomMissionDrops(
        buildVersion,
        inventory,
        rewardInfo,
        levelKeyName,
        missions,
        wagerTier,
        firstCompletion,
        isSteelPath
    );
    logger.debug("random mission drops:", MissionRewards);
    const inventoryChanges: IInventoryChanges = {};

    if (rewardInfo.ActiveKuvaKey) {
        const kuvaKeyId = rewardInfo.ActiveKuvaKey.ItemId.$oid;
        if (inventory.KuvaKeys.id(kuvaKeyId)) {
            inventory.KuvaKeys.pull({ _id: kuvaKeyId });
            inventoryChanges.RemovedIdItems ??= [];
            inventoryChanges.RemovedIdItems.push({ ItemId: { $oid: kuvaKeyId } });
        }
        MissionRewards.push({ StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/RivenSplicer", ItemCount: 1 });
        if (!inventory.FlavourItems.some(x => x.ItemType == "/Lotus/Upgrades/Skins/Liset/CryobellHoodOrnament")) {
            MissionRewards.push({
                StoreItem: "/Lotus/StoreItems/Upgrades/Skins/Liset/CryobellHoodOrnament",
                ItemCount: 1
            });
        }
    }
    let SyndicateXPItemReward;
    let ConquestCompletedMissionsCount;

    let missionCompletionCredits = 0;

    if (rewardInfo.alertId) {
        let alert = await getAlertByOid(rewardInfo.alertId, buildVersion);
        if (!alert) {
            const worldState = getWorldState(buildVersion);
            alert = worldState.Alerts.find(x => fromOid(x._id) == rewardInfo.alertId);
        }

        if (!alert) {
            logger.warn(`mission completed unknown alert`, { alertId: rewardInfo.alertId });
        } else {
            if (inventory.CompletedAlerts.includes(rewardInfo.alertId)) {
                logger.debug(`alert ${rewardInfo.alertId} already completed, skipping alert reward`);
            } else {
                if (!inventory.alertsRepeatable) {
                    inventory.CompletedAlerts.push(rewardInfo.alertId);
                }
                if (alert.MissionInfo.missionReward) {
                    if (
                        alert.Tag &&
                        ["12MinWarEvent", "JadeShadows", "RoadToTauEvent"].includes(alert.Tag) &&
                        isSteelPath
                    ) {
                        if (alert.MissionInfo.missionReward.countedItems) {
                            alert.MissionInfo.missionReward.countedItems.forEach(item => {
                                item.ItemCount *= 1.5;
                            });
                        }
                    }
                    missionCompletionCredits += await addFixedLevelRewards(
                        alert.MissionInfo.missionReward,
                        MissionRewards,
                        buildVersion,
                        rewardInfo
                    );
                    if (alert.Tag == "RoadToTauEvent" && inventory.GuildId) {
                        const goal = getWorldState(buildVersion, false).Goals.find(x => x.Tag == alert.Tag);
                        if (goal && "ClanGoal" in goal && goal.ClanGoal) {
                            const count = alert.MissionInfo.missionReward.countedItems?.find(
                                x => x.ItemType == goal.ItemType
                            )?.ItemCount;
                            if (count) {
                                const guild = await Guild.findById(
                                    inventory.GuildId,
                                    "GoalProgress Tier VaultDecoRecipes"
                                );
                                if (guild) {
                                    await handleGuildGoalProgress(guild, {
                                        Count: count,
                                        Tag: goal.Tag,
                                        goalId: new Types.ObjectId(fromOid(goal._id))
                                    });
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    //inventory change is what the client has not rewarded itself, also the client needs to know the credit changes for display

    // Factions pay extra for repeated missions since U19
    if (rewardInfo.invasionId && buildVersion >= gameToBuildVersionInt["19.0.0"]) {
        const invasion = await getInvasionByOid(rewardInfo.invasionId);
        const progress = inventory.QualifyingInvasions.find(x => x.invasionId.equals(rewardInfo.invasionId));
        if (invasion && progress) {
            const isAttacker = rewardInfo.invasionAllyFaction == invasion.Faction;
            const missions = isAttacker ? progress.AttackerScore : progress.DefenderScore;
            const previousMissions = invasionProgress ? missions - 1 : missions; // U20 and below count this mission later, via invasions.php
            missionCompletionCredits += 1000 * Math.min(previousMissions, 10);
        }
    }

    if (rewardInfo.goalId) {
        const worldState = getWorldState(buildVersion);
        await populateConstructionEvents(worldState);
        const goal = worldState.Goals.find(x => fromOid(x._id) == rewardInfo.goalId);
        if (goal) {
            if (goal.MissionInfo?.missionReward) {
                missionCompletionCredits += await addFixedLevelRewards(
                    goal.MissionInfo.missionReward,
                    MissionRewards,
                    buildVersion
                );
            }
            if (rewardInfo.node == goal.Node && goal.MissionKeyName) levelKeyName = goal.MissionKeyName;
            if (goal.ConcurrentNodes && goal.ConcurrentMissionKeyNames) {
                for (let i = 0; i < goal.ConcurrentNodes.length && i < goal.ConcurrentMissionKeyNames.length; i++) {
                    if (rewardInfo.node == goal.ConcurrentNodes[i]) {
                        levelKeyName = goal.ConcurrentMissionKeyNames[i];
                        break;
                    }
                }
            }
            if (rewardInfo.GoalProgressAmount && goal.Tag.startsWith("MechSurvival")) {
                MissionRewards.push({
                    StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/MechSurvivalEventCreds",
                    ItemCount: Math.trunc(rewardInfo.GoalProgressAmount / 10)
                });
            }
        }
    }

    if (goalTag && goalTag == "12MinWarEvent") {
        if (["SolNode250", "SolNode251", "SolNode252"].includes(rewardInfo.node)) {
            MissionRewards.push({
                StoreItem: "/Lotus/StoreItems/Types/Gameplay/Tau/Resources/TwelveResourceCurrencyItem",
                ItemCount: getRandomInt(8, 15) + (missions?.Tier ? 2 : 0)
            });
        }
    }

    if (
        config.worldState?.operationAtramentum &&
        inventory.QuestKeys.some(x => x.ItemType.endsWith("PriestQuestKeyChain") && x.Completed) &&
        buildVersion >= gameToBuildVersionInt["42.0.0"] &&
        rewardInfo.nightmareMode
    ) {
        if (inventory.GuildId) {
            const goal = getWorldState(buildVersion, false).Goals.find(x => x.Tag == "ShadowgrapherEvent");
            if (goal && "ClanGoal" in goal && goal.ClanGoal) {
                const guild = await Guild.findById(inventory.GuildId, "GoalProgress Tier VaultDecoRecipes");
                if (guild) {
                    await handleGuildGoalProgress(guild, {
                        Count: 10,
                        Tag: goal.Tag,
                        goalId: new Types.ObjectId(fromOid(goal._id))
                    });
                }
            }
        }
        MissionRewards.push({
            StoreItem: "/Lotus/StoreItems/Types/Gameplay/Shadowgrapher/Resources/ShadowgrapherEventResource",
            ItemCount: 10
        });
    }

    if (levelKeyName) {
        const fixedLevelRewards = getLevelKeyRewards(levelKeyName, buildVersion);
        logger.trace("fixedLevelRewards", fixedLevelRewards);
        if (fixedLevelRewards.levelKeyRewards?.droptable?.startsWith("/Lotus/Types/Game/MissionDecks/RaidRewards/")) {
            let mission = inventory.Missions.find(x => x.Tag == levelKeyName);
            if (mission?.RewardsCooldownTime && mission.RewardsCooldownTime.getTime() > Date.now()) {
                fixedLevelRewards.levelKeyRewards = { ...fixedLevelRewards.levelKeyRewards, droptable: undefined };
            } else if (getMissionDeck(fixedLevelRewards.levelKeyRewards.droptable, buildVersion)) {
                mission ??= inventory.Missions[inventory.Missions.push({ Tag: levelKeyName, Completes: 0 }) - 1];
                mission.RewardsCooldownTime = new Date(
                    (Math.trunc(Date.now() / unixTimesInMs.day) + 1) * unixTimesInMs.day
                );
            }
        }
        if (fixedLevelRewards.levelKeyRewards) {
            missionCompletionCredits += await addFixedLevelRewards(
                fixedLevelRewards.levelKeyRewards,
                MissionRewards,
                buildVersion,
                rewardInfo
            );
        }
        if (fixedLevelRewards.levelKeyRewards2) {
            for (const reward of fixedLevelRewards.levelKeyRewards2) {
                // quest stage completion credit rewards
                if (reward.rewardType == "RT_CREDITS") {
                    missionCompletionCredits += reward.amount;
                    continue;
                }
                MissionRewards.push({
                    StoreItem: reward.itemType,
                    ItemCount: reward.rewardType === "RT_RESOURCE" ? reward.amount : 1
                });
            }
        }
        if (fixedLevelRewards.levelMission) {
            const levelCreditReward = getLevelCreditRewards(fixedLevelRewards.levelMission);
            if (levelCreditReward) {
                missionCompletionCredits += levelCreditReward;
                logger.debug(`levelCreditReward ${levelCreditReward}`);
            }
        }
    }

    // ignoring tags not in ExportRegions, because it can just be garbage:
    // - https://onlyg.it/OpenWF/SpaceNinjaServer/issues/1013
    // - https://onlyg.it/OpenWF/SpaceNinjaServer/issues/1365
    if (missions) {
        const node = await getRegion(missions.Tag, buildVersion);
        if (node) {
            if (await isEligibleForCreditReward(rewardInfo, missions, node, buildVersion)) {
                // node based credit rewards for mission completion
                const levelCreditReward = getLevelCreditRewards(node);
                if (levelCreditReward) {
                    missionCompletionCredits += levelCreditReward;
                    logger.debug(`levelCreditReward ${levelCreditReward}`);
                }
            }

            if (node.missionReward) {
                missionCompletionCredits += await addFixedLevelRewards(
                    node.missionReward,
                    MissionRewards,
                    buildVersion,
                    rewardInfo
                );
            }

            if (rewardInfo.sortieTag == "Mission1") {
                missionCompletionCredits += 20_000;
                logger.debug(`sortieCreditReward 20000`);
            } else if (rewardInfo.sortieTag == "Mission2") {
                missionCompletionCredits += 30_000;
                logger.debug(`sortieCreditReward 30000`);
            } else if (rewardInfo.sortieTag == "Final") {
                missionCompletionCredits += 50_000;
                logger.debug(`sortieCreditReward 50000`);
            }

            if (missions.Tag == "PlutoToErisJunction") {
                await createMessage(inventory.accountOwnerId, [
                    {
                        sndr: "/Lotus/Language/G1Quests/GolemQuestJordasName",
                        msg: "/Lotus/Language/G1Quests/GolemQuestIntroBody",
                        att: ["/Lotus/Types/Keys/GolemQuest/GolemQuestKeyChainItem"],
                        sub: "/Lotus/Language/G1Quests/GolemQuestIntroTitle",
                        icon: "/Lotus/Interface/Icons/Npcs/JordasPortrait.png",
                        highPriority: true
                    }
                ]);
            }
        }
    }

    if (rewardInfo.useVaultManifest) {
        MissionRewards.push({
            StoreItem: getRandomElement(corruptedMods)!,
            ItemCount: 1
        });
    }

    if (rewardInfo.periodicMissionTag == "EliteAlert" || rewardInfo.periodicMissionTag == "EliteAlertB") {
        missionCompletionCredits += 50_000;
        MissionRewards.push({
            StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/Elitium",
            ItemCount: 1
        });
    }

    if (rewardInfo.ConquestCompleted !== undefined) {
        // 44.0.0 - 44.0.2 gave 3 points for the Warframe and reward track extended to 40, reverted in 44.0.3.
        const isU44_0 =
            buildVersion >= gameToBuildVersionInt["44.0.0"] && buildVersion < gameToBuildVersionInt["44.0.3"];

        let score = 1;
        if (rewardInfo.ConquestHardModeActive === 1) score += 3;

        if (rewardInfo.ConquestPersonalModifiersActive !== undefined)
            score += rewardInfo.ConquestPersonalModifiersActive;
        if (rewardInfo.ConquestEquipmentSuggestionsFulfilled !== undefined)
            score += rewardInfo.ConquestEquipmentSuggestionsFulfilled;
        if (rewardInfo.ConquestEquipmentSuggestionsFulfilledBitfield !== undefined) {
            const bitfield = rewardInfo.ConquestEquipmentSuggestionsFulfilledBitfield;
            if (bitfield & 1) score += isU44_0 ? 3 : 1; // Warframe
            if (bitfield & 2) score += 1; // Primary
            if (bitfield & 4) score += 1; // Secondary
            if (bitfield & 8) score += 1; // Melee
        }

        score *= rewardInfo.ConquestCompleted + 1;

        if (rewardInfo.ConquestCompleted == 2 && rewardInfo.ConquestHardModeActive === 1) score += 1;

        logger.debug(`completed conquest mission ${rewardInfo.ConquestCompleted + 1} for a score of ${score}`);

        const conquestType = rewardInfo.ConquestType;
        const conquestNode =
            conquestType == "HexConquest" ? "EchoesHexConquestHardModeUnlocked" : "EntratiLabConquestHardModeUnlocked";
        if (score >= 25 && inventory.NodeIntrosCompleted.indexOf(conquestNode) == -1)
            inventory.NodeIntrosCompleted.push(conquestNode);

        if (conquestType == "HexConquest") {
            inventory.EchoesHexConquestCacheScoreMission ??= 0;
            if (score > inventory.EchoesHexConquestCacheScoreMission) {
                for (const reward of isU44_0 ? hexConquestRewardsU44_0 : hexConquestRewards) {
                    if (score >= reward.at && inventory.EchoesHexConquestCacheScoreMission < reward.at) {
                        const rolled = getRandomReward(reward.pool)!;
                        logger.debug(`rolled hex conquest reward for reaching ${reward.at} points`, rolled);
                        MissionRewards.push({
                            StoreItem: rolled.type,
                            ItemCount: rolled.itemCount
                        });
                    }
                }
                inventory.EchoesHexConquestCacheScoreMission = score;
            }
        } else {
            const labRewards = isU44_0 ? labConquestRewardsU44_0 : labConquestRewards;
            inventory.EntratiLabConquestCacheScoreMission ??= 0;
            if (score > inventory.EntratiLabConquestCacheScoreMission) {
                for (const reward of labRewards) {
                    if (score >= reward.at && inventory.EntratiLabConquestCacheScoreMission < reward.at) {
                        const rolled = getRandomReward(reward.pool)!;
                        logger.debug(`rolled lab conquest reward for reaching ${reward.at} points`, rolled);
                        MissionRewards.push({
                            StoreItem: rolled.type,
                            ItemCount: rolled.itemCount
                        });
                    }
                }
                inventory.EntratiLabConquestCacheScoreMission = score;
            }
            if (score >= labRewards[labRewards.length - 1].at) {
                await addEmailItem(
                    inventory,
                    "/Lotus/Types/Items/EmailItems/MaxScoreConquestEmailItem",
                    inventoryChanges,
                    buildVersion
                );
            }
        }

        ConquestCompletedMissionsCount = rewardInfo.ConquestCompleted == 2 ? 0 : rewardInfo.ConquestCompleted + 1;
    }

    let nodeControlledByNemesis = false;
    if (inventory.Nemesis) {
        nodeControlledByNemesis = inventory.Nemesis.InfNodes.some(obj => obj.Node == rewardInfo.node);

        if (nemesis || (inventory.Nemesis.Faction == "FC_INFESTATION" && nodeControlledByNemesis)) {
            inventoryChanges.Nemesis ??= {};
            const nodeIndex = inventory.Nemesis.InfNodes.findIndex(obj => obj.Node === rewardInfo.node);
            if (nodeIndex !== -1) inventory.Nemesis.InfNodes.splice(nodeIndex, 1);

            if (inventory.Nemesis.InfNodes.length <= 0) {
                const manifest = getNemesisManifest(inventory.Nemesis.manifest);
                if (inventory.Nemesis.Faction != "FC_INFESTATION") {
                    inventory.Nemesis.Rank = Math.min(inventory.Nemesis.Rank + 1, manifest.systemIndexes.length - 1);
                    inventoryChanges.Nemesis.Rank = inventory.Nemesis.Rank;
                }
                inventory.Nemesis.InfNodes = getInfNodes(manifest, inventory.Nemesis.Rank);
            }

            if (inventory.Nemesis.Faction == "FC_INFESTATION") {
                inventory.Nemesis.MissionCount += 1;
                let antivirusGain = 5;
                antivirusGain *= inventory.nemesisAntivirusGainMultiplier ?? 1;
                inventory.Nemesis.HenchmenKilled = Math.min(inventory.Nemesis.HenchmenKilled + antivirusGain, 95); // 5 progress per mission until 95

                inventoryChanges.Nemesis.MissionCount ??= 0;
                inventoryChanges.Nemesis.MissionCount += 1;
                inventoryChanges.Nemesis.HenchmenKilled ??= 0;
                inventoryChanges.Nemesis.HenchmenKilled = inventory.Nemesis.HenchmenKilled;
            }

            inventoryChanges.Nemesis.InfNodes = inventory.Nemesis.InfNodes;
        }
    }

    if (rewardInfo.JobStage != undefined && rewardInfo.jobId) {
        const result = getSyndicateJob(rewardInfo, buildVersion);
        if (result) {
            const currentJob = result.currentJob;
            const syndicateTag = result.syndicateTag;
            if (syndicateTag === "EntratiSyndicate") {
                let medallionAmount = Math.floor(
                    currentJob.xpAmounts[currentJob.isVault ? 0 : rewardInfo.JobStage] / (rewardInfo.Q ? 0.8 : 1)
                );
                if (currentJob.endless) {
                    const index = rewardInfo.JobStage % currentJob.xpAmounts.length;
                    const excess = Math.floor(rewardInfo.JobStage / (currentJob.xpAmounts.length - 1));
                    medallionAmount = Math.floor(currentJob.xpAmounts[index] * (1 + 0.15000001 * excess));
                }
                if (!isNaN(medallionAmount)) {
                    MissionRewards.push({
                        StoreItem: "/Lotus/StoreItems/Types/Items/Deimos/EntratiFragmentUncommonB",
                        ItemCount: medallionAmount
                    });
                    SyndicateXPItemReward = medallionAmount;
                    logger.debug(
                        `Giving ${medallionAmount} medallions for the ${rewardInfo.JobStage} stage of the ${rewardInfo.JobTier} tier ${currentJob.isVault ? "vault bounty" : "bounty"}`
                    );
                } else {
                    logger.warn(
                        `${currentJob.jobType} tried to give ${medallionAmount} medallions for the ${rewardInfo.JobStage} stage of the ${rewardInfo.JobTier} tier ${currentJob.isVault ? "vault bounty" : "bounty"}`
                    );
                    logger.warn(`currentJob`, { currentJob: currentJob });
                }
            } else if (!currentJob.jobType!.startsWith("/Lotus/Types/Gameplay/NokkoColony/Jobs")) {
                const xpAmount =
                    rewardInfo.JobStage < currentJob.xpAmounts.length
                        ? currentJob.xpAmounts[rewardInfo.JobStage]
                        : currentJob.xpAmounts[0];
                if (rewardInfo.JobStage >= currentJob.xpAmounts.length) {
                    logger.debug(`xpAmount for stage ${rewardInfo.JobStage} is out of bounds, fallback to ${xpAmount}`);
                }
                await addStanding(
                    inventory,
                    buildVersion,
                    syndicateTag,
                    Math.floor(xpAmount / (rewardInfo.Q ? 0.8 : 1)),
                    AffiliationMods
                );
            }
        }
    }

    if (
        rewardInfo.node == "SolNode228" &&
        rewardInfo.EncounterEnemyLevel != undefined &&
        buildVersion < gameToBuildVersionInt["24.4.0"]
    ) {
        const rotation = rewardInfo.EncounterEnemyLevel < 20 ? 0 : rewardInfo.EncounterEnemyLevel < 40 ? 1 : 2;
        await addStanding(inventory, buildVersion, "CetusSyndicate", 200 * 2 ** rotation, AffiliationMods);
    }

    if (rewardInfo.missionType == "MT_DESCENT") {
        inventory.DescentRewards ??= [];
        const entry = inventory.DescentRewards.find(x => x.Category == (isSteelPath ? "DM_COH_HARD" : "DM_COH_NORMAL"));
        if (!entry) {
            throw new Error(`Missing DescentRewards entry`);
        }
        logger.debug(`completed ${rewardInfo.EncounterEnemyLevel} ${entry.Category} floor`);
        if (rewardInfo.EncounterEnemyLevel && rewardInfo.EncounterEnemyLevel > entry.FloorClaimed) {
            entry.FloorClaimed = rewardInfo.EncounterEnemyLevel;
            const reward = entry.PendingRewards.find(x => x.FloorCheckpoint == rewardInfo.EncounterEnemyLevel);
            if (reward) {
                logger.debug(`giving ${entry.Category} floor ${rewardInfo.EncounterEnemyLevel} reward`, {
                    reward: reward.Rewards
                });
                MissionRewards.push(...reward.Rewards);
            }
        }
    }

    if (rewardInfo.challengeMissionId) {
        const [syndicateTag, tierStr, chemistryBuddyStr] = rewardInfo.challengeMissionId.split("_");
        const tier = Number(tierStr);
        const chemistryBuddy = Number(chemistryBuddyStr);
        if (syndicateTag === "ZarimanSyndicate") {
            let medallionAmount = tier + 1;
            if (isSteelPath) medallionAmount = Math.round(medallionAmount * 1.5);
            MissionRewards.push({
                StoreItem: "/Lotus/StoreItems/Types/Gameplay/Zariman/Resources/ZarimanDogTagBounty",
                ItemCount: medallionAmount
            });
            SyndicateXPItemReward = medallionAmount;
            logger.debug(`Giving ${medallionAmount} medallions for the ${tier} tier bounty`);
        } else {
            let standingAmount = (tier + 1) * 1000;
            if (tier > 5) standingAmount = 7500; // InfestedLichBounty
            if (isSteelPath) standingAmount *= 1.5;
            await addStanding(inventory, buildVersion, syndicateTag, standingAmount, AffiliationMods);
        }
        if (syndicateTag == "HexSyndicate" && tier < 6) {
            const buddy = chemistryBuddies[chemistryBuddy];
            const dialogue = getDialogue(inventory, buddy);
            if (Date.now() >= dialogue.BountyChemExpiry.getTime()) {
                logger.debug(`Giving 20 chemistry for ${buddy}`);
                const tomorrowAt0Utc = inventory.noKimCooldowns
                    ? Date.now()
                    : (Math.trunc(Date.now() / 86400_000) + 1) * 86400_000;
                dialogue.Chemistry += 20;
                dialogue.BountyChemExpiry = new Date(tomorrowAt0Utc);
            } else {
                logger.debug(`Already got today's chemistry for ${buddy}`);
            }
        }
        if (isSteelPath) {
            MissionRewards.push({
                StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/SteelEssence",
                ItemCount: 1
            });
        }
    }

    const NemesisTaxInfo: INemesisTaxInfo | undefined = nodeControlledByNemesis
        ? getNemesisTaxInfo(inventory.Nemesis!)
        : undefined;

    // The reward stays in MissionRewards, but is stolen instead of being given to the player.
    const tryStealReward = (reward: IMissionReward): boolean => {
        if (
            !NemesisTaxInfo ||
            NemesisTaxInfo.TaxCreditsOnly ||
            !isTaxableReward(reward) ||
            Math.random() >= NemesisTaxInfo.TaxRate
        ) {
            return false;
        }
        NemesisTaxInfo.TaxedCollectedItems ??= [];
        NemesisTaxInfo.TaxedCollectedItems.push(reward);
        inventory.NemesisTaxedCollectedItems ??= [];
        const existing = inventory.NemesisTaxedCollectedItems.find(x => x.ItemType == reward.StoreItem);
        if (existing) {
            existing.ItemCount += reward.ItemCount;
        } else {
            inventory.NemesisTaxedCollectedItems.push({ ItemType: reward.StoreItem, ItemCount: reward.ItemCount });
        }
        return true;
    };

    for (const reward of MissionRewards) {
        if (tryStealReward(reward)) {
            continue;
        }
        const inventoryChange = await handleStoreItemAcquisition(
            reward.StoreItem,
            inventory,
            reward.ItemCount,
            undefined,
            true,
            undefined,
            undefined,
            buildVersion
        );
        //TODO: combineInventoryChanges improve type safety, merging 2 of the same item?
        //TODO: check for the case when two of the same item are added, combineInventoryChanges should merge them, but the client also merges them
        //TODO: some conditional types to rule out binchanges?
        combineInventoryChanges(inventoryChanges, inventoryChange.InventoryChanges);
    }

    inventory.RegularCredits += missionCompletionCredits;

    const credits = await addCredits(account, buildVersion, inventory, {
        missionCompletionCredits,
        missionDropCredits: creditDrops ?? 0,
        rngRewardCredits: inventoryChanges.RegularCredits ?? 0
    });

    if (NemesisTaxInfo) {
        const taxedCredits = Math.round(credits.TotalCredits[0] * NemesisTaxInfo.TaxRate);
        NemesisTaxInfo.TaxedCredits = taxedCredits;
        inventory.RegularCredits -= taxedCredits;
        inventoryChanges.RegularCredits ??= 0;
        inventoryChanges.RegularCredits -= taxedCredits;
        credits.TotalCredits[1] -= taxedCredits;
        inventory.NemesisTaxedCredits ??= 0;
        inventory.NemesisTaxedCredits += taxedCredits;

        if (!NemesisTaxInfo.TaxCreditsOnly) {
            const fusionPoints =
                (fusionBundles ?? []).reduce(
                    (sum, x) => sum + ExportFusionBundles[x.ItemType].fusionPoints * x.ItemCount,
                    0
                ) +
                MissionRewards.filter(x => fromStoreItem(x.StoreItem) in ExportFusionBundles).reduce(
                    (sum, x) => sum + ExportFusionBundles[fromStoreItem(x.StoreItem)].fusionPoints * x.ItemCount,
                    0
                );
            const taxedFusionPoints = -addFusionPoints(inventory, -Math.round(fusionPoints * NemesisTaxInfo.TaxRate));
            if (taxedFusionPoints) {
                NemesisTaxInfo.TaxedFusionPoints = taxedFusionPoints;
                inventoryChanges.FusionPoints ??= 0;
                inventoryChanges.FusionPoints -= taxedFusionPoints;
                inventory.NemesisTaxedFusionPoints ??= 0;
                inventory.NemesisTaxedFusionPoints += taxedFusionPoints;
            }

            const taxedMiscItems = getTaxedItems(
                // Requiem relics are not taxed.
                miscItems?.filter(x => !isRequiemRelic(x.ItemType)),
                NemesisTaxInfo.TaxRate,
                inventory.MiscItems
            );
            const taxedRawUpgrades = getTaxedItems(
                // Requiem mods are not taxed.
                rawUpgrades?.filter(x => !isRequiemMod(x.ItemType)),
                NemesisTaxInfo.TaxRate * rawUpgradeTaxFactor,
                inventory.RawUpgrades
            );
            // Ayatan Treasures are a separate field in the request.
            const taxedFusionTreasures = getTaxedItems(
                fusionTreasures?.flatMap(x =>
                    "ItemId" in x ? [] : [{ ItemType: x.ItemType, ItemCount: x.ItemCount }]
                ),
                NemesisTaxInfo.TaxRate,
                getUnsocketedFusionTreasures(inventory)
            );
            if (taxedMiscItems.length || taxedRawUpgrades.length || taxedFusionTreasures.length) {
                addMiscItems(
                    inventory,
                    taxedMiscItems.map(x => ({ ItemType: x.ItemType, ItemCount: -x.ItemCount }))
                );
                addMods(
                    inventory,
                    taxedRawUpgrades.map(x => ({ ItemType: x.ItemType, ItemCount: -x.ItemCount }))
                );
                addFusionTreasures(
                    inventory,
                    taxedFusionTreasures.map(x => ({ ItemType: x.ItemType, ItemCount: -x.ItemCount, Sockets: 0 }))
                );
                NemesisTaxInfo.TaxedMiscItems = [...taxedMiscItems, ...taxedRawUpgrades, ...taxedFusionTreasures];
                inventory.NemesisTaxedMiscItems ??= [];
                for (const taxedItem of NemesisTaxInfo.TaxedMiscItems) {
                    const existing = inventory.NemesisTaxedMiscItems.find(x => x.ItemType == taxedItem.ItemType);
                    if (existing) {
                        existing.ItemCount += taxedItem.ItemCount;
                    } else {
                        inventory.NemesisTaxedMiscItems.push(taxedItem);
                    }
                }
            }
        }
    }

    const RecoveredItemInfo: IRecoveredItemInfo | undefined = NemesisKillConvert
        ? { RecoveredMiscItems: [] }
        : undefined;
    if (RecoveredItemInfo) {
        if (inventory.NemesisTaxedCredits) {
            RecoveredItemInfo.RecoveredCredits = inventory.NemesisTaxedCredits;
            inventory.RegularCredits += inventory.NemesisTaxedCredits;
            inventoryChanges.RegularCredits ??= 0;
            inventoryChanges.RegularCredits += inventory.NemesisTaxedCredits;
            credits.TotalCredits[0] += inventory.NemesisTaxedCredits;
            credits.TotalCredits[1] += inventory.NemesisTaxedCredits;
            credits.CreditsBonus[0] += inventory.NemesisTaxedCredits;
            credits.CreditsBonus[1] += inventory.NemesisTaxedCredits;
            inventory.NemesisTaxedCredits = undefined;
        }
        if (inventory.NemesisTaxedFusionPoints) {
            RecoveredItemInfo.RecoveredFusionPoints = addFusionPoints(inventory, inventory.NemesisTaxedFusionPoints);
            inventoryChanges.FusionPoints ??= 0;
            inventoryChanges.FusionPoints += RecoveredItemInfo.RecoveredFusionPoints;
            inventory.NemesisTaxedFusionPoints = undefined;
        }
        if (inventory.NemesisTaxedMiscItems) {
            for (const { ItemType, ItemCount } of inventory.NemesisTaxedMiscItems) {
                RecoveredItemInfo.RecoveredMiscItems.push({ ItemType, ItemCount });
                if (getUpgrade(ItemType)) {
                    addMods(inventory, [{ ItemType, ItemCount }]);
                } else if (
                    ItemType in ExportResources &&
                    ExportResources[ItemType].productCategory == "FusionTreasures"
                ) {
                    addFusionTreasures(inventory, [{ ItemType, ItemCount, Sockets: 0 }]);
                } else {
                    addMiscItems(inventory, [{ ItemType, ItemCount }]);
                }
            }
            inventory.NemesisTaxedMiscItems = undefined;
        }
        if (inventory.NemesisTaxedCollectedItems) {
            for (const { ItemType, ItemCount } of inventory.NemesisTaxedCollectedItems) {
                const inventoryChange = await handleStoreItemAcquisition(
                    ItemType,
                    inventory,
                    ItemCount,
                    undefined,
                    true
                );
                combineInventoryChanges(inventoryChanges, inventoryChange.InventoryChanges);
                // The client does not display RecoveredCollectedItems, so these are reported as RecoveredMiscItems.
                const recoveredType = fromStoreItem(ItemType);
                const existing = RecoveredItemInfo.RecoveredMiscItems.find(x => x.ItemType == recoveredType);
                if (existing) {
                    existing.ItemCount += ItemCount;
                } else {
                    RecoveredItemInfo.RecoveredMiscItems.push({ ItemType: recoveredType, ItemCount });
                }
            }
            inventory.NemesisTaxedCollectedItems = undefined;
        }
    }

    if (voidTearWave && voidTearWave.Participants[0].QualifiesForReward) {
        if (!voidTearWave.Participants[0].HaveRewardResponse && !voidTearWave.Participants[0].Reward) {
            // non-endless fissure in solo mode; giving reward now
            const reward = await crackRelic(inventory, voidTearWave.Participants[0], inventoryChanges);
            const missionReward = { StoreItem: reward.type, ItemCount: reward.itemCount };
            MissionRewards.push(missionReward);
            if (tryStealReward(missionReward)) {
                // The relic's reward was already given, so take it back.
                combineInventoryChanges(
                    inventoryChanges,
                    await addItem(inventory, fromStoreItem(reward.type), -reward.itemCount)
                );
            }
        } else if (inventory.MissionRelicRewards) {
            // endless fissure or non-endless fissure in multiplayer

            await ensureRelicRewardIsCorrect(inventory, voidTearWave);
            await inventory.save(); // needed to avoid conflict on MissionRelicRewards

            // already gave reward(s) but should still show in EOM screen
            for (const reward of inventory.MissionRelicRewards) {
                const missionReward = {
                    StoreItem: reward.ItemType,
                    ItemCount: reward.ItemCount
                };
                MissionRewards.push(missionReward);
                if (tryStealReward(missionReward)) {
                    await addItem(inventory, fromStoreItem(reward.ItemType), -reward.ItemCount);
                }
            }
            inventory.MissionRelicRewards = undefined;
        }
    }

    if (strippedItems) {
        if (endOfMatchUpload) {
            for (const si of strippedItems) {
                if (si.DropTable in droptableAliases) {
                    logger.debug(`rewriting ${si.DropTable} to ${droptableAliases[si.DropTable]}`);
                    si.DropTable = droptableAliases[si.DropTable];
                }
                if (
                    si.DropTable == "/Lotus/Types/DropTables/Tau/TwelveMinuteWar/TMWPrimeMinibossSteelPathDropTable" &&
                    !si.DROP_MOD
                ) {
                    logger.debug(
                        `reinterpreting drops from TMWPrimeMinibossSteelPathDropTable: DROP_MISC_ITEM -> DROP_MOD`
                    );
                    si.DROP_MOD = si.DROP_MISC_ITEM;
                    si.DROP_MISC_ITEM = undefined;
                }
                if (
                    si.DropTable == "/Lotus/Types/DropTables/EidolonDropTables/TeralystCapturedDropTable" &&
                    si.DROP_MOD &&
                    inventory.teralystCapturePlatinumBonus != null &&
                    inventory.teralystCapturePlatinumBonus > 0
                ) {
                    inventory.pendingPremiumCredits ??= 0;
                    inventory.pendingPremiumCredits += inventory.teralystCapturePlatinumBonus * si.DROP_MOD.length;
                    logger.debug(
                        `captured x${si.DROP_MOD.length} teralyst, gave ${inventory.teralystCapturePlatinumBonus * si.DROP_MOD.length} platinum`
                    );
                }
                if (
                    si.DropTable == "/Lotus/Types/DropTables/EidolonDropTables/TeralystBigCapturedDropTable" &&
                    si.DROP_MOD &&
                    inventory.gantulystCapturePlatinumBonus != null &&
                    inventory.gantulystCapturePlatinumBonus > 0
                ) {
                    inventory.pendingPremiumCredits ??= 0;
                    inventory.pendingPremiumCredits += inventory.gantulystCapturePlatinumBonus * si.DROP_MOD.length;
                    logger.debug(
                        `captured x${si.DROP_MOD.length} gantulyst, gave ${inventory.gantulystCapturePlatinumBonus * si.DROP_MOD.length} platinum`
                    );
                }
                if (
                    si.DropTable == "/Lotus/Types/DropTables/EidolonDropTables/TeralystRainCapturedDropTable" &&
                    si.DROP_MOD &&
                    inventory.hydrolystCapturePlatinumBonus != null &&
                    inventory.hydrolystCapturePlatinumBonus > 0
                ) {
                    inventory.pendingPremiumCredits ??= 0;
                    inventory.pendingPremiumCredits += inventory.hydrolystCapturePlatinumBonus * si.DROP_MOD.length;
                    logger.debug(
                        `captured x${si.DROP_MOD.length} hydrolist, gave ${inventory.hydrolystCapturePlatinumBonus * si.DROP_MOD.length} platinum`
                    );
                }
                const droptables = ExportEnemies.droptables[si.DropTable] ?? [];
                if (si.DROP_MOD) {
                    const modDroptable = droptables.find(x => x.type == "mod");
                    if (modDroptable) {
                        for (let i = 0; i != si.DROP_MOD.length; ++i) {
                            let reward: (typeof modDroptable.items)[number] | undefined;
                            if (eidolonCaptureDropTables.has(si.DropTable) && sharedSessionId) {
                                const seed = catBreadHash(`${sharedSessionId}:${si.DropTable}:${i}`);
                                reward = new SRng(seed).randomReward(modDroptable.items);
                            } else {
                                reward = getRandomReward(modDroptable.items);
                            }
                            if (!reward) continue;
                            logger.debug(`stripped droptable (mods pool) rolled`, reward);
                            await addItem(inventory, reward.type);
                            MissionRewards.push({
                                StoreItem: toStoreItem(reward.type),
                                ItemCount: 1,
                                FromEnemyCache: true // to show "identified"
                            });
                        }
                    } else {
                        logger.error(`unknown droptable ${si.DropTable} for DROP_MOD`);
                    }
                }
                if (si.DROP_BLUEPRINT) {
                    const blueprintDroptable = droptables.find(x => x.type == "blueprint");
                    if (blueprintDroptable) {
                        for (let i = 0; i != si.DROP_BLUEPRINT.length; ++i) {
                            const reward = getRandomReward(blueprintDroptable.items)!;
                            logger.debug(`stripped droptable (blueprints pool) rolled`, reward);
                            await addItem(inventory, reward.type);
                            MissionRewards.push({
                                StoreItem: toStoreItem(reward.type),
                                ItemCount: 1,
                                FromEnemyCache: true // to show "identified"
                            });
                        }
                    } else {
                        logger.error(`unknown droptable ${si.DropTable} for DROP_BLUEPRINT`);
                    }
                }
                // e.g. H-09 Apex Turret Sumdali
                if (si.DROP_MISC_ITEM) {
                    const resourceDroptable = droptables.find(x => x.type == "resource");
                    if (resourceDroptable) {
                        for (let i = 0; i != si.DROP_MISC_ITEM.length; ++i) {
                            const reward = getRandomReward(resourceDroptable.items)!;
                            logger.debug(`stripped droptable (resources pool) rolled`, reward);
                            if (Object.keys(await addItem(inventory, reward.type)).length == 0) {
                                logger.debug(`item already owned, skipping`);
                            } else {
                                MissionRewards.push({
                                    StoreItem: toStoreItem(reward.type),
                                    ItemCount: 1,
                                    FromEnemyCache: true // to show "identified"
                                });
                            }
                        }
                    } else {
                        logger.error(`unknown droptable ${si.DropTable} for DROP_MISC_ITEM`);
                    }
                }

                if (si.DropTable == "/Lotus/Types/DropTables/ContainerDropTables/VoidVaultMissionRewardsDropTable") {
                    // Consume netracells search pulse; only when the container reward was picked up. Discussed in https://onlyg.it/OpenWF/SpaceNinjaServer/issues/2673
                    updateEntratiVault(inventory);
                    inventory.EntratiVaultCountLastPeriod! += 1;
                }
            }
        } else {
            logger.debug(`ignoring StrippedItems in intermediate inventory update, deferring until extraction`);
        }
    }

    if (challengeInstanceStates) {
        inventory.ChallengeInstanceStates ??= [];
        for (const challenge of challengeInstanceStates) {
            const inventoryState = inventory.ChallengeInstanceStates.find(
                c => toOid2(c._id, buildVersion) == challenge.id
            );
            if (inventoryState) {
                inventoryState.Progress = challenge.Progress;
                inventoryState.IsRewardCollected = challenge.IsRewardCollected;
            } else {
                inventory.ChallengeInstanceStates.push({
                    params: challenge.params,
                    Progress: challenge.Progress,
                    IsRewardCollected: challenge.IsRewardCollected,
                    _id: toObjectId(fromOid(challenge.id))
                });
            }
        }
    }

    return {
        inventoryChanges,
        MissionRewards,
        credits,
        AffiliationMods,
        SyndicateXPItemReward,
        ConquestCompletedMissionsCount,
        NemesisTaxInfo,
        RecoveredItemInfo
    };
};

const addCredits = async (
    account: TAccountDocument,
    buildVersion: number,
    inventory: TInventoryDatabaseDocument,
    {
        missionDropCredits,
        missionCompletionCredits,
        rngRewardCredits
    }: { missionDropCredits: number; missionCompletionCredits: number; rngRewardCredits: number }
): Promise<IMissionCredits> => {
    const finalCredits: IMissionCredits = {
        MissionCredits: [missionDropCredits, missionDropCredits],
        CreditsBonus: [missionCompletionCredits, missionCompletionCredits],
        TotalCredits: [0, 0]
    };

    const today = Math.trunc(Date.now() / 86400000) * 86400;
    if (account.DailyFirstWinDate != today) {
        account.DailyFirstWinDate = today;
        await account.save();

        logger.debug(`daily first win, doubling missionCompletionCredits (${missionCompletionCredits})`);

        finalCredits.DailyMissionBonus = true;
        inventory.RegularCredits += missionCompletionCredits;
        finalCredits.CreditsBonus[1] *= 2;
    }

    const totalCredits = missionDropCredits + finalCredits.CreditsBonus[1] + rngRewardCredits;
    finalCredits.TotalCredits = [totalCredits, totalCredits];

    if (config.worldState?.creditBoostMultiplier) {
        inventory.RegularCredits += finalCredits.TotalCredits[1] * (config.worldState.creditBoostMultiplier - 1);
        finalCredits.TotalCredits[1] *= config.worldState.creditBoostMultiplier;
    }
    const now = Math.trunc(Date.now() / 1000); // TOVERIFY: Should we maybe subtract mission time as to apply credit boosters that expired during mission?
    if ((inventory.Boosters.find(x => x.ItemType == "/Lotus/Types/Boosters/CreditBooster")?.ExpiryDate ?? 0) > now) {
        inventory.RegularCredits += finalCredits.TotalCredits[1];
        finalCredits.TotalCredits[1] += finalCredits.TotalCredits[1];
    }
    if ((inventory.Boosters.find(x => x.ItemType == "/Lotus/Types/Boosters/CreditBlessing")?.ExpiryDate ?? 0) > now) {
        inventory.RegularCredits += finalCredits.TotalCredits[1] * 0.25;
        finalCredits.TotalCredits[1] += finalCredits.TotalCredits[1] * 0.25;
    }

    if (buildVersion < gameToBuildVersionInt["31.0.0"]) {
        // These clients show CreditsBonus[1] + MissionCredits instead of TotalCredits, so both need to include boosters.
        const multiplier = totalCredits ? finalCredits.TotalCredits[1] / totalCredits : 1;
        finalCredits.MissionCredits = Math.trunc(missionDropCredits * multiplier);
        finalCredits.CreditsBonus[1] = Math.trunc(finalCredits.TotalCredits[1]) - finalCredits.MissionCredits;
    }

    return finalCredits;
};

export const addFixedLevelRewards = async (
    rewards: IMissionRewardExternal & { randomizedItems?: string },
    MissionRewards: IMissionReward[],
    buildVersion: number,
    rewardInfo?: IRewardInfo
): Promise<number> => {
    let missionBonusCredits = 0;
    if (rewards.credits) {
        missionBonusCredits += rewards.credits;
    }
    if (rewards.items) {
        for (const item of rewards.items) {
            MissionRewards.push({
                StoreItem: item,
                ItemCount: 1
            });
        }
    }
    if (rewards.countedItems) {
        for (const item of rewards.countedItems) {
            MissionRewards.push({
                StoreItem: toStoreItem(item.ItemType),
                ItemCount: item.ItemCount
            });
        }
    }
    if (rewards.countedStoreItems) {
        for (const item of rewards.countedStoreItems) {
            MissionRewards.push(item);
        }
    }
    const droptableName = rewards.droptable ?? rewards.randomizedItems;
    if (droptableName) {
        const droptable = getMissionDeck(droptableName, buildVersion);
        if (droptable) {
            const rotations: number[] =
                rewardInfo && droptableName != "/Lotus/Types/Game/MissionDecks/ProjectNightwatchBonusRewards"
                    ? await getRotations(rewardInfo, buildVersion)
                    : [0];
            if (droptableName.startsWith("/Lotus/Types/Game/MissionDecks/VoidKeyMissionRewards/")) {
                logger.debug(`rolling ${droptableName} for ${rotations.length} void tower rewards`);
                const RARITY_TO_PROBABILITY: Record<TRarity, number> = {
                    COMMON: 0.2533,
                    UNCOMMON: 0.11,
                    RARE: 0.02,
                    LEGENDARY: 0
                };
                const pool = droptable[0].map(x => ({
                    type: x.type,
                    itemCount: x.itemCount,
                    probability: RARITY_TO_PROBABILITY[x.rarity!]
                }));
                const rng = new SRng(BigInt(rewardInfo?.rewardSeed ?? generateRewardSeed()) ^ 0xffffffffffffffffn);
                for (let i = 0; i != rotations.length; ++i) {
                    const reward = getRandomRewardByChance(pool, rng);
                    if (reward) {
                        MissionRewards.push({
                            StoreItem: reward.type,
                            ItemCount: reward.itemCount
                        });
                    }
                }
            } else {
                logger.debug(`rolling ${droptableName} for level key rewards`, { rotations });
                for (const tier of rotations) {
                    const reward = getRandomRewardByChance(droptable[tier]);
                    if (reward) {
                        MissionRewards.push({
                            StoreItem: reward.type,
                            ItemCount: reward.itemCount
                        });
                    }
                }
            }
        } else {
            logger.error(`unknown droptable ${droptableName}`);
        }
    }
    return missionBonusCredits;
};

function getLevelCreditRewards(node: Partial<IRegion>): number | undefined {
    if (node.minEnemyLevel) return 1000 + (node.minEnemyLevel - 1) * 100;
    return undefined;

    //TODO: get dark sektor fixed credit rewards and railjack bonus
}

// Between U18.4.5 and U19, all other sortie rewards could only be received once per season.
const repeatableSortieRewards = [
    "/Lotus/StoreItems/Upgrades/Mods/Fusers/RareLvl5ModFuser",
    "/Lotus/StoreItems/Upgrades/Mods/FusionBundles/RareLvl5FusionBundle",
    "/Lotus/StoreItems/Upgrades/Mods/FusionBundles/RareFusionBundle",
    "/Lotus/StoreItems/Types/Recipes/Components/OrokinReactorBlueprint",
    "/Lotus/StoreItems/Types/Recipes/Components/OrokinCatalystBlueprint",
    "/Lotus/StoreItems/Upgrades/Mods/Fusers/LegendaryModFuser",
    "/Lotus/StoreItems/Types/Items/MiscItems/UtilityUnlocker"
];

async function getRandomMissionDrops(
    buildVersion: number,
    inventory: TInventoryDatabaseDocument,
    RewardInfo: IRewardInfo,
    levelKeyName: string | undefined,
    mission: IMission | undefined,
    tierOverride: number | undefined,
    firstCompletion: boolean,
    isSteelPath: boolean
): Promise<IMissionReward[]> {
    const drops: IMissionReward[] = [];
    if (RewardInfo.sortieTag == "Final" && firstCompletion) {
        const arr = RewardInfo.sortieId!.split("_");
        let sortieId = arr[1];
        if (sortieId == "Lite") {
            sortieId = arr[2];

            const boss = getLiteSortie(idToWeek(sortieId)).Boss;
            let crystalType = {
                SORTIE_BOSS_AMAR: "/Lotus/StoreItems/Types/Gameplay/NarmerSorties/ArchonCrystalAmar",
                SORTIE_BOSS_NIRA: "/Lotus/StoreItems/Types/Gameplay/NarmerSorties/ArchonCrystalNira",
                SORTIE_BOSS_BOREAL: "/Lotus/StoreItems/Types/Gameplay/NarmerSorties/ArchonCrystalBoreal"
            }[boss];
            const attenTag = {
                SORTIE_BOSS_AMAR: "NarmerSortieAmarCrystalRewards",
                SORTIE_BOSS_NIRA: "NarmerSortieNiraCrystalRewards",
                SORTIE_BOSS_BOREAL: "NarmerSortieBorealCrystalRewards"
            }[boss];
            const attenIndex = inventory.SortieRewardAttenuation?.findIndex(x => x.Tag == attenTag) ?? -1;
            const mythicProbability =
                0.2 + (inventory.SortieRewardAttenuation?.find(x => x.Tag == attenTag)?.Atten ?? 0);
            if (Math.random() < mythicProbability) {
                crystalType += "Mythic";
                if (attenIndex != -1) {
                    inventory.SortieRewardAttenuation!.splice(attenIndex, 1);
                }
            } else {
                if (attenIndex == -1) {
                    inventory.SortieRewardAttenuation ??= [];
                    inventory.SortieRewardAttenuation.push({
                        Tag: attenTag,
                        Atten: 0.2
                    });
                } else {
                    inventory.SortieRewardAttenuation![attenIndex].Atten += 0.2;
                }
            }

            drops.push({ StoreItem: crystalType, ItemCount: 1 });

            const drop = getRandomRewardByChance(
                ExportRewards["/Lotus/Types/Game/MissionDecks/ArchonSortieRewards"][0]
            )!;
            drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount });
            inventory.LastLiteSortieReward = [
                {
                    SortieId: new Types.ObjectId(sortieId),
                    StoreItem: drop.itemCount > 1 ? drop.type + drop.itemCount : drop.type,
                    Manifest: "/Lotus/Types/Game/MissionDecks/ArchonSortieRewards"
                }
            ];
        } else {
            const manifest = getSortieRewardsManifest(buildVersion);
            const pool = getSortieRewards(buildVersion);
            let drop = getRandomRewardByChance(pool)!;
            let receivedThisSeason: ILastSortieRewardDatabase[] = [];
            if (buildVersion >= gameToBuildVersionInt["18.4.5"] && buildVersion < gameToBuildVersionInt["19.0.0"]) {
                receivedThisSeason = (inventory.LastSortieReward ?? []).filter(
                    x => x.Manifest == manifest && !repeatableSortieRewards.some(y => x.StoreItem.startsWith(y))
                );
                if (receivedThisSeason.some(x => x.StoreItem == drop.type)) {
                    drop = getRandomRewardByChance(pool.filter(x => x.itemCount > 1))!;
                }
            }
            // These clients expect the bare type even if there's more than one.
            const omitCount =
                buildVersion < gameToBuildVersionInt["18.4.5"] ||
                (buildVersion >= gameToBuildVersionInt["18.18.0"] && buildVersion < gameToBuildVersionInt["19.0.0"]);
            inventory.LastSortieReward = [
                ...receivedThisSeason,
                {
                    SortieId: new Types.ObjectId(sortieId),
                    StoreItem: drop.itemCount > 1 && !omitCount ? drop.type + drop.itemCount : drop.type,
                    Manifest: manifest
                }
            ];
            drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount });
        }
    }
    if (RewardInfo.periodicMissionTag?.startsWith("HardDaily")) {
        drops.push({
            StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/SteelEssence",
            ItemCount: 5
        });
    }
    //RailJack Steel Essences Reward (43.0.6)
    if (
        RewardInfo.node.includes("CrewBattleNode") &&
        mission?.Tier &&
        shouldDoServerQol("railjackSteelEssencesReward", buildVersion)
    ) {
        drops.push({
            StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/SteelEssence",
            ItemCount: 2
        });
    }
    const region = await getRegion(RewardInfo.node, buildVersion);
    if (region) {
        let rewardManifests: readonly string[];
        const { tier: duviriTier, bonusTier: duviriBonusTier } = unpackDuviriTier(RewardInfo.T);
        if (RewardInfo.periodicMissionTag == "EliteAlert" || RewardInfo.periodicMissionTag == "EliteAlertB") {
            rewardManifests = ["/Lotus/Types/Game/MissionDecks/EliteAlertMissionRewards/EliteAlertMissionRewards"];
        } else if (
            RewardInfo.invasionId &&
            region.missionType == "MT_ASSASSINATION" &&
            (await getInvasionByOid(RewardInfo.invasionId))?.Faction == "FC_INFESTATION"
        ) {
            // Invasion assassination has Phorid has the boss who should drop Nyx parts
            rewardManifests = ["/Lotus/Types/Game/MissionDecks/BossMissionRewards/NyxRewards"];
        } else if (RewardInfo.alertId || RewardInfo.invasionId) {
            // Alerts and invasions only give their own reward.
            rewardManifests = [];
        } else if (RewardInfo.sortieId) {
            // Sortie mission types differ from the underlying node and hence also don't give rewards from the underlying nodes.
            // Assassinations in non-lite sorties are an exception to this.
            if (region.missionType == "MT_ASSASSINATION") {
                const arr = RewardInfo.sortieId.split("_");
                let giveNodeReward = false;
                if (arr[1] != "Lite") {
                    const day = idToDay(arr[1]);
                    giveNodeReward =
                        buildVersion < gameToBuildVersionInt["19.13.0"]
                            ? getLegacySortie(day, buildVersion).Variants.find(x => x.node == arr[0])?.missionIndex ==
                              LEGACY_SORTIE_ASSASSINATION
                            : getSortie(day, buildVersion).Variants.find(x => x.node == arr[0])!.missionType ==
                              "MT_ASSASSINATION";
                }
                rewardManifests = giveNodeReward ? region.rewardManifests : [];
            } else {
                rewardManifests = [];
            }
        } else if (RewardInfo.node == "SolNode257") {
            //  The Perita Rebellion Hard mode "The Guilty" drops a random Tektolyst Artifact Arcane as same as Dactolyst rotations C
            rewardManifests = ["/Lotus/Types/Game/MissionDecks/TauMissionRewards/OldPeaceTwelveRewardsDactolyst"];
        } else if (duviriTier == eDuviriTier.WARFRAME_STATIC_ARENA) {
            // Undercroft extra/side portal (normal mode), gives 1 Pathos Clamp + Duviri Arcane.
            drops.push({
                StoreItem: "/Lotus/StoreItems/Types/Gameplay/Duviri/Resource/DuviriDragonDropItem",
                ItemCount: 1
            });
            rewardManifests = [
                "/Lotus/Types/Game/MissionDecks/DuviriEncounterRewards/DuviriStaticUndercroftResourceRewards"
            ];
        } else if (duviriTier == eDuviriTier.STEELPATHWARFRAME_STATIC_ARENA) {
            // Undercroft extra/side portal (steel path), gives 3 Pathos Clamps + 2 Steel Essence + Eidolon Arcane.
            drops.push({
                StoreItem: "/Lotus/StoreItems/Types/Gameplay/Duviri/Resource/DuviriDragonDropItem",
                ItemCount: 3
            });
            drops.push({
                StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/SteelEssence",
                ItemCount: 2
            });
            rewardManifests = [
                "/Lotus/Types/Game/MissionDecks/DuviriEncounterRewards/DuviriSteelPathStaticUndercroftResourceRewards"
            ];
        } else if (duviriTier == eDuviriTier.MURMURINVASIONFINAL_REWARDS) {
            if (mission?.Tier == 1) {
                logger.warn(`non-steel path duviri murmur tier used on steel path?!`);
            }
            drops.push({
                StoreItem: "/Lotus/StoreItems/Types/Gameplay/Duviri/Resource/DuviriDragonDropItem",
                ItemCount: 10
            });
            rewardManifests = ["/Lotus/Types/Game/MissionDecks/DuviriEncounterRewards/DuviriMurmurFinalChestRewards"];
        } else if (duviriTier == eDuviriTier.STEELMURMURINVASIONFINAL_REWARDS) {
            drops.push({
                StoreItem: "/Lotus/StoreItems/Types/Gameplay/Duviri/Resource/DuviriDragonDropItem",
                ItemCount: 15
            });
            rewardManifests = [
                "/Lotus/Types/Game/MissionDecks/DuviriEncounterRewards/DuviriMurmurFinalSteelChestRewards"
            ];
        } else if (duviriTier == eDuviriTier.DRAGON || duviriTier == eDuviriTier.STEELDRAGON) {
            // Orowyrm chest, gives 10 Pathos Clamps, or 15 + 5 Steel Essence on Steel Path.
            drops.push({
                StoreItem: "/Lotus/StoreItems/Types/Gameplay/Duviri/Resource/DuviriDragonDropItem",
                ItemCount: duviriTier == eDuviriTier.STEELDRAGON ? 15 : 10
            });
            if (duviriTier == eDuviriTier.STEELDRAGON) {
                drops.push({
                    StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/SteelEssence",
                    ItemCount: 5
                });
            }
            rewardManifests = [];
        } else {
            rewardManifests = region.rewardManifests;
        }
        if (duviriBonusTier in duviriBonusRewards) {
            rewardManifests = [...rewardManifests, duviriBonusRewards[duviriBonusTier]];
        }

        let rotations: number[] = [];
        if (RewardInfo.jobId && RewardInfo.JobStage! >= 0) {
            const result = getSyndicateJob(RewardInfo, buildVersion);

            if (result) {
                const currentJob = result.currentJob;
                const jobType = currentJob.jobType!;
                if (currentJob.rewards != "") rewardManifests = [currentJob.rewards];
                if (currentJob.xpAmounts.length > 1) {
                    const curentStage = RewardInfo.JobStage! + 1;
                    const totalStage = currentJob.xpAmounts.length;
                    let tableIndex = 1; // Stage 2, Stage 3 of 4, and Stage 3 of 5

                    if (curentStage == 1) {
                        tableIndex = 0;
                    } else if (curentStage == totalStage) {
                        tableIndex = 3;
                    } else if (totalStage == 5 && curentStage == 4) {
                        tableIndex = 2;
                    }

                    if (jobType.startsWith("/Lotus/Types/Gameplay/NokkoColony/Jobs/NokkoJob")) {
                        if (RewardInfo.JobStage === currentJob.xpAmounts.length - 1) {
                            rotations = [0, 1, 2];
                        } else {
                            rewardManifests = [];
                        }
                    } else {
                        rotations = [tableIndex];
                    }
                } else {
                    rotations = [0];
                }
                if (jobType == "/Lotus/Types/Gameplay/Eidolon/Jobs/NewbieJob") {
                    rotations = [3];
                    if (RewardInfo.Q) rotations.push(3);
                } else if (
                    RewardInfo.Q &&
                    (RewardInfo.JobStage === currentJob.xpAmounts.length - 1 || jobType.endsWith("VaultBounty")) &&
                    !jobType.startsWith("/Lotus/Types/Gameplay/NokkoColony/Jobs/NokkoJob") &&
                    !jobType.startsWith("/Lotus/Types/Gameplay/Venus/Jobs/Heists/") &&
                    !currentJob.endless
                ) {
                    rotations.push(ExportRewards[currentJob.rewards].length - 1);
                }
            }
        } else if (RewardInfo.challengeMissionId) {
            const [syndicateTag, tierStr, , manifestTag] = RewardInfo.challengeMissionId.split("_");
            const tauFornaxLocation = manifestTag == "Docks" ? "Dock" : manifestTag;
            const rewardTables: Record<string, string[]> = {
                EntratiLabSyndicate: [
                    "/Lotus/Types/Game/MissionDecks/EntratiLabJobMissionReward/TierATableRewards",
                    "/Lotus/Types/Game/MissionDecks/EntratiLabJobMissionReward/TierBTableRewards",
                    "/Lotus/Types/Game/MissionDecks/EntratiLabJobMissionReward/TierCTableRewards",
                    "/Lotus/Types/Game/MissionDecks/EntratiLabJobMissionReward/TierDTableRewards",
                    "/Lotus/Types/Game/MissionDecks/EntratiLabJobMissionReward/TierETableRewards"
                ],
                ZarimanSyndicate: [
                    "/Lotus/Types/Game/MissionDecks/ZarimanJobMissionRewards/TierATableRewards",
                    "/Lotus/Types/Game/MissionDecks/ZarimanJobMissionRewards/TierBTableRewards",
                    "/Lotus/Types/Game/MissionDecks/ZarimanJobMissionRewards/TierCTableARewards", // [sic]
                    "/Lotus/Types/Game/MissionDecks/ZarimanJobMissionRewards/TierDTableRewards",
                    "/Lotus/Types/Game/MissionDecks/ZarimanJobMissionRewards/TierETableRewards"
                ],
                HexSyndicate: [
                    "/Lotus/Types/Game/MissionDecks/1999MissionRewards/TierABountyRewards",
                    "/Lotus/Types/Game/MissionDecks/1999MissionRewards/TierBBountyRewards",
                    "/Lotus/Types/Game/MissionDecks/1999MissionRewards/TierCBountyRewards",
                    "/Lotus/Types/Game/MissionDecks/1999MissionRewards/TierDBountyRewards",
                    "/Lotus/Types/Game/MissionDecks/1999MissionRewards/TierEBountyRewards",
                    "/Lotus/Types/Game/MissionDecks/1999MissionRewards/TierFBountyRewards",
                    "/Lotus/Types/Game/MissionDecks/1999MissionRewards/InfestedLichBountyRewards"
                ],
                TauFornaxSyndicate: [
                    `/Lotus/Types/Game/MissionDecks/TauFornaxMissionRewards/${tauFornaxLocation}TierABountyRewards`,
                    `/Lotus/Types/Game/MissionDecks/TauFornaxMissionRewards/${tauFornaxLocation}TierBBountyRewards`,
                    `/Lotus/Types/Game/MissionDecks/TauFornaxMissionRewards/${tauFornaxLocation}TierCBountyRewards`,
                    `/Lotus/Types/Game/MissionDecks/TauFornaxMissionRewards/${tauFornaxLocation}TierDBountyRewards`,
                    "/Lotus/Types/Game/MissionDecks/TauFornaxMissionRewards/TauFornaxInitiationRewards",
                    "/Lotus/Types/Game/MissionDecks/TauFornaxMissionRewards/TauFornaxInitiationRewards"
                ]
            };

            const tier = Number(tierStr);
            const rewardTable = rewardTables[syndicateTag][tier];

            if (rewardTable) {
                rewardManifests = [rewardTable];
                rotations = [0];
            } else {
                logger.error(`Unknown syndicate or tier: ${RewardInfo.challengeMissionId}`);
            }
        } else {
            if (RewardInfo.node == "SolNode238") {
                // The Circuit
                const category = mission?.Tier == 1 ? "EXC_HARD" : "EXC_NORMAL";
                const progress = inventory.EndlessXP?.find(x => x.Category == category);
                if (progress) {
                    // https://wiki.warframe.com/w/The%20Circuit#Tiers_and_Weekly_Rewards
                    const roundsCompleted = RewardInfo.rewardQualifications?.length || 0;
                    if (roundsCompleted >= 1) {
                        progress.Earn += 100;
                    }
                    if (roundsCompleted >= 2) {
                        progress.Earn += 110;
                    }
                    if (roundsCompleted >= 3) {
                        progress.Earn += 125;
                    }
                    if (roundsCompleted >= 4) {
                        progress.Earn += 145;
                        if (progress.BonusAvailable && progress.BonusAvailable.getTime() <= Date.now()) {
                            progress.Earn += 50;
                            progress.BonusAvailable = new Date(Date.now() + 24 * 3600_000); // TOVERIFY
                        }
                    }
                    if (roundsCompleted >= 5) {
                        progress.Earn += (roundsCompleted - 4) * 170;
                    }
                }
                tierOverride = 0;
            }
            rotations = await getRotations(RewardInfo, buildVersion, tierOverride);
        }
        if (rewardManifests.length != 0) {
            logger.debug(`generating random mission rewards`, { rewardManifests, rotations });
        }
        // Disabling this warning because the inventory reward seed is only what is used when matchmaking is set to solo.
        /*if (RewardInfo.rewardSeed) {
            if (RewardInfo.rewardSeed != inventory.RewardSeed) {
                logger.warn(`RewardSeed mismatch:`, { client: RewardInfo.rewardSeed, database: inventory.RewardSeed });
            }
        }*/
        const rng = new SRng(BigInt(RewardInfo.rewardSeed ?? generateRewardSeed()) ^ 0xffffffffffffffffn);
        rewardManifests.forEach(name => {
            const table = getMissionDeck(name, buildVersion);
            if (!table) {
                logger.error(`unknown droptable: ${name}`);
                return;
            }
            for (const rotation of rotations) {
                const rotationRewards = table[rotation];
                const drop = getRandomRewardByChance(rotationRewards, rng);
                if (drop) {
                    drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount });

                    // Spy mission rewards should show as "Identified"
                    if (RewardInfo.VaultsCracked) {
                        drops[drops.length - 1].FromEnemyCache = true;
                    }
                }
            }
        });

        if (
            RewardInfo.node == "SolNode228" &&
            RewardInfo.EncounterEnemyLevel != undefined &&
            buildVersion < gameToBuildVersionInt["24.4.0"]
        ) {
            const rotation = RewardInfo.EncounterEnemyLevel < 20 ? 0 : RewardInfo.EncounterEnemyLevel < 40 ? 1 : 2;
            const drop = getRandomRewardByChance(eidolonIncursionRewards[rotation], rng);
            if (drop) {
                drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount });
            }
        }

        // Railjack Abandoned Cache Rewards, Rotation A (Mandatory Objectives)
        if (RewardInfo.POICompletions) {
            if (region.cacheRewardManifest) {
                const deck = ExportRewards[region.cacheRewardManifest];
                for (let cache = 0; cache != RewardInfo.POICompletions; ++cache) {
                    const drop = getRandomRewardByChance(deck[0]);
                    if (drop) {
                        drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount, FromEnemyCache: true });
                    }
                }
            } else {
                logger.error(`POI completed, but there was no cache reward manifest at ${RewardInfo.node}`);
            }
        }

        // Railjack Abandoned Cache Rewards, Rotation B (Optional Objectives)
        if (RewardInfo.LootDungeonCompletions) {
            if (region.cacheRewardManifest) {
                const deck = ExportRewards[region.cacheRewardManifest];
                for (let cache = 0; cache != RewardInfo.LootDungeonCompletions; ++cache) {
                    const drop = getRandomRewardByChance(deck[1]);
                    if (drop) {
                        drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount, FromEnemyCache: true });
                    }
                }
            } else {
                logger.error(`Loot dungeon completed, but there was no cache reward manifest at ${RewardInfo.node}`);
            }
        }

        //Railjack Extra End-Of-Mission Reward. Extra resource bundles rewarded on mission completion.
        if (
            region.missionType == "MT_RAILJACK" &&
            shouldDoServerQol("railjackExtraResourceBundlesReward", buildVersion)
        ) {
            if (
                ![
                    "CrewBattleNode557", //NemesisShowdownNodeGrineer
                    "CrewBattleNode558", //NemesisShowdownNodeCorpus
                    "CrewBattleNode559" //NemesisShowdownNodeInfested
                ].includes(RewardInfo.node)
            ) {
                let table: TMissionDeck | undefined;
                let droptimes = 0;
                if (region.faction == "FC_GRINEER") {
                    table = getMissionDeck(
                        "/Lotus/Types/Game/MissionDecks/RailjackMissionRewards/GrineerRailjackResourceRewards",
                        buildVersion
                    );
                    droptimes = 2;
                }
                if (region.faction == "FC_CORPUS") {
                    table = getMissionDeck(
                        "/Lotus/Types/Game/MissionDecks/RailjackMissionRewards/CorpusRailjackResourceRewards",
                        buildVersion
                    );
                    droptimes = 2;
                }
                if (["CrewBattleNode560", "CrewBattleNode561"].includes(RewardInfo.node)) {
                    table = getMissionDeck(
                        "/Lotus/Types/Game/MissionDecks/JadeShadowsConstellationsRewards/JS2ScoriasAngelRewardsExtra",
                        buildVersion
                    );
                    droptimes = 1;
                    {
                        // Completion of the mission awards 12-16 Crimson Talent (Scoria's Angel) or Emerald Talent (The Kuva Wytch) (18-22 on The Steel Path) https://wiki.warframe.com/w/Uranus_Proxima#Mission_Completion_Rewards
                        drops.push({
                            StoreItem:
                                RewardInfo.node == "CrewBattleNode561"
                                    ? "/Lotus/StoreItems/Types/JadeShadowsPart2Mission/Gameplay/Resources/GarudaFavor"
                                    : "/Lotus/StoreItems/Types/JadeShadowsPart2Mission/Gameplay/Resources/AshFavor",
                            ItemCount: rng.randomInt(12, 16) + (isSteelPath ? 6 : 0)
                        });
                    }
                }
                //Players receive two items on the list.
                for (let dropitem = 0; dropitem < droptimes; ++dropitem) {
                    const drop = getRandomRewardByChance(table![0], rng);
                    drops.push({ StoreItem: drop!.type, ItemCount: drop!.itemCount });
                    //table![0] = table![0].filter((item: IReward) => item.type !== drop!.type);
                }
            }
        }

        if (RewardInfo.voidStormTier) {
            const systemIndexToVoidStormRewardTable: Record<number, string> = {
                1: "/Lotus/Types/Game/MissionDecks/RailjackMissionRewards/VoidStormVenusRewards",
                2: "/Lotus/Types/Game/MissionDecks/RailjackMissionRewards/VoidStormEarthRewards",
                5: "/Lotus/Types/Game/MissionDecks/RailjackMissionRewards/VoidStormSaturnRewards",
                7: "/Lotus/Types/Game/MissionDecks/RailjackMissionRewards/VoidStormNeptuneRewards",
                8: "/Lotus/Types/Game/MissionDecks/RailjackMissionRewards/VoidStormPlutoRewards",
                20: "/Lotus/Types/Game/MissionDecks/RailjackMissionRewards/VoidStormVeilRewards"
            };
            if (region.systemIndex in systemIndexToVoidStormRewardTable) {
                const reward = getRandomRewardByChance(
                    ExportRewards[systemIndexToVoidStormRewardTable[region.systemIndex]][0]
                )!;
                drops.push({
                    StoreItem: reward.type,
                    ItemCount: reward.itemCount
                });
                if (buildVersion >= gameToBuildVersionInt["39.0.0"]) {
                    if (region.systemIndex == 20) {
                        drops.push({
                            StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/GranumBucks",
                            ItemCount: 2
                        });
                    } else {
                        drops.push({
                            StoreItem: "/Lotus/StoreItems/Types/Items/MiscItems/GranumBucks",
                            ItemCount: 1
                        });
                    }
                }
            }
        }

        if (region.cacheRewardManifest && RewardInfo.EnemyCachesFound && !RewardInfo.goalId) {
            const deck = ExportRewards[region.cacheRewardManifest];
            for (let rotation = 0; rotation != RewardInfo.EnemyCachesFound; ++rotation) {
                const drop = getRandomRewardByChance(deck[rotation]);
                if (drop) {
                    drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount, FromEnemyCache: true });
                }
            }
        }

        if (RewardInfo.nightmareMode && !RewardInfo.alertId) {
            // Pre-U19 nightmare mode used a single combined pool without A/B/C rotations
            // In U19, Chilling Reload, Drifting Contact, and Streamlined Form were added
            // and the rewards were split into A/B/C pools
            if (buildVersion < buildVersionToInt("2016.10.27.13.03")) {
                // In U19, they still had A/B/C probabilities, taken from wiki; all in one pool
                const preU19Pool: IReward[] = [
                    // 8.431%
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Pistol/DualStat/IceStormMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Ice Storm
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Pistol/DualStat/StunningSpeedMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Stunning Speed
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Pistol/DualStat/GrinderMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Lethal Torrent
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/WildfireMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Wildfire
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/ShredMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Shred
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Shotgun/DualStat/AcceleratedBlastMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Accelerated Blast
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/VigorMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Vigor
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Melee/DualStat/FocusEnergyMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Focus Energy
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Shotgun/DualStat/ReloadSpeedPunchThroughMod",
                        itemCount: 1,
                        probability: 0.08431
                    }, // Seeking Fury
                    // 5.527%
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/ConstitutionMod",
                        itemCount: 1,
                        probability: 0.05527
                    }, // Constitution
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/FortitudeMod",
                        itemCount: 1,
                        probability: 0.05527
                    }, // Fortitude
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Melee/DualStat/RendingStrikeMod",
                        itemCount: 1,
                        probability: 0.05527
                    }, // Rending Strike
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Sentinel/SentinelLootRadarEnemyRadarMod",
                        itemCount: 1,
                        probability: 0.05527
                    }, // Animal Instinct
                    // 0.671%
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/HammerShotMod",
                        itemCount: 1,
                        probability: 0.00671
                    }, // Hammer Shot
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Shotgun/DualStat/BlazeMod",
                        itemCount: 1,
                        probability: 0.00671
                    }, // Blaze
                    {
                        type: "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/RunSpeedArmorMod",
                        itemCount: 1,
                        probability: 0.00671
                    } // Armored Agility
                ];
                const drop = getRandomRewardByChance(preU19Pool);
                if (drop) {
                    drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount });
                }
            } else {
                // U19+: A/B/C pool structure with rotations
                const deck = ExportRewards["/Lotus/Types/Game/MissionDecks/NightmareModeRewards"];
                let rotation = 0;

                if (region.missionType == "MT_RESCUE" && RewardInfo.rewardTier) {
                    rotation = RewardInfo.rewardTier;
                } else if ([6, 7, 8, 10, 11].includes(region.systemIndex)) {
                    rotation = 2;
                } else if ([4, 9, 12, 14, 15, 16, 17, 18].includes(region.systemIndex)) {
                    rotation = 1;
                }

                const drop = getRandomRewardByChance(deck[rotation]);
                if (drop) {
                    drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount });
                }
            }
        }

        if (RewardInfo.PurgatoryRewardQualifications) {
            for (const encodedQualification of RewardInfo.PurgatoryRewardQualifications) {
                const qualification = parseInt(encodedQualification) - 1;
                if (qualification < 0 || qualification > 8) {
                    logger.error(`unexpected purgatory reward qualification: ${qualification}`);
                } else {
                    const purgatoryType = Math.trunc(qualification / 3);
                    const purgatoryRank = qualification % 3;
                    const deck =
                        ExportRewards[
                            [
                                "/Lotus/Types/Game/MissionDecks/PurgatoryMissionRewards/PurgatoryBlueTokenRewards",
                                "/Lotus/Types/Game/MissionDecks/PurgatoryMissionRewards/PurgatoryGoldTokenRewards",
                                "/Lotus/Types/Game/MissionDecks/PurgatoryMissionRewards/PurgatoryBlackTokenRewards"
                            ][purgatoryType]
                        ];
                    // "Players are awarded for each Rank they qualify for, so qualifying for Rank 3 will additionally roll rewards from Ranks 1 and 2."
                    for (let i = 0; i <= purgatoryRank; ++i) {
                        const drop = getRandomRewardByChance(deck[i]);
                        if (drop) {
                            drops.push({
                                StoreItem: drop.type,
                                ItemCount: drop.itemCount,
                                FromEnemyCache: true // to show "identified"
                            });
                        }
                    }
                }
            }
        }

        if (RewardInfo.periodicMissionTag?.startsWith("KuvaMission")) {
            const drop = getRandomRewardByChance(
                ExportRewards[
                    RewardInfo.periodicMissionTag == "KuvaMission6" || RewardInfo.periodicMissionTag == "KuvaMission12"
                        ? "/Lotus/Types/Game/MissionDecks/KuvaMissionRewards/KuvaSiphonFloodRewards"
                        : "/Lotus/Types/Game/MissionDecks/KuvaMissionRewards/KuvaSiphonRewards"
                ][0]
            )!;
            drops.push({ StoreItem: drop.type, ItemCount: drop.itemCount });
        }
    }

    if (RewardInfo.EnemyCachesFound) {
        if (RewardInfo.goalId) {
            const goal = getWorldState(buildVersion).Goals.find(x => fromOid(x._id) == RewardInfo.goalId);
            if (goal) {
                let currentMissionKey: string | undefined;
                if (RewardInfo.node == goal.Node) {
                    currentMissionKey = goal.MissionKeyName;
                } else if (goal.ConcurrentNodes && goal.ConcurrentMissionKeyNames) {
                    for (let i = 0; i < goal.ConcurrentNodes.length; i++) {
                        if (RewardInfo.node == goal.ConcurrentNodes[i]) {
                            currentMissionKey = goal.ConcurrentMissionKeyNames[i];
                            break;
                        }
                    }
                }
                if (currentMissionKey) {
                    const keyMeta = getKey(currentMissionKey);
                    if (!keyMeta) {
                        logger.error(`unknown levelKey ${currentMissionKey} while proccesing EnemyCachesFound`);
                    } else if (keyMeta.cacheRewardManifest) {
                        const deck = getMissionDeck(keyMeta.cacheRewardManifest, buildVersion);
                        if (!deck) {
                            logger.error(
                                `unknown droptable ${keyMeta.cacheRewardManifest} while proccesing EnemyCachesFound`
                            );
                        } else {
                            for (let rotation = 0; rotation != RewardInfo.EnemyCachesFound; ++rotation) {
                                const drop = getRandomRewardByChance(deck[rotation]);
                                if (drop) {
                                    drops.push({
                                        StoreItem: drop.type,
                                        ItemCount: drop.itemCount,
                                        FromEnemyCache: true
                                    });
                                }
                            }
                        }
                    }
                }
            }
        } else if (RewardInfo.alertId) {
            let alert = await getAlertByOid(RewardInfo.alertId, buildVersion);
            if (!alert) {
                const worldState = getWorldState(buildVersion);
                alert = worldState.Alerts.find(x => fromOid(x._id) == RewardInfo.alertId);
            }
            if (alert && alert.MissionInfo.enemyCacheOverride) {
                const deck = ExportRewards[alert.MissionInfo.enemyCacheOverride];
                for (let rotation = 0; rotation != RewardInfo.EnemyCachesFound; ++rotation) {
                    const drop = getRandomRewardByChance(deck[rotation]);
                    if (drop) {
                        drops.push({
                            StoreItem: drop.type,
                            ItemCount: drop.itemCount,
                            FromEnemyCache: true
                        });
                    }
                }
            }
        } else if (levelKeyName) {
            const keyMeta = getKey(levelKeyName);
            if (!keyMeta) {
                logger.error(`unknown levelKey ${levelKeyName} while proccesing EnemyCachesFound`);
            } else if (keyMeta.cacheRewardManifest) {
                const deck = getMissionDeck(keyMeta.cacheRewardManifest, buildVersion);
                if (!deck) {
                    logger.error(`unknown droptable ${keyMeta.cacheRewardManifest} while proccesing EnemyCachesFound`);
                } else {
                    for (let rotation = 0; rotation != RewardInfo.EnemyCachesFound; ++rotation) {
                        const drop = getRandomRewardByChance(deck[rotation]);
                        if (drop) {
                            drops.push({
                                StoreItem: drop.type,
                                ItemCount: drop.itemCount,
                                FromEnemyCache: true
                            });
                        }
                    }
                }
            }
        }
    }

    if (RewardInfo.ActiveKuvaKey) {
        for (const tag of RewardInfo.CustomEOMTags ?? []) {
            const [chest, num] = tag.split("_");
            if (chest != "GoldChest" && chest != "SilverChest") {
                continue;
            }
            const deck = getMissionDeck(
                chest == "GoldChest"
                    ? "/Lotus/Types/Game/MissionDecks/KuvaPathRewards/KuvaPathGoldRewards"
                    : "/Lotus/Types/Game/MissionDecks/KuvaPathRewards/KuvaPathSilverRewards",
                buildVersion
            )!;
            const rng = new SRng(BigInt(RewardInfo.ActiveKuvaKey.Seed));
            if (chest == "SilverChest") {
                rng.churnSeed(Number(num) * 6);
            }
            for (const tier of deck) {
                const reward = getRandomRewardByChance(tier, rng)!;
                drops.push({ StoreItem: reward.type, ItemCount: reward.itemCount });
            }
        }
    }

    {
        for (let i = drops.length - 1; i >= 0; i--) {
            const drop = drops[i];
            if (!isStoreItem(drop.StoreItem)) {
                continue;
            }
            const itemType = fromStoreItem(drop.StoreItem);
            if (itemType in ExportRelics) {
                const oRelic = ExportRelics[itemType];
                const needsReplacement =
                    inventory.missionsCanGiveAllRelics ||
                    !oRelic.introducedAt ||
                    (wikiDateToBuildVersionInt(oRelic.introducedAt) > buildVersion &&
                        (!oRelic.vaultedAt || wikiDateToBuildVersionInt(oRelic.vaultedAt) > buildVersion));
                if (needsReplacement) {
                    const replacement = getRandomElement(
                        Object.entries(ExportRelics).filter(([ItemType, relic]) => {
                            if (relic.era !== oRelic.era || relic.quality !== oRelic.quality || !relic.introducedAt) {
                                return false;
                            }
                            const baroRelics = baro.rest
                                .filter(o => o.ItemType.startsWith("/Lotus/StoreItems/Types/Game/Projections/"))
                                .map(o => fromStoreItem(o.ItemType));
                            if (
                                !inventory.missionsCanGiveAllRelics &&
                                relic.vaultedAt &&
                                wikiDateToBuildVersionInt(relic.vaultedAt) <= buildVersion &&
                                !baroRelics.includes(ItemType) &&
                                !["Railjack", "Baro"].some(x => ItemType.includes(x))
                            ) {
                                return false;
                            }
                            return wikiDateToBuildVersionInt(relic.introducedAt) <= buildVersion;
                        })
                    );
                    if (!replacement) {
                        logger.debug(`removing ${oRelic.era} ${oRelic.category}: no replacement found`);
                        drops.splice(i, 1);
                        continue;
                    }
                    logger.debug(`replacing ${oRelic.era} ${oRelic.category} with ${replacement[1].category}`);
                    drop.StoreItem = toStoreItem(replacement[0]);
                }
            }
        }
    }

    return drops;
}

export const handleConservation = async (
    inventory: TInventoryDatabaseDocument,
    buildVersion: number,
    missionReport: IMissionInventoryUpdateRequest,
    AffiliationMods: IAffiliationMods[]
): Promise<void> => {
    if (missionReport.CapturedAnimals) {
        for (const capturedAnimal of missionReport.CapturedAnimals) {
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            const meta = ExportAnimals[capturedAnimal.AnimalType]?.conservation;
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            if (meta) {
                if (capturedAnimal.NumTags) {
                    addMiscItems(inventory, [
                        {
                            ItemType: meta.itemReward,
                            ItemCount: capturedAnimal.NumTags * capturedAnimal.Count
                        }
                    ]);
                }
                if (capturedAnimal.NumExtraRewards) {
                    if (meta.woundedAnimalReward) {
                        addMiscItems(inventory, [
                            {
                                ItemType: meta.woundedAnimalReward,
                                ItemCount: capturedAnimal.NumExtraRewards * capturedAnimal.Count
                            }
                        ]);
                    } else {
                        logger.warn(
                            `client attempted to claim unknown extra rewards for conservation of ${capturedAnimal.AnimalType}`
                        );
                    }
                }
                if (meta.standingReward) {
                    await addStanding(
                        inventory,
                        buildVersion,
                        missionReport.Missions!.Tag == "SolNode129" ? "SolarisSyndicate" : "CetusSyndicate",
                        [2, 1.5, 1][capturedAnimal.CaptureRating] * meta.standingReward * capturedAnimal.Count,
                        AffiliationMods
                    );
                }
            } else {
                logger.warn(`ignoring conservation of unknown AnimalType: ${capturedAnimal.AnimalType}`);
            }
        }
    }
};

const getSyndicateJob = (
    rewardInfo: IRewardInfo,
    buildVersion: number
): { currentJob: ISyndicateJob; syndicateTag: string } | undefined => {
    if (!rewardInfo.jobId) return;

    const parts = rewardInfo.jobId.split("_");
    const jobType = parts[0];
    const syndicateMissionId = parts.find(p => p.length === 24);
    let syndicateTag = parts.find(p => p.endsWith("Syndicate"));

    const isGoalJob = [
        "/Lotus/Types/Gameplay/Eidolon/Jobs/Events/InfestedPlainsBounty",
        "/Lotus/Types/Gameplay/Eidolon/Jobs/Events/GhoulAlertBounty"
    ].some(prefix => jobType.startsWith(prefix));

    let syndicateEntry: ISyndicateMissionInfo | IGoal | undefined;
    if (isGoalJob) {
        syndicateEntry = getWorldState(buildVersion).Goals.find(g => fromOid(g._id) === syndicateMissionId);
        if (syndicateEntry) syndicateTag = syndicateEntry.JobAffiliationTag!;
    } else if (syndicateMissionId) {
        const syndicateMissions: ISyndicateMissionInfo[] = [];
        pushClassicBounties(syndicateMissions, idToBountyCycle(syndicateMissionId), buildVersion);
        syndicateEntry = syndicateMissions.find(m => fromOid(m._id) == syndicateMissionId);
        if (syndicateEntry) syndicateTag = syndicateEntry.Tag;
    }

    if (jobType.endsWith("Hunts/AllTeralystsHunt") && rewardInfo.JobStage == 2) {
        return {
            currentJob: {
                jobType,
                rewards: "",
                minEnemyLevel: 20,
                maxEnemyLevel: 40,
                xpAmounts: [5000]
            },
            syndicateTag: "CetusSyndicate"
        };
    } else if (jobType.endsWith("Hunts/TeralystHunt")) {
        return {
            currentJob: {
                jobType,
                rewards: "",
                minEnemyLevel: 20,
                maxEnemyLevel: 40,
                xpAmounts: [1000]
            },
            syndicateTag: "CetusSyndicate"
        };
    } else if (jobType.endsWith("Jobs/NewbieJob")) {
        return {
            currentJob: {
                jobType,
                rewards: "/Lotus/Types/Game/MissionDecks/EidolonJobMissionRewards/TierATableARewards",
                minEnemyLevel: 3,
                maxEnemyLevel: 5,
                xpAmounts: [200]
            },
            syndicateTag: "CetusSyndicate"
        };
    }

    if (!syndicateTag) return;

    if (syndicateTag == "SolarisSyndicate") {
        if (jobType.startsWith("/Lotus/Types/Gameplay/NokkoColony/Jobs/NokkoJob")) {
            return {
                currentJob: {
                    jobType,
                    rewards: jobType
                        .replace("SteelPath", "Steel")
                        .replace(
                            "/Lotus/Types/Gameplay/NokkoColony/Jobs/NokkoJob",
                            "/Lotus/Types/Game/MissionDecks/NokkoColonyRewards/NokkoColonyRewards"
                        ),
                    masteryReq: 0,
                    minEnemyLevel: 30,
                    maxEnemyLevel: 40,
                    xpAmounts: [0, 0, 0, 0, 0]
                },
                syndicateTag
            };
        } else if (jobType == "/Lotus/Types/Gameplay/Venus/Jobs/Heists/ExploiterHunt") {
            return {
                currentJob: {
                    jobType,
                    rewards: "",
                    masteryReq: 0,
                    minEnemyLevel: 40,
                    maxEnemyLevel: 60,
                    xpAmounts: [1000]
                },
                syndicateTag
            };
        }

        const tierMap: Record<string, string> = { One: "A", Two: "B", Three: "C", Four: "D" };
        for (const [key, tier] of Object.entries(tierMap)) {
            if (key == "One" && rewardInfo.JobStage != 2) continue;
            if (!jobType.endsWith(`Heists/HeistProfitTakerBounty${key}`)) continue;

            return {
                currentJob: {
                    jobType,
                    rewards: `/Lotus/Types/Game/MissionDecks/HeistJobMissionRewards/HeistTier${tier}TableARewards`,
                    masteryReq: 0,
                    minEnemyLevel: 40,
                    maxEnemyLevel: 60,
                    xpAmounts: [1000]
                },
                syndicateTag
            };
        }
    }

    if (!syndicateEntry?.Jobs) return;

    let currentJob: ISyndicateJob | undefined =
        rewardInfo.JobTier !== undefined && !isGoalJob
            ? syndicateEntry.Jobs[rewardInfo.JobTier]
            : syndicateEntry.Jobs.find(j => j.jobType == jobType);

    if (syndicateTag == "EntratiSyndicate") {
        if (jobType.includes("DeimosEndless")) {
            const endlessJob = syndicateEntry.Jobs.find(j => j.endless);
            if (endlessJob) {
                currentJob = endlessJob;
                const excess = Math.floor(rewardInfo.JobStage! / (currentJob.xpAmounts.length - 1));
                const rotationIndex = [0, 0, 1, 2][excess % 4];
                const dropTable = [
                    "/Lotus/Types/Game/MissionDecks/DeimosMissionRewards/TierBTableARewards",
                    "/Lotus/Types/Game/MissionDecks/DeimosMissionRewards/TierBTableBRewards",
                    "/Lotus/Types/Game/MissionDecks/DeimosMissionRewards/TierBTableCRewards"
                ];
                currentJob.rewards = dropTable[rotationIndex];
            }
        } else if (jobType.endsWith("VaultBounty")) {
            const chamberTag = [...parts].reverse().find(p => p.startsWith("Chamber"));
            const vault = syndicateEntry.Jobs.find(j => j.locationTag == chamberTag);
            if (vault) {
                currentJob = vault;
                currentJob.jobType = jobType;
                currentJob.rewards = currentJob.rewards.replace("/Lotus/Types/Game/MissionDecks/", "/Supplementals/");
                currentJob.xpAmounts = [currentJob.xpAmounts.reduce((sum, a) => sum + a, 0)];
            }
        }
    }

    if (!currentJob) return;

    return { currentJob, syndicateTag };
};

const corruptedMods = [
    "/Lotus/StoreItems/Upgrades/Mods/Melee/DualStat/CorruptedHeavyDamageChargeSpeedMod", // Corrupt Charge
    "/Lotus/StoreItems/Upgrades/Mods/Pistol/DualStat/CorruptedCritDamagePistol", // Hollow Point
    "/Lotus/StoreItems/Upgrades/Mods/Melee/DualStat/CorruptedDamageSpeedMod", // Spoiled Strike
    "/Lotus/StoreItems/Upgrades/Mods/Pistol/DualStat/CorruptedDamageRecoilPistol", // Magnum Force
    "/Lotus/StoreItems/Upgrades/Mods/Pistol/DualStat/CorruptedMaxClipReloadSpeedPistol", // Tainted Clip
    "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/CorruptedCritRateFireRateRifle", // Critical Delay
    "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/CorruptedDamageRecoilRifle", // Heavy Caliber
    "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/CorruptedMaxClipReloadSpeedRifle", // Tainted Mag
    "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/CorruptedRecoilFireRateRifle", // Vile Precision
    "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/CorruptedDurationRangeWarframe", // Narrow Minded
    "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/CorruptedEfficiencyDurationWarframe", // Fleeting Expertise
    "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/CorruptedPowerEfficiencyWarframe", // Blind Rage
    "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/CorruptedRangePowerWarframe", // Overextended
    "/Lotus/StoreItems/Upgrades/Mods/Shotgun/DualStat/CorruptedAccuracyFireRateShotgun", // Tainted Shell
    "/Lotus/StoreItems/Upgrades/Mods/Shotgun/DualStat/CorruptedDamageAccuracyShotgun", // Vicious Spread
    "/Lotus/StoreItems/Upgrades/Mods/Shotgun/DualStat/CorruptedMaxClipReloadSpeedShotgun", // Burdened Magazine
    "/Lotus/StoreItems/Upgrades/Mods/Pistol/DualStat/CorruptedFireRateDamagePistol", // Anemic Agility
    "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/CorruptedFireRateDamageRifle", // Vile Acceleration
    "/Lotus/StoreItems/Upgrades/Mods/Shotgun/DualStat/CorruptedFireRateDamageShotgun", // Frail Momentum
    "/Lotus/StoreItems/Upgrades/Mods/Shotgun/DualStat/CorruptedCritChanceFireRateShotgun", // Critical Deceleration
    "/Lotus/StoreItems/Upgrades/Mods/Pistol/DualStat/CorruptedCritChanceFireRatePistol", // Creeping Bullseye
    "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/CorruptedPowerStrengthPowerDurationWarframe", // Transient Fortitude
    "/Lotus/StoreItems/Upgrades/Mods/Rifle/DualStat/CorruptedReloadSpeedMaxClipRifle", // Depleted Reload
    "/Lotus/StoreItems/Upgrades/Mods/Warframe/DualStat/FixedShieldAndShieldGatingDuration" // Catalyzing Shields
];

const chemistryBuddies: readonly string[] = [
    "/Lotus/Types/Gameplay/1999Wf/Dialogue/JabirDialogue_rom.dialogue",
    "/Lotus/Types/Gameplay/1999Wf/Dialogue/AoiDialogue_rom.dialogue",
    "/Lotus/Types/Gameplay/1999Wf/Dialogue/ArthurDialogue_rom.dialogue",
    "/Lotus/Types/Gameplay/1999Wf/Dialogue/EleanorDialogue_rom.dialogue",
    "/Lotus/Types/Gameplay/1999Wf/Dialogue/LettieDialogue_rom.dialogue",
    "/Lotus/Types/Gameplay/1999Wf/Dialogue/QuincyDialogue_rom.dialogue"
];

/*const node_excluded_buddies: Record<string, string> = {
    SolNode856: "/Lotus/Types/Gameplay/1999Wf/Dialogue/ArthurDialogue_rom.dialogue",
    SolNode852: "/Lotus/Types/Gameplay/1999Wf/Dialogue/LettieDialogue_rom.dialogue",
    SolNode851: "/Lotus/Types/Gameplay/1999Wf/Dialogue/JabirDialogue_rom.dialogue",
    SolNode850: "/Lotus/Types/Gameplay/1999Wf/Dialogue/EleanorDialogue_rom.dialogue",
    SolNode853: "/Lotus/Types/Gameplay/1999Wf/Dialogue/AoiDialogue_rom.dialogue",
    SolNode854: "/Lotus/Types/Gameplay/1999Wf/Dialogue/QuincyDialogue_rom.dialogue"
};

const getHexBounties = (seed: number): { nodes: string[]; buddies: string[] } => {
    // We're gonna shuffle these arrays, so they're not truly 'const'.
    const nodes: string[] = [
        "SolNode850",
        "SolNode851",
        "SolNode852",
        "SolNode853",
        "SolNode854",
        "SolNode856",
        "SolNode858"
    ];
    const excludable_nodes: string[] = ["SolNode851", "SolNode852", "SolNode853", "SolNode854"];
    const buddies: string[] = [
        "/Lotus/Types/Gameplay/1999Wf/Dialogue/JabirDialogue_rom.dialogue",
        "/Lotus/Types/Gameplay/1999Wf/Dialogue/AoiDialogue_rom.dialogue",
        "/Lotus/Types/Gameplay/1999Wf/Dialogue/ArthurDialogue_rom.dialogue",
        "/Lotus/Types/Gameplay/1999Wf/Dialogue/EleanorDialogue_rom.dialogue",
        "/Lotus/Types/Gameplay/1999Wf/Dialogue/LettieDialogue_rom.dialogue",
        "/Lotus/Types/Gameplay/1999Wf/Dialogue/QuincyDialogue_rom.dialogue"
    ];

    const rng = new SRng(seed);
    rng.shuffleArray(nodes);
    rng.shuffleArray(excludable_nodes);
    while (nodes.length > buddies.length) {
        nodes.splice(
            nodes.findIndex(x => x == excludable_nodes[0]),
            1
        );
        excludable_nodes.splice(0, 1);
    }
    rng.shuffleArray(buddies);
    for (let i = 0; i != 6; ++i) {
        if (buddies[i] == node_excluded_buddies[nodes[i]]) {
            const swapIdx = (i + 1) % buddies.length;
            const tmp = buddies[swapIdx];
            buddies[swapIdx] = buddies[i];
            buddies[i] = tmp;
        }
    }
    return { nodes, buddies };
};*/

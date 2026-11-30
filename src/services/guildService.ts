import type { Request } from "express";
import type { TAccountDocument } from "./loginService.ts";
import { addLevelKeys, addRecipes, combineInventoryChanges, getInventory } from "./inventoryService.ts";
import type { TAllianceDatabaseDocument, TGuildDatabaseDocument } from "../models/guildModel.ts";
import { Alliance, AllianceMember, Guild, GuildAd, GuildMember } from "../models/guildModel.ts";
import type { TInventoryDatabaseDocument } from "../models/inventoryModels/inventoryModel.ts";
import type {
    IAllianceClient,
    IAllianceMemberClient,
    IDojoClient,
    IDojoComponentClient,
    IDojoComponentDatabase,
    IDojoComponentSettings,
    IDojoContributable,
    IDojoDecoClient,
    IDojoDecoDatabase,
    IGuildClient,
    IGuildMemberClient,
    IGuildMemberDatabase,
    IGuildVaultClient,
    ITechProjectDatabase,
    IVaultDatabase,
    IVaultPendingRecipeClient,
    TDojoRequestStatus,
    TGuildPermission
} from "../types/guildTypes.ts";
import { eGuildPermission } from "../types/guildTypes.ts";
import { toMongoDate, toMongoDate2, toOid2 } from "../helpers/inventoryHelpers.ts";
import type { Types } from "mongoose";
import type { IDojoResearch } from "warframe-public-export-plus";
import { ExportRegions, ExportResources } from "warframe-public-export-plus";
import { logger } from "../utils/logger.ts";
import { config } from "./configService.ts";
import { getRandomInt, SRng } from "./rngService.ts";
import { Inbox } from "../models/inboxModel.ts";
import type {
    IFusionTreasure,
    IWeekGuildVaultBonusReward,
    IWeeklyGuildVaultBonus
} from "../types/inventoryTypes/inventoryTypes.ts";
import type { IInventoryChanges } from "../types/purchaseTypes.ts";
import { parallelForeach } from "../utils/async-utils.ts";
import { createMessage } from "./inboxService.ts";
import { addAccountDataToFriendInfo, addInventoryDataToFriendInfo } from "./friendService.ts";
import type { ITypeCount } from "../types/commonTypes.ts";
import type { IMissionInventoryUpdateRequest } from "../types/requestTypes.ts";
import { KAHL_EPOCH, unixTimesInMs } from "../constants/timeConstants.ts";
import gameToBuildVersionInt from "../constants/gameToBuildVersionInt.ts";
import type { TDojoDecoData } from "./itemDataService.ts";
import {
    getDojoDeco,
    getDojoResearch,
    getLatestDojoResearch,
    getDojoRoom,
    getItemCategoryByUniqueName
} from "./itemDataService.ts";
import { BV_LATEST } from "../constants/gameVersions.ts";

export const getGuildForRequest = async (
    req: Request,
    accountId: string | Types.ObjectId
): Promise<TGuildDatabaseDocument> => {
    const inventory = await getInventory(accountId, "GuildId");
    return await getGuildForRequestEx(req, inventory);
};

export const getGuildIdForRequestEx = (
    req: Request,
    inventory: Pick<TInventoryDatabaseDocument, "GuildId">
): Types.ObjectId => {
    // guildTech requests from U8 don't have the guildId query param
    if ("guildId" in req.query) {
        const guildId = req.query.guildId as string;
        if (!inventory.GuildId || inventory.GuildId.toString() != guildId) {
            throw new Error("Account is not in the guild that it has sent a request for");
        }
    }
    if (!inventory.GuildId) {
        throw new Error("Account is not in a guild");
    }
    return inventory.GuildId;
};

export const getGuildForRequestEx = async (
    req: Request,
    inventory: Pick<TInventoryDatabaseDocument, "GuildId">
): Promise<TGuildDatabaseDocument> => {
    const guild = await Guild.findById(getGuildIdForRequestEx(req, inventory));
    if (!guild) {
        throw new Error("Account is in a guild that doesn't exist (anymore)");
    }
    return guild;
};

export const getGuildRankBase = (buildVersion: number): number => {
    // Use 1-based indexing for clan ranks for versions before U24. In my testing, 2018.06.14.23.21 and below used 1-based indexing and 2019.04.04.21.31 and above used 0-based indexing. I didn't narrow it down further, but I think U24 is a good spot for them to have changed it.
    return buildVersion < gameToBuildVersionInt["24.0.0"] ? 1 : 0;
};

const rankTagToName: Record<string, string> = {
    "/Lotus/Language/Game/Rank_Creator": "Founding Warlord",
    "/Lotus/Language/Game/Rank_General": "General",
    "/Lotus/Language/Game/Rank_Initiate": "Initiate",
    "/Lotus/Language/Game/Rank_Leader": "Leader",
    "/Lotus/Language/Game/Rank_Officer": "Officer",
    "/Lotus/Language/Game/Rank_Sage": "Sage",
    "/Lotus/Language/Game/Rank_Soldier": "Soldier",
    "/Lotus/Language/Game/Rank_Utility": "Utility",
    "/Lotus/Language/Game/Rank_Warlord": "Warlord"
};

export const getGuildClient = async (
    guild: TGuildDatabaseDocument,
    account: TAccountDocument,
    buildVersion: number
): Promise<IGuildClient> => {
    const guildMembers = await GuildMember.find({ guildId: guild._id });

    const rankBase = getGuildRankBase(buildVersion);
    const members: IGuildMemberClient[] = [];
    let missingEntry = true;
    const dataFillInPromises: Promise<void>[] = [];
    for (const guildMember of guildMembers) {
        const member: IGuildMemberClient = {
            _id: toOid2(guildMember.accountId, buildVersion),
            Rank: guildMember.rank + rankBase,
            Status: guildMember.status,
            Note: guildMember.RequestMsg,
            RequestExpiry: guildMember.RequestExpiry ? toMongoDate(guildMember.RequestExpiry) : undefined
        };
        if (guildMember.accountId.equals(account._id)) {
            missingEntry = false;
        } else {
            dataFillInPromises.push(addAccountDataToFriendInfo(member, buildVersion, true));
            dataFillInPromises.push(addInventoryDataToFriendInfo(member));
        }
        members.push(member);
    }
    if (missingEntry) {
        // Handle clans created prior to creation of the GuildMember model.
        await GuildMember.insertOne({
            accountId: account._id,
            guildId: guild._id,
            status: 0,
            rank: 0
        });
        members.push({
            _id: toOid2(account._id, buildVersion),
            Status: 0,
            Rank: 0
        });
    }

    await Promise.all(dataFillInPromises);

    let ranks = guild.Ranks;
    if (buildVersion < gameToBuildVersionInt["24.0.0"]) {
        ranks = ranks.map(x => ({
            Name: rankTagToName[x.Name] ?? x.Name,
            Permissions: x.Permissions
        }));
    }

    return {
        _id: toOid2(guild._id, buildVersion),
        Name: guild.Name,
        MOTD: guild.MOTD,
        LongMOTD: guild.LongMOTD,
        Members: members,
        Ranks: ranks,
        Tier: guild.Tier,
        GuildTierIncMoratorium: guild.GuildTierIncMoratorium
            ? toMongoDate2(guild.GuildTierIncMoratorium, buildVersion)
            : undefined,
        Emblem: guild.Emblem,
        Vault: await getGuildVault(guild, buildVersion),
        ActiveDojoColorResearch: guild.ActiveDojoColorResearch,
        Class: guild.Class,
        XP: guild.XP,
        IsContributor: !!guild.CeremonyContributors?.find(x => x.equals(account._id)),
        NumContributors: guild.CeremonyContributors?.length ?? 0,
        CeremonyResetDate: guild.CeremonyResetDate ? toMongoDate2(guild.CeremonyResetDate, buildVersion) : undefined,
        AutoContributeFromVault: guild.AutoContributeFromVault,
        AllianceId: guild.AllianceId ? toOid2(guild.AllianceId, buildVersion) : undefined,
        GoalProgress: guild.GoalProgress
            ? guild.GoalProgress.map(gp => ({
                  Count: gp.Count,
                  Tag: gp.Tag,
                  _id: { $oid: gp.goalId.toString() }
              }))
            : undefined
    };
};

export const getGuildVault = async (
    guild: TGuildDatabaseDocument,
    buildVersion: number
): Promise<IGuildVaultClient> => {
    const { vault, needsSave } = getGuildVaultEx(guild, buildVersion);
    if (needsSave) await guild.save();
    return vault;
};

const getGuildVaultEx = (
    guild: TGuildDatabaseDocument,
    buildVersion: number,
    needsSave: boolean = false
): { vault: IGuildVaultClient; needsSave: boolean } => {
    const vault: IGuildVaultClient = {
        DojoRefundRegularCredits: guild.VaultRegularCredits,
        DojoRefundMiscItems: guild.VaultMiscItems,
        DojoRefundPremiumCredits: guild.VaultPremiumCredits,
        ShipDecorations: guild.VaultShipDecorations,
        FusionTreasures: guild.VaultFusionTreasures,
        DecoRecipes: guild.VaultDecoRecipes,
        Recipes: guild.VaultRecipes, // Solar Rail

        MaxBattlePayReserve: guild.MaxBattlePayReserve,
        MaxMissionBattlePay: guild.MaxMissionBattlePay,
        MinMissionBattlePay: guild.MinMissionBattlePay
    };

    {
        const pendingRecipes: Record<string, IVaultPendingRecipeClient[]> = {};
        const toRemove: Map<string, Set<string>> = new Map();
        guild.VaultPendingRecipes ??= [];
        guild.VaultPendingRecipes.forEach(recipe => {
            const category = getItemCategoryByUniqueName(recipe.Type);
            if (!category) return;

            if (recipe.CompletionTime && Date.now() >= recipe.CompletionTime.getTime()) {
                addVaultInventoryItems(guild, [{ ItemType: recipe.Type, ItemCount: 1 }]);
                const key = recipe.ParentRoom.toString();
                if (!toRemove.has(key)) toRemove.set(key, new Set());
                toRemove.get(key)!.add(recipe.Type);
                return;
            }

            pendingRecipes[category] ??= [];
            pendingRecipes[category].push({
                ParentGuildId: toOid2(recipe.ParentGuildId, buildVersion),
                ParentRoom: toOid2(recipe.ParentRoom, buildVersion),
                MiscItems: recipe.MiscItems,
                RegularCredits: recipe.RegularCredits,
                RushPlatinum: recipe.RushPlatinum,
                Type: recipe.Type,
                ...(recipe.CompletionTime && {
                    CompletionTime: toMongoDate(recipe.CompletionTime),
                    TimeRemaining: Math.trunc((recipe.CompletionTime.getTime() - Date.now()) / 1000)
                })
            });
        });

        toRemove.forEach((recipeSet, key) => {
            recipeSet.forEach(type => {
                logger.debug(`removing completed recipe ${type} in ${key}`);
                guild.VaultPendingRecipes ??= [];
                guild.VaultPendingRecipes.splice(
                    guild.VaultPendingRecipes.findIndex(x => x.Type == type && x.ParentRoom.equals(key)),
                    1
                );
            });
            needsSave = true;
        });

        if (Object.keys(pendingRecipes).length > 0) vault.PendingRecipes = pendingRecipes;
    }

    {
        const inventoryItems: Record<string, ITypeCount[]> = {};
        for (const item of guild.VaultInventoryItems ?? []) {
            const productCategory = getItemCategoryByUniqueName(item.ItemType);
            if (!productCategory) continue;
            inventoryItems[productCategory] ??= [];
            inventoryItems[productCategory].push(item);
        }
        if (Object.keys(inventoryItems).length > 0) vault.InventoryItems = inventoryItems;
    }

    return { vault, needsSave };
};

export const getAllianceVault = async (
    alliance: TAllianceDatabaseDocument,
    buildVersion: number
): Promise<IGuildVaultClient> => {
    const { vault, needsSave } = getAllianceVaultEx(alliance, buildVersion);
    if (needsSave) await alliance.save();
    return vault;
};

const getAllianceVaultEx = (
    alliance: TAllianceDatabaseDocument,
    buildVersion: number,
    needsSave: boolean = false
): { vault: IGuildVaultClient; needsSave: boolean } => {
    const vault: IGuildVaultClient = {
        DojoRefundRegularCredits: alliance.VaultRegularCredits,
        DojoRefundMiscItems: alliance.VaultMiscItems,
        DojoRefundPremiumCredits: alliance.VaultPremiumCredits,

        MaxBattlePayReserve: alliance.MaxBattlePayReserve,
        MaxMissionBattlePay: alliance.MaxMissionBattlePay,
        MinMissionBattlePay: alliance.MinMissionBattlePay
    };

    {
        const pendingRecipes: Record<string, IVaultPendingRecipeClient[]> = {};
        const toRemove: Map<string, Set<string>> = new Map();
        alliance.VaultPendingRecipes ??= [];
        alliance.VaultPendingRecipes.forEach(recipe => {
            const category = getItemCategoryByUniqueName(recipe.Type);
            if (!category) return;

            if (recipe.CompletionTime && Date.now() >= recipe.CompletionTime.getTime()) {
                addVaultInventoryItems(alliance, [{ ItemType: recipe.Type, ItemCount: 1 }]);
                const key = recipe.ParentRoom.toString();
                if (!toRemove.has(key)) toRemove.set(key, new Set());
                toRemove.get(key)!.add(recipe.Type);
                return;
            }

            pendingRecipes[category] ??= [];
            pendingRecipes[category].push({
                ParentGuildId: toOid2(recipe.ParentGuildId, buildVersion),
                ParentRoom: toOid2(recipe.ParentRoom, buildVersion),
                MiscItems: recipe.MiscItems,
                RegularCredits: recipe.RegularCredits,
                RushPlatinum: recipe.RushPlatinum,
                Type: recipe.Type,
                ...(recipe.CompletionTime && {
                    CompletionTime: toMongoDate(recipe.CompletionTime),
                    TimeRemaining: Math.trunc((recipe.CompletionTime.getTime() - Date.now()) / 1000)
                })
            });
        });

        toRemove.forEach((recipeSet, key) => {
            recipeSet.forEach(type => {
                logger.debug(`removing completed recipe ${type} in ${key}`);
                alliance.VaultPendingRecipes ??= [];
                alliance.VaultPendingRecipes.splice(
                    alliance.VaultPendingRecipes.findIndex(x => x.Type == type && x.ParentRoom.equals(key)),
                    1
                );
            });
            needsSave = true;
        });

        if (Object.keys(pendingRecipes).length > 0) vault.PendingRecipes = pendingRecipes;
    }

    {
        const inventoryItems: Record<string, ITypeCount[]> = {};
        for (const item of alliance.VaultInventoryItems ?? []) {
            const productCategory = getItemCategoryByUniqueName(item.ItemType);
            if (!productCategory) continue;
            inventoryItems[productCategory] ??= [];
            inventoryItems[productCategory].push(item);
        }
        if (Object.keys(inventoryItems).length > 0) vault.InventoryItems = inventoryItems;
    }

    return { vault, needsSave };
};

export const getDojoClient = async (
    guild: TGuildDatabaseDocument,
    status: TDojoRequestStatus,
    componentId: Types.ObjectId | string | undefined,
    buildVersion: number
): Promise<IDojoClient> => {
    const v = getGuildVaultEx(guild, buildVersion);
    let needSave = v.needsSave;
    const dojo: IDojoClient = {
        _id: toOid2(guild._id, buildVersion),
        Name: guild.Name,
        Tier: guild.Tier,
        GuildEmblem: guild.Emblem,
        TradeTax: guild.TradeTax,
        NumContributors: guild.CeremonyContributors?.length ?? 0,
        CeremonyResetDate: guild.CeremonyResetDate ? toMongoDate(guild.CeremonyResetDate) : undefined,
        FixedContributions: true,
        DojoRevision: 1,
        Vault: v.vault,
        RevisionTime: Math.round(Date.now() / 1000),
        Energy: guild.DojoEnergy,
        Capacity: guild.DojoCapacity,
        DojoRequestStatus: status,
        DojoComponents: []
    };
    const roomsToRemove: Types.ObjectId[] = [];
    const decosToRemoveNoRefund: { componentId: Types.ObjectId; decoId: Types.ObjectId }[] = [];
    for (const dojoComponent of guild.DojoComponents) {
        if (!componentId || dojoComponent._id.equals(componentId)) {
            const clientComponent: IDojoComponentClient = {
                id: toOid2(dojoComponent._id, buildVersion),
                SortId: toOid2(dojoComponent.SortId ?? dojoComponent._id, buildVersion), // always providing a SortId so decos don't need repositioning to reparent
                pf:
                    dojoComponent.pf == "/Lotus/Levels/ClanDojo/DojoHall.level" &&
                    buildVersion <= gameToBuildVersionInt["9.1.0"]
                        ? "/Lotus/Levels/ClanDojo/ClanHallA.level" // Pre-U9.5
                        : dojoComponent.pf,
                ppf: dojoComponent.ppf,
                Name: dojoComponent.Name,
                Message: dojoComponent.Message,
                DecoCapacity: dojoComponent.DecoCapacity ?? 600,
                Settings: dojoComponent.Settings
            };
            if (dojoComponent.pi) {
                clientComponent.pi = toOid2(dojoComponent.pi, buildVersion);
                clientComponent.op = dojoComponent.op!;
                clientComponent.pp = dojoComponent.pp!;
            }
            if (dojoComponent.CompletionTime) {
                clientComponent.CompletionTime = toMongoDate(dojoComponent.CompletionTime);
                clientComponent.TimeRemaining =
                    1 + Math.trunc((dojoComponent.CompletionTime.getTime() - Date.now()) / 1000);
                if (dojoComponent.CompletionLogPending && Date.now() >= dojoComponent.CompletionTime.getTime()) {
                    const entry = guild.RoomChanges?.find(x => x.componentId.equals(dojoComponent._id));
                    if (entry) {
                        dojoComponent.CompletionLogPending = undefined;
                        entry.entryType = 1;
                        needSave = true;
                    }

                    const newTier = getNewTierFromPrefab(dojoComponent.pf);
                    if (newTier) {
                        logger.debug(`clan finished building barracks, updating to tier ${newTier}`);
                        await setGuildTier(guild, newTier);
                        needSave = true;
                    }
                }
                if (dojoComponent.DestructionTime) {
                    if (Date.now() >= dojoComponent.DestructionTime.getTime()) {
                        roomsToRemove.push(dojoComponent._id);
                        continue;
                    }
                    clientComponent.DestructionTime = toMongoDate(dojoComponent.DestructionTime);
                    clientComponent.DestructionTimeRemaining =
                        1 + Math.trunc((dojoComponent.DestructionTime.getTime() - Date.now()) / 1000);
                }
            } else {
                clientComponent.RegularCredits = dojoComponent.RegularCredits;
                clientComponent.MiscItems = dojoComponent.MiscItems;
            }
            if (dojoComponent.Decos) {
                clientComponent.Decos = [];
                for (const deco of dojoComponent.Decos) {
                    const clientDeco: IDojoDecoClient = {
                        id: toOid2(deco._id, buildVersion),
                        Type: deco.Type,
                        Pos: deco.Pos,
                        Rot: deco.Rot,
                        Scale: deco.Scale,
                        Name: deco.Name,
                        Sockets: deco.Sockets,
                        PictureFrameInfo: deco.PictureFrameInfo
                    };
                    if (deco.CompletionTime) {
                        if (
                            deco.Type == "/Lotus/Objects/Tenno/Props/TnoPaintBotDojoDeco" &&
                            Date.now() >= deco.CompletionTime.getTime()
                        ) {
                            if (dojoComponent.PendingColors) {
                                dojoComponent.Colors = dojoComponent.PendingColors;
                                dojoComponent.PendingColors = undefined;
                            }
                            if (dojoComponent.PendingLights) {
                                dojoComponent.Lights = dojoComponent.PendingLights;
                                dojoComponent.PendingLights = undefined;
                            }
                            decosToRemoveNoRefund.push({ componentId: dojoComponent._id, decoId: deco._id });
                            continue;
                        }
                        clientDeco.CompletionTime = toMongoDate(deco.CompletionTime);
                        clientDeco.TimeRemaining = Math.trunc((deco.CompletionTime.getTime() - Date.now()) / 1000);
                    } else {
                        clientDeco.RegularCredits = deco.RegularCredits;
                        clientDeco.MiscItems = deco.MiscItems;
                    }
                    clientComponent.Decos.push(clientDeco);
                }
            }
            clientComponent.PendingColors = dojoComponent.PendingColors;
            clientComponent.Colors = dojoComponent.Colors;
            clientComponent.PendingLights = dojoComponent.PendingLights;
            clientComponent.Lights = dojoComponent.Lights;
            dojo.DojoComponents.push(clientComponent);
        }
    }
    if (roomsToRemove.length) {
        logger.debug(`removing now-destroyed rooms`, roomsToRemove);
        for (const id of roomsToRemove) {
            removeDojoRoom(guild, id);
        }
        needSave = true;
    }
    for (const deco of decosToRemoveNoRefund) {
        logger.debug(`removing polychrome`, deco);
        const component = guild.DojoComponents.id(deco.componentId)!;
        component.Decos!.splice(
            component.Decos!.findIndex(x => x._id.equals(deco.decoId)),
            1
        );
        needSave = true;
    }
    if (needSave) {
        await guild.save();
    }
    dojo.Tier = guild.Tier;
    return dojo;
};

export const getNewTierFromPrefab = (pf: string): number | null => {
    switch (pf) {
        case "/Lotus/Levels/ClanDojo/ClanDojoBarracksShadow.level":
            return 2;
        case "/Lotus/Levels/ClanDojo/ClanDojoBarracksStorm.level":
            return 3;
        case "/Lotus/Levels/ClanDojo/ClanDojoBarracksMountain.level":
            return 4;
        case "/Lotus/Levels/ClanDojo/ClanDojoBarracksMoon.level":
            return 5;
    }
    return null;
};

const guildTierScalingFactors = [0.01, 0.03, 0.1, 0.3, 1];
export const scaleRequiredCount = (tier: number | undefined, count: number, disableScaling?: boolean): number => {
    if (tier === undefined || disableScaling) {
        return count;
    }

    return Math.max(1, Math.trunc(count * guildTierScalingFactors[tier - 1]));
};

export const removeDojoRoom = (
    guild: TGuildDatabaseDocument,
    componentId: Types.ObjectId | string,
    buildVersion: number = BV_LATEST
): void => {
    const component = guild.DojoComponents.splice(
        guild.DojoComponents.findIndex(x => x._id.equals(componentId)),
        1
    )[0];
    const meta = getDojoRoom(component.pf, buildVersion);
    if (meta) {
        guild.DojoCapacity -= meta.capacity;
        guild.DojoEnergy -= meta.energy;
    }
    moveResourcesToVault(guild, component);
    component.Decos?.forEach(deco => refundDojoDeco(guild, component, deco, buildVersion));

    if (guild.RoomChanges) {
        const index = guild.RoomChanges.findIndex(x => x.componentId.equals(component._id));
        if (index != -1) {
            guild.RoomChanges.splice(index, 1);
        }
    }
};

export const removeDojoDeco = (
    guild: TGuildDatabaseDocument,
    componentId: Types.ObjectId | string,
    decoId: Types.ObjectId | string,
    buildVersion: number = BV_LATEST
): void => {
    const component = guild.DojoComponents.id(componentId)!;
    const deco = component.Decos!.splice(
        component.Decos!.findIndex(x => x._id.equals(decoId)),
        1
    )[0];
    refundDojoDeco(guild, component, deco, buildVersion);
};

export const removeVaultPendingRecipe = (
    vault: IVaultDatabase,
    componentId: Types.ObjectId | string,
    recipeType: string
): void => {
    vault.VaultPendingRecipes ??= [];
    const recipe = vault.VaultPendingRecipes.splice(
        vault.VaultPendingRecipes.findIndex(x => x.Type == recipeType && x.ParentRoom.equals(componentId)),
        1
    )[0];
    moveResourcesToVault(vault, recipe);
};

export const refundDojoDeco = (
    guild: TGuildDatabaseDocument,
    component: IDojoComponentDatabase,
    deco: IDojoDecoDatabase,
    buildVersion: number = BV_LATEST
): void => {
    const meta = getDojoDeco(deco.Type, buildVersion);
    if (meta) {
        if (meta.capacityCost) {
            component.DecoCapacity! += meta.capacityCost;
        }
    } else {
        const [itemType, meta] = Object.entries(ExportResources).find(arr => arr[1].deco == deco.Type)!;
        component.DecoCapacity! += meta.dojoCapacityCost!;
        if (deco.Sockets !== undefined) {
            addVaultFusionTreasures(guild, [
                {
                    ItemType: itemType,
                    ItemCount: 1,
                    Sockets: deco.Sockets
                }
            ]);
        } else {
            addVaultShipDecos(guild, [
                {
                    ItemType: itemType,
                    ItemCount: 1
                }
            ]);
        }
    }
    moveResourcesToVault(guild, deco); // Refund resources spent on construction
};

const moveResourcesToVault = (vault: IVaultDatabase, component: IDojoContributable): void => {
    if (component.RegularCredits) {
        vault.VaultRegularCredits ??= 0;
        vault.VaultRegularCredits += component.RegularCredits;
    }
    if (component.MiscItems) {
        addVaultMiscItems(vault, component.MiscItems);
    }
    if (component.RushPlatinum) {
        vault.VaultPremiumCredits ??= 0;
        vault.VaultPremiumCredits += component.RushPlatinum;
    }
};

export const getVaultMiscItemCount = (vault: IVaultDatabase, itemType: string): number => {
    return vault.VaultMiscItems?.find(x => x.ItemType == itemType)?.ItemCount ?? 0;
};

export const addVaultMiscItems = (vault: IVaultDatabase, miscItems: ITypeCount[]): void => {
    vault.VaultMiscItems ??= [];
    for (const item of miscItems) {
        const vaultItem = vault.VaultMiscItems.find(x => x.ItemType == item.ItemType);
        if (vaultItem) {
            vaultItem.ItemCount += item.ItemCount;
        } else {
            vault.VaultMiscItems.push(item);
        }
    }
};

const guildVaultBonusRegions = [
    "/Lotus/Language/Locations/Mercury",
    "/Lotus/Language/Locations/Venus",
    "/Lotus/Language/Locations/Earth",
    "/Lotus/Language/Locations/Mars",
    "/Lotus/Language/Locations/Jupiter",
    "/Lotus/Language/Locations/Saturn",
    "/Lotus/Language/Locations/Uranus",
    "/Lotus/Language/Locations/Neptune",
    "/Lotus/Language/Locations/Pluto",
    "/Lotus/Language/Locations/Ceres",
    "/Lotus/Language/Locations/Eris",
    "/Lotus/Language/Locations/Sedna",
    "/Lotus/Language/Locations/Europa",
    "/Lotus/Language/Locations/Void",
    "/Lotus/Language/Locations/Phobos",
    "/Lotus/Language/Locations/PhobosArchwingNode1", // Deimos
    "/Lotus/Language/Locations/Moon",
    "/Lotus/Language/Locations/Fortress",
    "/Lotus/Language/Locations/DeepSpace",
    "/Lotus/Language/Locations/Duviri"
] as const;

export const createWeeklyGuildVaultBonus = (weekCount: number): Omit<IWeeklyGuildVaultBonus, "Progress"> => {
    const rng = new SRng(weekCount);
    const getReward = (tier: ITypeCount[], pointThreshold: number): IWeekGuildVaultBonusReward => {
        const reward = rng.randomElement(tier)!;
        return {
            RewardClaimed: false,
            PointThreshold: pointThreshold,
            ItemCount: reward.ItemCount,
            Reward: reward.ItemType
        };
    };
    const bonus: Omit<IWeeklyGuildVaultBonus, "Progress"> = {
        WeekCount: weekCount,
        BonusRegion: rng.randomElement(guildVaultBonusRegions)!,
        Rewards: [
            getReward(tierARewards, 500),
            getReward(tierBRewards, 1000),
            getReward(tierCRewards, 1500),
            getReward(tierDRewards, 2000)
        ]
    };
    return bonus;
};

// https://wiki.warframe.com/w/Clan_Weekly_Initiatives

const tierARewards: ITypeCount[] = [
    // 50 Squad Energy Restore (Large)
    { ItemType: "/Lotus/StoreItems/Types/Restoratives/SyndicateTeamEnergyTotem", ItemCount: 50 },

    // 50 Squad Health Restore (Large)
    { ItemType: "/Lotus/StoreItems/Types/Restoratives/SyndicateTeamHealTotem", ItemCount: 50 },

    // 12 Neurodes
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Neurode", ItemCount: 12 },

    // 12 Neural Sensors
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/NeuralSensor", ItemCount: 12 },

    // 12 Orokin Cell
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/OrokinCell", ItemCount: 12 },

    // 1,000 Endo
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/FusionBundles/CircuitRepeatableSteelPathFusionBundle", ItemCount: 1 },

    // 5 Mutagen Mass
    { ItemType: "/Lotus/StoreItems/Types/Items/Research/BioComponent", ItemCount: 5 },

    // 5 Detonite Injector
    { ItemType: "/Lotus/StoreItems/Types/Items/Research/ChemComponent", ItemCount: 5 },

    // 5 Fieldron
    { ItemType: "/Lotus/StoreItems/Types/Items/Research/EnergyComponent", ItemCount: 5 },

    // 3 Aya
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/SchismKey", ItemCount: 3 },

    // Ayatan Anasa Sculpture
    { ItemType: "/Lotus/StoreItems/Types/Items/FusionTreasures/OroFusexF", ItemCount: 1 }
];

const tierBRewards: ITypeCount[] = [
    // 50,000 Credits
    { ItemType: "/Lotus/StoreItems/Types/PickUps/Credits/10000Credits", ItemCount: 5 },

    // 2,000 Endo
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/FusionBundles/CircuitRepeatableSteelPathFusionBundle", ItemCount: 2 },

    // 10x Cosmic Specter
    { ItemType: "/Lotus/StoreItems/Types/Restoratives/Consumable/PlatinumSpectre", ItemCount: 10 },

    // 7,000 Kuva
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Kuva", ItemCount: 7000 },

    // 100 Vosfor
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/DistillPoints", ItemCount: 100 },

    // 3 Aya
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/SchismKey", ItemCount: 3 },

    // Forma Blueprint
    { ItemType: "/Lotus/StoreItems/Types/Recipes/Components/FormaBlueprint", ItemCount: 1 },

    // Veiled Riven Mod (random type)
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/Randomized/RawMeleeRandomMod", ItemCount: 1 },
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/Randomized/RawRifleRandomMod", ItemCount: 1 },
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/Randomized/RawPistolRandomMod", ItemCount: 1 },
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/Randomized/RawModularMeleeRandomMod", ItemCount: 1 },
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/Randomized/RawModularPistolRandomMod", ItemCount: 1 }
];

const tierCRewards: ITypeCount[] = [
    // 100,000 Credits
    { ItemType: "/Lotus/StoreItems/Types/PickUps/Credits/10000Credits", ItemCount: 10 },

    // 3,000 Endo
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/FusionBundles/CircuitRepeatableSteelPathFusionBundle", ItemCount: 3 },

    // 14,000 Kuva
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Kuva", ItemCount: 14000 },

    // 200 Vosfor
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/DistillPoints", ItemCount: 200 },

    // 5 Aya
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/SchismKey", ItemCount: 5 },

    // Orokin Reactor
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/OrokinReactor", ItemCount: 1 },

    // Orokin Catalyst
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/OrokinCatalyst", ItemCount: 1 },

    // 2 Relic Packs
    { ItemType: "/Lotus/StoreItems/Types/BoosterPacks/LoginRewardRandomProjection", ItemCount: 2 }
];

const tierDRewards: ITypeCount[] = [
    // 5,000 Endo
    { ItemType: "/Lotus/StoreItems/Upgrades/Mods/FusionBundles/CircuitRepeatableSteelPathFusionBundle", ItemCount: 5 },

    // 21,000 Kuva
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Kuva", ItemCount: 21000 },

    // 200 Vosfor
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/DistillPoints", ItemCount: 200 },

    // Forma (Built)
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/Forma", ItemCount: 1 },

    // Eidolon Lens Blueprint
    { ItemType: "/Lotus/StoreItems/Types/Recipes/Lens/GenericLensOstronBlueprint", ItemCount: 1 },

    // Omni Forma (Built)
    { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/FormaAura", ItemCount: 1 }
];

// Points a resource gives towards the weekly personal rewards, from /Lotus/Types/Game/GuildVaultBonusManifest (ResourcePointOverrides).
const guildVaultBonusPointOverrides: Record<string, number> = {
    "/Lotus/Types/Items/MiscItems/Ferrite": 0.03,
    "/Lotus/Types/Items/MiscItems/Nanospores": 0.03,
    "/Lotus/Types/Items/MiscItems/Salvage": 0.03,
    "/Lotus/Types/Items/MiscItems/OxiumAlloy": 2,
    "/Lotus/Types/Gameplay/Zariman/Resources/VoidWraithItem": 0.5,
    "/Lotus/Types/Gameplay/Zariman/Resources/ZarimanMiscItemA": 5,
    "/Lotus/Types/Gameplay/Zariman/Resources/ZarimanMiscItemB": 25,
    "/Lotus/Types/Gameplay/1999Wf/Resources/1999ResourceCommonA": 0.68,
    "/Lotus/Types/Gameplay/1999Wf/Resources/1999ResourceCommonB": 0.76,
    "/Lotus/Types/Gameplay/1999Wf/Resources/1999ResourceUncommonA": 1.43,
    "/Lotus/Types/Gameplay/1999Wf/Resources/1999ResourceUncommonB": 4.5,
    "/Lotus/Types/Gameplay/1999Wf/Resources/1999ResourceRareA": 9.21,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriRockItem": 1.27,
    "/Lotus/Types/Gameplay/Duviri/Resource/Fish/GenericDuviriFishPartBItem": 1.64,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriPlantItemC": 7.16,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriPlantItemF": 4.04,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriPlantItemB": 7.16,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriPlantItemA": 2.4,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriEnemyDropItem": 2.4,
    "/Lotus/Types/Gameplay/Duviri/Resource/Fish/GenericDuviriFishPartCItem": 18.31,
    "/Lotus/Types/Gameplay/Duviri/Resource/Fish/GenericDuviriFishPartAItem": 3.85,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriFractalItem": 4.04,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriProcessedItem": 1.94,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriPlantItemE": 7.16,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriMushroomItem": 7.16,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriPlantItemG": 7.16,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriPlantItemD": 7.16,
    "/Lotus/Types/Gameplay/Duviri/Resource/DuviriDragonDropItem": 45.18,
    "/Lotus/Types/Items/MiscItems/ArgonCrystal": 5
};

// U42 Clan Weekly Initiatives: a share of the resources picked up with clanmates in the squad goes to the clan vault and counts towards the player's weekly rewards.
// The client only says which clanmates were there. It shows the percentage itself and adds up the items of everyone's response.
export const addGuildVaultBonus = async (
    inventory: TInventoryDatabaseDocument,
    missionReport: IMissionInventoryUpdateRequest
): Promise<{ GuildVaultBonusResources: ITypeCount[]; GuildVaultBonusMultiplier: number } | undefined> => {
    if (!inventory.GuildId) {
        return undefined;
    }
    const clanmates =
        missionReport.GuildVaultBonusMembers && inventory.GuildId.equals(missionReport.GuildVaultBonusId?.$oid ?? "")
            ? await GuildMember.countDocuments({
                  guildId: inventory.GuildId,
                  accountId: { $in: missionReport.GuildVaultBonusMembers },
                  status: 0
              })
            : 0;
    // 5% for every clan member in the squad, the player included: 10% with one clanmate, 20% in a full squad.
    const squadSize = Math.min(clanmates ? clanmates + 1 : (inventory.guildVaultBonusSoloSquadSize ?? 0), 4);
    if (!squadSize) {
        return undefined;
    }
    const weekCount = Math.trunc((Date.now() - KAHL_EPOCH) / unixTimesInMs.week);
    const weeklyBonus = Array.isArray(inventory.WeeklyGuildVaultBonusInfo)
        ? inventory.WeeklyGuildVaultBonusInfo.find(x => x.WeekCount == weekCount)
        : undefined;
    // The week's entry is only rolled once the clan screen is opened. The region is the same without it.
    const bonusRegion = weeklyBonus?.BonusRegion ?? new SRng(weekCount).randomElement(guildVaultBonusRegions)!;
    const node = missionReport.RewardInfo?.node;
    const systemName = node && node in ExportRegions ? ExportRegions[node].systemName : undefined;
    // The bonus region is doubled. Railjack nodes have a _SPACE suffix that the client's region name for Veil Proxima doesn't.
    const multiplier =
        inventory.guildVaultBonusAlwaysDoubled ||
        (systemName &&
            systemName
                .replace(
                    "/Lotus/Language/InfestedMicroplanet/SolarMapDeimosName",
                    "/Lotus/Language/Locations/PhobosArchwingNode1"
                )
                .replace(/DeepSpace_SPACE$/, "DeepSpace") == bonusRegion)
            ? 2
            : 1;

    const resources: ITypeCount[] = [];
    let points = 0;
    for (const item of [...(missionReport.MiscItems ?? []), ...(missionReport.BonusMiscItems ?? [])]) {
        // Only things that drop in stacks count as resources.
        const pickupQuantity =
            item.ItemType in ExportResources ? ExportResources[item.ItemType].pickupQuantity : undefined;
        const count = Math.floor(item.ItemCount * squadSize * 0.05 * multiplier);
        if (pickupQuantity && count > 0) {
            resources.push({ ItemType: item.ItemType, ItemCount: count });
            // How live turns resources into points isn't known. The manifest has an exponent of -0.75 (PointConversionExponent) and values for some resources.
            // Applying the exponent to the pickup size is close to those values, but gives about a third of the progress players reported, hence the multiplier's default of 3.
            points +=
                count *
                (guildVaultBonusPointOverrides[item.ItemType] ??
                    Math.pow((pickupQuantity.minValue + pickupQuantity.maxValue) / 2, -0.75));
        }
    }
    if (resources.length == 0) {
        return undefined;
    }
    const guild = (await Guild.findById(inventory.GuildId, "VaultMiscItems"))!;
    addVaultMiscItems(
        guild,
        resources.map(x => ({ ...x }))
    );
    await guild.save();
    if (weeklyBonus) {
        weeklyBonus.Progress =
            (weeklyBonus.Progress ?? 0) + points * (inventory.guildVaultBonusProgressMultiplierOverride ?? 3);
    }
    return { GuildVaultBonusResources: resources, GuildVaultBonusMultiplier: multiplier };
};

export const addVaultShipDecos = (guild: TGuildDatabaseDocument, shipDecos: ITypeCount[]): void => {
    guild.VaultShipDecorations ??= [];
    for (const item of shipDecos) {
        const vaultItem = guild.VaultShipDecorations.find(x => x.ItemType == item.ItemType);
        if (vaultItem) {
            vaultItem.ItemCount += item.ItemCount;
        } else {
            guild.VaultShipDecorations.push(item);
        }
    }
};

export const addVaultFusionTreasures = (guild: TGuildDatabaseDocument, fusionTreasures: IFusionTreasure[]): void => {
    guild.VaultFusionTreasures ??= [];
    for (const item of fusionTreasures) {
        const vaultItem = guild.VaultFusionTreasures.find(
            x => x.ItemType == item.ItemType && x.Sockets == item.Sockets
        );
        if (vaultItem) {
            vaultItem.ItemCount += item.ItemCount;
        } else {
            guild.VaultFusionTreasures.push(item);
        }
    }
};

const addVaultInventoryItems = (vault: IVaultDatabase, miscItems: ITypeCount[]): void => {
    vault.VaultInventoryItems ??= [];
    for (const item of miscItems) {
        const vaultItem = vault.VaultInventoryItems.find(x => x.ItemType == item.ItemType);
        if (vaultItem) {
            vaultItem.ItemCount += item.ItemCount;
        } else {
            vault.VaultInventoryItems.push(item);
        }
    }
};

export const addGuildMemberMiscItemContribution = (guildMember: IGuildMemberDatabase, item: ITypeCount): void => {
    guildMember.MiscItemsContributed ??= [];
    const miscItemContribution = guildMember.MiscItemsContributed.find(x => x.ItemType == item.ItemType);
    if (miscItemContribution) {
        miscItemContribution.ItemCount += item.ItemCount;
    } else {
        guildMember.MiscItemsContributed.push(item);
    }
};

export const addGuildMemberShipDecoContribution = (guildMember: IGuildMemberDatabase, item: ITypeCount): void => {
    guildMember.ShipDecorationsContributed ??= [];
    const shipDecoContribution = guildMember.ShipDecorationsContributed.find(x => x.ItemType == item.ItemType);
    if (shipDecoContribution) {
        shipDecoContribution.ItemCount += item.ItemCount;
    } else {
        guildMember.ShipDecorationsContributed.push(item);
    }
};

export const processDojoBuildMaterialsGathered = (
    guild: TGuildDatabaseDocument,
    build: Pick<TDojoDecoData, "resultType" | "guildXpValue">
): void => {
    if (build.guildXpValue) {
        guild.ClaimedXP ??= [];
        if (guild.ClaimedXP.indexOf(build.resultType) == -1) {
            guild.ClaimedXP.push(build.resultType);
            guild.XP += build.guildXpValue;
        }
    }
};

// guild.save(); is expected some time after this function is called
export const setDojoRoomLogFunded = (guild: TGuildDatabaseDocument, component: IDojoComponentDatabase): void => {
    const entry = guild.RoomChanges?.find(x => x.componentId.equals(component._id));
    if (entry && entry.entryType == 2) {
        entry.entryType = 0;
        entry.dateTime = component.CompletionTime!;
        component.CompletionLogPending = true;
    }
};

export const createUniqueClanName = async (name: string): Promise<string> => {
    const initialDiscriminator = getRandomInt(0, 999);
    let discriminator = initialDiscriminator;
    do {
        const fullName = name + "#" + discriminator.toString().padStart(3, "0");
        if (!(await Guild.exists({ Name: fullName }))) {
            return fullName;
        }
        discriminator = (discriminator + 1) % 1000;
    } while (discriminator != initialDiscriminator);
    throw new Error(`clan name is so unoriginal it's already been done 1000 times: ${name}`);
};

export const hasAccessToDojo = (inventory: Pick<TInventoryDatabaseDocument, "LevelKeys">): boolean => {
    return inventory.LevelKeys.find(x => x.ItemType == "/Lotus/Types/Keys/DojoKey") !== undefined;
};

export const hasGuildPermission = async (
    guild: TGuildDatabaseDocument,
    accountId: string | Types.ObjectId,
    perm: TGuildPermission
): Promise<boolean> => {
    const member = await GuildMember.findOne({ accountId: accountId, guildId: guild._id });
    if (member) {
        return hasGuildPermissionEx(guild, member, perm);
    }
    return false;
};

export const hasAlliancePermission = async (
    allianceId: string | Types.ObjectId,
    guildId: string | Types.ObjectId,
    perm: TGuildPermission
): Promise<boolean> => {
    const allianceMember = await AllianceMember.findOne({ allianceId, guildId, Pending: false }, "Permissions");
    return !!allianceMember && (allianceMember.Permissions & perm) != 0;
};

export const hasPermissionToDecorateComponent = async (
    guild: TGuildDatabaseDocument,
    accountId: string,
    componentId: string | Types.ObjectId
): Promise<boolean> => {
    if (await hasGuildPermission(guild, accountId, eGuildPermission.Decorator)) {
        return true;
    }
    const component = guild.DojoComponents.id(componentId);
    if (component?.Settings) {
        const settings = JSON.parse(component.Settings) as IDojoComponentSettings;
        if (settings.decorators && settings.decorators.indexOf(accountId.toString()) != -1) {
            return true;
        }
    }
    return false;
};

export const hasGuildPermissionEx = (
    guild: TGuildDatabaseDocument,
    member: IGuildMemberDatabase,
    perm: TGuildPermission
): boolean => {
    const rank = guild.Ranks[member.rank];
    return (rank.Permissions & perm) != 0;
};

export const removePigmentsFromGuildMembers = async (guildId: string | Types.ObjectId): Promise<void> => {
    const members = await GuildMember.find({ guildId, status: 0 }, "accountId");
    await parallelForeach(members, async member => {
        const inventory = await getInventory(member.accountId, "MiscItems");
        const index = inventory.MiscItems.findIndex(
            x => x.ItemType == "/Lotus/Types/Items/Research/DojoColors/GenericDojoColorPigment"
        );
        if (index != -1) {
            inventory.MiscItems.splice(index, 1);
            await inventory.save();
        }
    });
};

export const processGuildTechProjectContributionsUpdate = async (
    guild: TGuildDatabaseDocument,
    techProject: ITechProjectDatabase
): Promise<void> => {
    if (techProject.ReqCredits == 0 && !techProject.ReqItems.find(x => x.ItemCount > 0)) {
        // This research is now fully funded.

        if (
            techProject.State == 0 &&
            techProject.ItemType.substring(0, 39) == "/Lotus/Types/Items/Research/DojoColors/"
        ) {
            guild.ActiveDojoColorResearch = "";
            await removePigmentsFromGuildMembers(guild._id);
        }

        const recipe = getLatestDojoResearch(techProject.ItemType)!;
        processFundedGuildTechProject(guild, techProject, recipe);
    }
};

export interface ITechProjectReqs {
    ReqCredits: number;
    ReqItems: ITypeCount[];
}

type TTechProjectReqsDatabase = Pick<ITechProjectDatabase, "ItemType" | "ReqCredits" | "ReqItems">;

const getRecipesForClient = (
    itemType: string,
    buildVersion: number
): { latest: IDojoResearch; client: IDojoResearch } | undefined => {
    const latest = getLatestDojoResearch(itemType);
    const client = getDojoResearch(itemType, buildVersion);
    if (
        !latest ||
        !client ||
        (latest.price == client.price &&
            latest.ingredients.length == client.ingredients.length &&
            latest.ingredients.every(
                (x, i) => x.ItemType == client.ingredients[i].ItemType && x.ItemCount == client.ingredients[i].ItemCount
            ))
    ) {
        return undefined;
    }
    return { latest, client };
};

export const getTechProjectReqsForClient = (
    project: TTechProjectReqsDatabase,
    buildVersion: number,
    guildTier?: number
): ITechProjectReqs => {
    const toClientCount = (count: number): number => Math.max(0, Math.ceil(count - 1e-6));
    const recipes = getRecipesForClient(project.ItemType, buildVersion);
    if (!recipes) {
        return {
            ReqCredits: toClientCount(project.ReqCredits),
            ReqItems: project.ReqItems.map(x => ({ ItemType: x.ItemType, ItemCount: toClientCount(x.ItemCount) }))
        };
    }
    const { latest, client } = recipes;

    // Unpaid share of an ingredient (1 = nothing paid, 0 = done).
    const remainingFraction = (itemType: string): number => {
        const total = scaleRequiredCount(guildTier, latest.ingredients.find(x => x.ItemType == itemType)!.ItemCount);
        const remaining = project.ReqItems.find(x => x.ItemType == itemType)?.ItemCount ?? 0;
        return total == 0 ? 0 : remaining / total;
    };
    const averageFraction = (ingredients: readonly ITypeCount[]): number =>
        ingredients.reduce((sum, x) => sum + remainingFraction(x.ItemType), 0) / ingredients.length;

    // Old ingredients show the progress of their replacement, or are done if they were dropped.
    const unmatched = latest.ingredients.filter(x => !client.ingredients.some(y => y.ItemType == x.ItemType));
    const fallback = unmatched.length != 0 ? averageFraction(unmatched) : 0;

    const creditsFraction =
        latest.price != 0
            ? project.ReqCredits / scaleRequiredCount(guildTier, latest.price)
            : latest.ingredients.length != 0
              ? averageFraction(latest.ingredients)
              : 0;

    // Unpaid share -> client's count.
    const toRemaining = (fraction: number, clientTotal: number): number => {
        const total = scaleRequiredCount(guildTier, clientTotal);
        return Math.min(total, toClientCount(fraction * total));
    };
    return {
        ReqCredits: toRemaining(creditsFraction, client.price),
        ReqItems: client.ingredients.map(ingredient => ({
            ItemType: ingredient.ItemType,
            ItemCount: toRemaining(
                latest.ingredients.some(x => x.ItemType == ingredient.ItemType)
                    ? remainingFraction(ingredient.ItemType)
                    : fallback,
                ingredient.ItemCount
            )
        }))
    };
};

export const applyTechProjectContribution = (
    project: TTechProjectReqsDatabase,
    before: ITechProjectReqs,
    after: ITechProjectReqs,
    buildVersion: number,
    guildTier?: number
): void => {
    const subtractPaid = (remaining: number, paid: number, done: boolean): number => {
        const result = remaining - paid;
        return done || result < 1e-6 ? 0 : result;
    };
    const recipes = getRecipesForClient(project.ItemType, buildVersion);
    if (!recipes) {
        project.ReqCredits = subtractPaid(
            project.ReqCredits,
            before.ReqCredits - after.ReqCredits,
            after.ReqCredits == 0
        );
        for (const item of after.ReqItems) {
            const stored = project.ReqItems.find(x => x.ItemType == item.ItemType);
            const itemBefore = before.ReqItems.find(x => x.ItemType == item.ItemType);
            if (stored && itemBefore) {
                stored.ItemCount = subtractPaid(
                    stored.ItemCount,
                    itemBefore.ItemCount - item.ItemCount,
                    item.ItemCount == 0
                );
            }
        }
        return;
    }
    const { latest, client } = recipes;

    const remainingAfter = (itemType: string): number =>
        after.ReqItems.find(x => x.ItemType == itemType)?.ItemCount ?? 0;
    const paidFraction = (itemType: string): number => {
        const total = scaleRequiredCount(guildTier, client.ingredients.find(x => x.ItemType == itemType)!.ItemCount);
        const paid = (before.ReqItems.find(x => x.ItemType == itemType)?.ItemCount ?? 0) - remainingAfter(itemType);
        return total == 0 ? 0 : paid / total;
    };

    project.ReqCredits = subtractPaid(
        project.ReqCredits,
        client.price == 0
            ? 0
            : ((before.ReqCredits - after.ReqCredits) / scaleRequiredCount(guildTier, client.price)) *
                  scaleRequiredCount(guildTier, latest.price),
        after.ReqCredits == 0
    );

    // New ingredients progress with the ones they replaced, or with the whole recipe if nothing was replaced.
    const unmatched = client.ingredients.filter(x => !latest.ingredients.some(y => y.ItemType == x.ItemType));
    const pool = unmatched.length != 0 ? unmatched : client.ingredients;
    const poolPaid = pool.length == 0 ? 0 : pool.reduce((sum, x) => sum + paidFraction(x.ItemType), 0) / pool.length;
    const poolDone = pool.every(x => remainingAfter(x.ItemType) == 0);
    for (const ingredient of latest.ingredients) {
        const stored = project.ReqItems.find(x => x.ItemType == ingredient.ItemType);
        if (!stored) {
            continue;
        }
        if (client.ingredients.some(x => x.ItemType == ingredient.ItemType)) {
            stored.ItemCount = subtractPaid(
                stored.ItemCount,
                paidFraction(ingredient.ItemType) * scaleRequiredCount(guildTier, ingredient.ItemCount),
                remainingAfter(ingredient.ItemType) == 0
            );
        } else {
            stored.ItemCount = subtractPaid(
                stored.ItemCount,
                poolPaid * scaleRequiredCount(guildTier, ingredient.ItemCount),
                poolDone
            );
        }
    }
};

export const processFundedGuildTechProject = (
    guild: TGuildDatabaseDocument,
    techProject: ITechProjectDatabase,
    recipe: IDojoResearch
): void => {
    techProject.State = 1;
    techProject.CompletionDate = new Date(Date.now() + (guild.noDojoResearchTime ? 0 : recipe.time) * 1000);
    if (recipe.guildXpValue) {
        guild.XP += recipe.guildXpValue;
    }
    setGuildTechLogState(guild, techProject.ItemType, guild.noDojoResearchTime ? 4 : 3, techProject.CompletionDate);
    if (guild.noDojoResearchTime) {
        processCompletedGuildTechProject(guild, techProject.ItemType);
    }
};

export const processCompletedGuildTechProject = (guild: TGuildDatabaseDocument, type: string): void => {
    if (type.startsWith("/Lotus/Levels/ClanDojo/ComponentPropRecipes/NpcPlaceables/")) {
        guild.VaultDecoRecipes ??= [];
        guild.VaultDecoRecipes.push({
            ItemType: type,
            ItemCount: 1
        });
    } else if (type == "/Lotus/Types/Game/SolarRails/BasicSolarRailBlueprint") {
        guild.VaultRecipes ??= [];
        guild.VaultRecipes.push({
            ItemType: type,
            ItemCount: 1
        });
    }
};

export const setGuildTechLogState = (
    guild: TGuildDatabaseDocument,
    type: string,
    state: number,
    dateTime?: Date
): boolean => {
    guild.TechChanges ??= [];
    const entry = guild.TechChanges.find(x => x.details == type);
    if (entry) {
        if (entry.entryType == state) {
            return false;
        }
        entry.dateTime = dateTime;
        entry.entryType = state;
    } else {
        guild.TechChanges.push({
            dateTime: dateTime,
            entryType: state,
            details: type
        });
    }
    return true;
};

export const setGuildTier = async (guild: TGuildDatabaseDocument, newTier: number): Promise<void> => {
    const oldTier = guild.Tier;
    guild.Tier = newTier;
    if (guild.TechProjects) {
        for (const project of guild.TechProjects) {
            if (project.State == 1) {
                continue;
            }

            const meta = getLatestDojoResearch(project.ItemType)!;

            {
                const numContributed = scaleRequiredCount(oldTier, meta.price) - project.ReqCredits;
                project.ReqCredits = scaleRequiredCount(newTier, meta.price) - numContributed;
                if (project.ReqCredits < 0) {
                    guild.VaultRegularCredits ??= 0;
                    guild.VaultRegularCredits += Math.floor(-project.ReqCredits);
                    project.ReqCredits = 0;
                }
            }

            for (let i = 0; i != project.ReqItems.length; ++i) {
                const numContributed =
                    scaleRequiredCount(oldTier, meta.ingredients[i].ItemCount) - project.ReqItems[i].ItemCount;
                project.ReqItems[i].ItemCount =
                    scaleRequiredCount(newTier, meta.ingredients[i].ItemCount) - numContributed;
                if (project.ReqItems[i].ItemCount < 0) {
                    const refund = Math.floor(-project.ReqItems[i].ItemCount);
                    if (refund > 0) {
                        addVaultMiscItems(guild, [{ ItemType: project.ReqItems[i].ItemType, ItemCount: refund }]);
                    }
                    project.ReqItems[i].ItemCount = 0;
                }
            }

            // Check if research is fully funded now due to lowered requirements.
            await processGuildTechProjectContributionsUpdate(guild, project);
        }
    }
    if (guild.CeremonyContributors) {
        await checkClanAscensionHasRequiredContributors(guild);
    }
};

export const checkClanAscensionHasRequiredContributors = async (guild: TGuildDatabaseDocument): Promise<void> => {
    if (!guild.CeremonyClass) {
        // Required contributors have already been hit.
        return;
    }

    const requiredContributors = [1, 5, 15, 30, 50][guild.Tier - 1];
    // Once required contributor count is hit, the class is committed and there's 72 hours to claim endo.
    if (guild.CeremonyContributors!.length >= requiredContributors) {
        guild.Class = guild.CeremonyClass;
        guild.CeremonyClass = undefined;
        guild.CeremonyResetDate = new Date(
            Math.trunc(Date.now() / 1000) * 1000 + (guild.fastClanAscension ? 5_000 : 72 * 3600_000)
        );
        if (!guild.fastClanAscension) {
            // Send message to all active guild members
            const members = await GuildMember.find({ guildId: guild._id, status: 0 }, "accountId");
            await parallelForeach(members, async member => {
                // somewhat unfaithful as on live the "msg" is not a loctag, but since we don't have the string, we'll let the client fill it in with "arg".
                await createMessage(member.accountId, [
                    {
                        sndr: guild.Name,
                        msg: "/Lotus/Language/Clan/Clan_AscensionCeremonyInProgressDetails",
                        arg: [
                            {
                                Key: "RESETDATE",
                                Tag:
                                    guild.CeremonyResetDate!.getUTCMonth() +
                                    "/" +
                                    guild.CeremonyResetDate!.getUTCDate() +
                                    "/" +
                                    (guild.CeremonyResetDate!.getUTCFullYear() % 100) +
                                    " " +
                                    guild.CeremonyResetDate!.getUTCHours().toString().padStart(2, "0") +
                                    ":" +
                                    guild.CeremonyResetDate!.getUTCMinutes().toString().padStart(2, "0")
                            }
                        ],
                        sub: "/Lotus/Language/Clan/Clan_AscensionCeremonyInProgress",
                        icon: "/Lotus/Interface/Graphics/ClanTileImages/ClanEnterDojo.png",
                        highPriority: true
                    }
                ]);
            });
        }
    }
};

export const giveClanKey = (inventory: TInventoryDatabaseDocument, inventoryChanges?: IInventoryChanges): void => {
    if (config.skipClanKeyCrafting) {
        const levelKeyChanges = [
            {
                ItemType: "/Lotus/Types/Keys/DojoKey",
                ItemCount: 1
            }
        ];
        addLevelKeys(inventory, levelKeyChanges);
        if (inventoryChanges) {
            combineInventoryChanges(inventoryChanges, { LevelKeys: levelKeyChanges });
        }
    } else {
        const recipeChanges = [
            {
                ItemType: "/Lotus/Types/Keys/DojoKeyBlueprint",
                ItemCount: 1
            }
        ];
        addRecipes(inventory, recipeChanges);
        if (inventoryChanges) {
            combineInventoryChanges(inventoryChanges, { Recipes: recipeChanges });
        }
    }
};

export const removeDojoKeyItems = (inventory: TInventoryDatabaseDocument): IInventoryChanges => {
    const inventoryChanges: IInventoryChanges = {};

    const itemIndex = inventory.LevelKeys.findIndex(x => x.ItemType == "/Lotus/Types/Keys/DojoKey");
    if (itemIndex != -1) {
        inventoryChanges.LevelKeys = [
            {
                ItemType: "/Lotus/Types/Keys/DojoKey",
                ItemCount: inventory.LevelKeys[itemIndex].ItemCount * -1
            }
        ];
        inventory.LevelKeys.splice(itemIndex, 1);
    }

    const recipeIndex = inventory.Recipes.findIndex(x => x.ItemType == "/Lotus/Types/Keys/DojoKeyBlueprint");
    if (recipeIndex != -1) {
        inventoryChanges.Recipes = [
            {
                ItemType: "/Lotus/Types/Keys/DojoKeyBlueprint",
                ItemCount: inventory.Recipes[recipeIndex].ItemCount * -1
            }
        ];
        inventory.Recipes.splice(recipeIndex, 1);
    }

    return inventoryChanges;
};

export const deleteGuild = async (guildId: Types.ObjectId): Promise<void> => {
    await Guild.deleteOne({ _id: guildId });

    const guildMembers = await GuildMember.find({ guildId, status: 0 }, "accountId");
    await parallelForeach(guildMembers, async member => {
        const inventory = await getInventory(member.accountId, "GuildId LevelKeys Recipes");
        inventory.GuildId = undefined;
        removeDojoKeyItems(inventory);
        await inventory.save();
    });

    await GuildMember.deleteMany({ guildId });

    // If guild sent any invites, delete those inbox messages as well.
    await Inbox.deleteMany({
        contextInfo: guildId.toString(),
        acceptAction: "GUILD_INVITE"
    });

    await GuildAd.deleteOne({ GuildId: guildId });

    // If guild is the creator of an alliance, delete that as well.
    const allianceMember = await AllianceMember.findOne({ guildId, Pending: false });
    if (allianceMember) {
        if (allianceMember.Permissions & eGuildPermission.Ruler) {
            await deleteAlliance(allianceMember.allianceId);
        }
    }

    await AllianceMember.deleteMany({ guildId });
};

export const deleteAlliance = async (allianceId: Types.ObjectId): Promise<void> => {
    const allianceMembers = await AllianceMember.find({ allianceId, Pending: false });
    await parallelForeach(allianceMembers, async allianceMember => {
        await Guild.updateOne({ _id: allianceMember.guildId }, { $unset: { AllianceId: "" } });
    });

    await AllianceMember.deleteMany({ allianceId });

    await Alliance.deleteOne({ _id: allianceId });
};

export const getAllianceClient = async (
    alliance: TAllianceDatabaseDocument,
    guild: TGuildDatabaseDocument,
    buildVersion: number
): Promise<IAllianceClient> => {
    const allianceMembers = await AllianceMember.find({ allianceId: alliance._id });
    const clans: IAllianceMemberClient[] = [];
    for (const allianceMember of allianceMembers) {
        const memberGuild = allianceMember.guildId.equals(guild._id)
            ? guild
            : (await Guild.findById(allianceMember.guildId))!;
        clans.push({
            _id: toOid2(allianceMember.guildId, buildVersion),
            Name: memberGuild.Name,
            Tier: memberGuild.Tier,
            Pending: allianceMember.Pending,
            Permissions: allianceMember.Permissions,
            MemberCount: await GuildMember.countDocuments({ guildId: memberGuild._id, status: 0 })
        });
    }
    return {
        _id: toOid2(alliance._id, buildVersion),
        Name: alliance.Name,
        MOTD: alliance.MOTD,
        LongMOTD: alliance.LongMOTD,
        Clans: clans,
        AllianceVault: await getAllianceVault(alliance, buildVersion)
    };
};

export const handleGuildGoalProgress = async (
    guild: TGuildDatabaseDocument,
    upload: { Count: number; Tag: string; goalId: Types.ObjectId }
): Promise<void> => {
    guild.GoalProgress ??= [];
    const goalProgress = guild.GoalProgress.find(x => x.goalId.equals(upload.goalId));
    if (!goalProgress) {
        guild.GoalProgress.push({
            Count: upload.Count,
            Tag: upload.Tag,
            goalId: upload.goalId
        });
    }
    const totalCount = (goalProgress?.Count ?? 0) + upload.Count;
    const guildRewards = goalGuildRewardByTag[upload.Tag].rewards;
    const tierGoals = goalGuildRewardByTag[upload.Tag].guildGoals[guild.Tier - 1];
    const rewards = [];
    if (tierGoals.length && guildRewards.length) {
        for (let i = 0; i < tierGoals.length; i++) {
            if (
                tierGoals[i] &&
                tierGoals[i] <= totalCount &&
                (!goalProgress || goalProgress.Count < tierGoals[i]) &&
                guildRewards[i]
            ) {
                rewards.push(guildRewards[i]);
            }
        }

        if (rewards.length) {
            logger.debug(`guild goal rewards`, rewards);
            guild.VaultDecoRecipes ??= [];
            rewards.forEach(type => {
                guild.VaultDecoRecipes!.push({
                    ItemType: type,
                    ItemCount: 1
                });
            });
        }
    }

    if (goalProgress) {
        goalProgress.Count += upload.Count;
    }
    await guild.save();
};

const goalGuildRewardByTag: Record<string, { guildGoals: number[][]; rewards: string[] }> = {
    JadeShadowsEvent: {
        guildGoals: [
            // I don't know what ClanGoal means
            [15, 30, 45, 60],
            [45, 90, 135, 180],
            [150, 300, 450, 600],
            [450, 900, 1350, 1800],
            [1500, 3000, 4500, 6000]
        ],
        rewards: [
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/JadeShadowsEventPewterTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/JadeShadowsEventBronzeTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/JadeShadowsEventSilverTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/JadeShadowsEventGoldTrophyRecipe"
        ]
    },
    DuviriMurmurEvent: {
        guildGoals: [
            // I don't know what ClanGoal means
            [260, 519, 779, 1038],
            [779, 1557, 2336, 3114],
            [2595, 5190, 7785, 10380],
            [7785, 15570, 23355, 31140],
            [29950, 51900, 77850, 103800]
        ],
        rewards: [
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/DuviriMurmurEventClayTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/DuviriMurmurEventBronzeTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/DuviriMurmurEventSilverTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/DuviriMurmurEventGoldTrophyRecipe"
        ]
    },
    MechSurvival: {
        guildGoals: [
            [1390, 5860, 13920, 18850],
            [3510, 22275, 69120, 137250],
            [11700, 75250, 230400, 457500],
            [35100, 222750, 691200, 1372500],
            [117000, 742500, 2304000, 4575000]
        ],
        rewards: [
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/MechEventTrophyTerracottaRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/MechEventTrophyBronzeRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/MechEventTrophySilverRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/MechEventTrophyGoldRecipe"
        ]
    },
    ShadowgrapherEvent: {
        guildGoals: [
            [84, 168, 252, 336],
            [252, 504, 756, 1008],
            [840, 1680, 2520, 3360],
            [2520, 5040, 7560, 10080],
            [8400, 16800, 25200, 33600]
        ],
        rewards: [
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/ShadowgrapherEventPewterTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/ShadowgrapherEventBronzeTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/ShadowgrapherEventSilverTrophyRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/ShadowgrapherEventGoldTrophyRecipe"
        ]
    },
    RoadToTauEvent: {
        guildGoals: [
            [1, 3000, 4500, 6000],
            [1, 9000, 13500, 18000],
            [1, 30000, 45000, 60000],
            [1, 90000, 135000, 180000],
            [1, 300000, 450000, 600000]
        ],
        rewards: [
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/RoadToTauEventTrophyTerracottaRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/RoadToTauEventTrophyBronzeRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/RoadToTauEventTrophySilverRecipe",
            "/Lotus/Levels/ClanDojo/ComponentPropRecipes/RoadToTauEventTrophyGoldRecipe"
        ]
    }
};

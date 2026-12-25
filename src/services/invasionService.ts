import { isValidObjectId, Types } from "mongoose";
import type { IRegion, TMissionType } from "warframe-public-export-plus";
import { ExportRegions } from "warframe-public-export-plus";
import infestationOnlyInvasionNodes from "../../static/fixed_responses/worldState/infestationOnlyInvasionNodes.json" with { type: "json" };
import invasionNodes from "../../static/fixed_responses/worldState/invasionNodes.json" with { type: "json" };
import invasionRewards from "../../static/fixed_responses/worldState/invasionRewards.json" with { type: "json" };
import gameToBuildVersionInt from "../constants/gameToBuildVersionInt.ts";
import { EPOCH, unixTimesInMs } from "../constants/timeConstants.ts";
import { fromOid, idToDay, toMongoDate2, toOid2 } from "../helpers/inventoryHelpers.ts";
import { Inventory } from "../models/inventoryModels/inventoryModel.ts";
import type { TInventoryDatabaseDocument } from "../models/inventoryModels/inventoryModel.ts";
import { ConstructionProject, Invasion } from "../models/worldStateModel.ts";
import type { ITypeCount } from "../types/commonTypes.ts";
import type { IInvasionCompletion, IInvasionProgressClient } from "../types/inventoryTypes/inventoryTypes.ts";
import type { IInvasion, IInvasionDatabase, IInvasionMissionInfo } from "../types/worldStateTypes.ts";
import { logger } from "../utils/logger.ts";
import { config, worldStateNumberOptions } from "./configService.ts";
import { createMessage } from "./inboxService.ts";
import { addItem } from "./inventoryService.ts";
import { getRandomElement, getRandomInt, sequentiallyUniqueRandomElement, SRng } from "./rngService.ts";

interface IDeathSquadInfo {
    booleanKey: "DeathSquadable" | "Harvestable";
    numberKey: "DeathSquadPoints" | "HarvesterPoints";
    inboxSender: string;
    inboxIcon: string;
    inboxTitle: string;
    inboxMessage: string;
    inboxMessageRepeat: string;
}

const grineerDeathSquadInfo: IDeathSquadInfo = {
    booleanKey: "DeathSquadable",
    numberKey: "DeathSquadPoints",
    inboxSender: "/Lotus/Language/Bosses/BossCouncilorVayHek",
    inboxIcon: "/Lotus/Interface/Icons/Npcs/VayHekPortrait.png",
    inboxTitle: "/Lotus/Language/G1Quests/DeathSquadTitle",
    inboxMessage: "/Lotus/Language/G1Quests/DeathSquadMessage",
    inboxMessageRepeat: "/Lotus/Language/G1Quests/DeathSquadMessageRepeat"
};

const corpusDeathSquadInfo: IDeathSquadInfo = {
    booleanKey: "Harvestable",
    numberKey: "HarvesterPoints",
    inboxSender: "/Lotus/Language/Bosses/BossAladV",
    inboxIcon: "/Lotus/Interface/Icons/Npcs/AladVPortrait_d.png",
    inboxTitle: "/Lotus/Language/G1Quests/HarvesterTitle",
    inboxMessage: "/Lotus/Language/G1Quests/HarvesterkMessage",
    inboxMessageRepeat: "/Lotus/Language/G1Quests/HarvesterkMessageRepeat"
};

// Only kept so progress in legacy invasions still pays out
const createLegacyInvasion = (day: number, idx: number): IInvasionCompletion & { Completed: boolean } => {
    const id = day * 3 + idx;
    const defender = (["FC_GRINEER", "FC_CORPUS", day % 2 ? "FC_GRINEER" : "FC_CORPUS"] as const)[idx];
    const node = sequentiallyUniqueRandomElement(invasionNodes[defender], id, 5, 690175)!; // Can't repeat the other 2 on this day nor the last 3
    const rng = new SRng(new SRng(id).randomInt(0, 1_000_000));
    // Some nodes (Venus, Mars and the boss nodes) are only invaded by the Infested.
    const isInfestationOutbreak = rng.randomInt(0, 1) == 0 || infestationOnlyInvasionNodes[defender].includes(node);
    const attacker = isInfestationOutbreak ? "FC_INFESTATION" : defender == "FC_GRINEER" ? "FC_CORPUS" : "FC_GRINEER";
    rng.churnSeed(isInfestationOutbreak ? 1 : 2); // Skip the rolls for the progress, so the rewards stay the same
    const rewardFloat = rng.randomFloat();
    const rewardTier = rewardFloat < 0.0201 ? "RARE" : rewardFloat < 0.7788 ? "COMMON" : "UNCOMMON";
    return {
        Faction: attacker,
        DefenderFaction: defender,
        AttackerReward: isInfestationOutbreak ? [] : [rng.randomElement(invasionRewards[attacker][rewardTier])!],
        DefenderReward: [
            rng.randomElement(
                invasionRewards[isInfestationOutbreak && rng.randomInt(0, 1) ? "FC_INFESTATION" : defender][rewardTier]
            )!
        ],
        Completed: EPOCH + (day + 1) * unixTimesInMs.day < Date.now()
    };
};

const allInvasionNodes = [...invasionNodes.FC_GRINEER, ...invasionNodes.FC_CORPUS];

const isInfestationOnlyInvasionNode = (node: string): boolean =>
    infestationOnlyInvasionNodes.FC_GRINEER.includes(node) || infestationOnlyInvasionNodes.FC_CORPUS.includes(node);

const getAdjacentInvasionNodes = (node: string): string[] => {
    const region = ExportRegions[node];
    return Object.entries(ExportRegions)
        .filter(
            ([key, value]) =>
                key != node &&
                value.systemName == region.systemName &&
                (region.nextNodes.includes(key) || value.nextNodes.includes(node))
        )
        .map(([key]) => key);
};

export const invasionToClient = (
    invasion: IInvasionDatabase,
    regions: Record<string, IRegion>,
    buildVersion: number
): IInvasion => {
    const legacyMissions =
        buildVersion < gameToBuildVersionInt["19.0.0"]
            ? getLegacyInvasionMissions(invasion, regions, buildVersion)
            : undefined;
    const attackerReward = getInvasionReward(invasion.Faction, invasion.AttackerReward, buildVersion);
    const defenderReward = getInvasionReward(invasion.DefenderFaction, invasion.DefenderReward, buildVersion);
    const isInfestationOutbreak = invasion.Faction == "FC_INFESTATION";
    // Client shows outbreak progress as 100% + Count/Goal, so Count must not be positive.
    const count = Math.max(
        Math.min(Math.trunc(invasion.Count), isInfestationOutbreak ? 0 : invasion.Goal),
        -invasion.Goal
    );
    return {
        _id: toOid2(invasion._id, buildVersion),
        Faction: invasion.Faction,
        DefenderFaction: invasion.DefenderFaction,
        Node: invasion.Node,
        Count: count,
        Goal: invasion.Goal,
        LocTag: isInfestationOutbreak
            ? regions[invasion.Node].missionType == "MT_ASSASSINATION"
                ? "/Lotus/Language/Menu/InfestedInvasionBoss"
                : "/Lotus/Language/Menu/InfestedInvasionGeneric"
            : invasion.Faction == "FC_CORPUS"
              ? "/Lotus/Language/Menu/CorpusInvasionGeneric"
              : "/Lotus/Language/Menu/GrineerInvasionGeneric",
        Completed: !!invasion.CompletedAt,
        ChainID: toOid2(invasion.ChainID ?? invasion._id, buildVersion),
        AttackerReward: attackerReward.length ? { countedItems: attackerReward } : {},
        AttackerMissionInfo: legacyMissions?.attacker ?? {
            seed: invasion.AttackerSeed,
            faction: invasion.DefenderFaction
        },
        DefenderReward: defenderReward.length ? { countedItems: defenderReward } : {},
        DefenderMissionInfo: legacyMissions?.defender ?? {
            seed: invasion.DefenderSeed,
            faction: invasion.Faction
        },
        Activation: toMongoDate2(invasion.Activation.getTime(), buildVersion)
    };
};

const getInvasionCompletion = (invasion: IInvasionDatabase): IInvasionCompletion => ({
    Faction: invasion.Faction,
    DefenderFaction: invasion.DefenderFaction,
    AttackerReward: invasion.AttackerReward,
    DefenderReward: invasion.DefenderReward
});

const completeInvasions = async (): Promise<void> => {
    for (const invasion of await Invasion.find({
        CompletedAt: { $exists: false },
        $expr: { $gte: [{ $abs: "$Count" }, "$Goal"] }
    })) {
        await Invasion.updateOne({ _id: invasion._id }, { $set: { CompletedAt: new Date() } });
        await Inventory.updateMany(
            { "QualifyingInvasions.invasionId": invasion._id },
            { $set: { "QualifyingInvasions.$.Completion": getInvasionCompletion(invasion) } }
        );
    }
};

const startInvasion = async (node: string, attacker: string, chainId?: Types.ObjectId): Promise<void> => {
    const defender = ExportRegions[node].faction as "FC_GRINEER" | "FC_CORPUS";
    const rewardFloat = Math.random();
    let attackerReward: ITypeCount | undefined;
    let defenderReward: ITypeCount;
    let isRare = false;
    if (attacker == "FC_INFESTATION") {
        // ~55% defender resource, ~18% Mutagen Mass, ~9% 2x Mutagen Mass, ~18% nav coordinate
        defenderReward = getRandomElement(
            rewardFloat < 0.547
                ? invasionRewards[defender].COMMON
                : invasionRewards.FC_INFESTATION[
                      rewardFloat < 0.729 ? "COMMON" : rewardFloat < 0.823 ? "UNCOMMON" : "RARE"
                  ]
        )!;
    } else {
        // ~6% rare blueprint, ~51% resource, ~43% weapon part
        isRare = rewardFloat < 0.061;
        const rewardTier = isRare ? "RARE" : rewardFloat < 0.575 ? "COMMON" : "UNCOMMON";
        attackerReward = getRandomElement(invasionRewards[attacker as "FC_GRINEER" | "FC_CORPUS"][rewardTier])!;
        defenderReward = getRandomElement(invasionRewards[defender][rewardTier])!;
    }
    const goalScale =
        ExportRegions[node].missionType == "MT_ASSASSINATION"
            ? 1
            : ((30 + getRandomInt(0, 20)) / 30) * (isRare ? 2 : 1); // 30000 on boss nodes, otherwise 30000-50000, doubled for rare rewards
    const now = new Date();
    const _id = new Types.ObjectId();
    const spreadHours = config.worldState?.invasionSpreadHours ?? worldStateNumberOptions.invasionSpreadHours.default;
    await Invasion.insertOne({
        _id,
        Node: node,
        Faction: attacker,
        DefenderFaction: defender,
        Count: 0,
        Goal: Math.round((config.worldState?.invasionGoal ?? worldStateNumberOptions.invasionGoal.default) * goalScale),
        AttackerReward: attackerReward ? [attackerReward] : [],
        DefenderReward: [defenderReward],
        AttackerSeed: getRandomInt(0, 1_000_000),
        DefenderSeed: getRandomInt(0, 1_000_000),
        SimulatedSide: attacker == "FC_INFESTATION" || getRandomInt(0, 1) ? -1 : 1, // Nobody fights for the Infested
        LastSimulated: now,
        Activation: now,
        ChainID: chainId ?? _id,
        SpreadAt:
            attacker == "FC_INFESTATION" && spreadHours
                ? new Date(now.getTime() + spreadHours * (0.5 + Math.random()) * unixTimesInMs.hour) // 1-3 hours on live
                : undefined
    });
};

export const updateInvasions = async (): Promise<void> => {
    const simulatedHours =
        config.worldState?.invasionSimulatedHours ?? worldStateNumberOptions.invasionSimulatedHours.default;
    const restHours = config.worldState?.invasionRestHoursOverride;
    const now = Date.now();

    for (const invasion of await Invasion.find({ CompletedAt: { $exists: false } })) {
        // Simulate the rest of the playerbase. On live, Grineer/Corpus invasions take ~36 hours, outbreaks ~10 hours and Phorid ~27 hours.
        const simulatedMs =
            simulatedHours *
            unixTimesInMs.hour *
            (invasion.Faction != "FC_INFESTATION"
                ? 1
                : ExportRegions[invasion.Node].missionType == "MT_ASSASSINATION"
                  ? 0.75
                  : 0.28);
        const elapsed = now - invasion.LastSimulated.getTime();
        const missions = simulatedMs ? (invasion.Goal * elapsed) / simulatedMs : 0;
        await Invasion.updateOne(
            { _id: invasion._id },
            { $inc: { Count: invasion.SimulatedSide * missions }, $set: { LastSimulated: new Date(now) } }
        );
    }
    await completeInvasions();

    const recent = await Invasion.find({
        $or: [{ CompletedAt: { $exists: false } }, { CompletedAt: { $gt: new Date(now - 4 * unixTimesInMs.day) } }]
    });
    const active = recent.filter(x => !x.CompletedAt);
    const busyNodes = new Set(
        recent.filter(x => !x.CompletedAt || x.CompletedAt.getTime() + unixTimesInMs.day > now).map(x => x.Node)
    );
    // Only one front per planet
    const invadedPlanets = new Set(active.map(x => ExportRegions[x.Node].systemName));

    for (const invasion of recent) {
        if (invasion.CompletedAt && !invasion.FollowedUp) {
            // Grineer/Corpus attackers that won move on to an adjacent node.
            if (invasion.Count > 0 && invasion.Faction != "FC_INFESTATION") {
                const node = getRandomElement(
                    getAdjacentInvasionNodes(invasion.Node).filter(
                        x =>
                            allInvasionNodes.includes(x) &&
                            ExportRegions[x].faction == invasion.DefenderFaction &&
                            !isInfestationOnlyInvasionNode(x) &&
                            !busyNodes.has(x)
                    )
                );
                if (node) {
                    await startInvasion(node, invasion.Faction, invasion.ChainID ?? invasion._id);
                    busyNodes.add(node);
                    invadedPlanets.add(ExportRegions[node].systemName);
                }
            }
            if (invasion.Faction != "FC_INFESTATION") {
                await ConstructionProject.updateOne(
                    { Faction: invasion.Count > 0 ? invasion.Faction : invasion.DefenderFaction },
                    {
                        $inc: {
                            Pct:
                                config.worldState?.constructionPctPerWin ??
                                worldStateNumberOptions.constructionPctPerWin.default
                        }
                    }
                );
            }
            await Invasion.updateOne({ _id: invasion._id }, { $set: { FollowedUp: true } });
        }
    }

    // Outbreaks spread to all adjacent nodes
    for (const invasion of active) {
        if (invasion.SpreadAt && invasion.SpreadAt.getTime() <= now) {
            const chainId = invasion.ChainID ?? invasion._id;
            const chainNodes = (await Invasion.find({ ChainID: chainId }, "Node")).map(x => x.Node);
            for (const node of getAdjacentInvasionNodes(invasion.Node)) {
                if (allInvasionNodes.includes(node) && !chainNodes.includes(node) && !busyNodes.has(node)) {
                    await startInvasion(node, "FC_INFESTATION", chainId);
                    busyNodes.add(node);
                }
            }
            await Invasion.updateOne({ _id: invasion._id }, { $unset: { SpreadAt: 1 } });
        }
    }

    // Each chain is a front, which rests for a while after it ended.
    const fronts = await Invasion.find(
        {
            $or: [{ CompletedAt: { $exists: false } }, { CompletedAt: { $gt: new Date(now - unixTimesInMs.day) } }]
        },
        "Faction ChainID CompletedAt"
    );
    for (const [attacker, count] of [
        ["FC_GRINEER", config.worldState?.invasionGrineerCount ?? worldStateNumberOptions.invasionGrineerCount.default],
        ["FC_CORPUS", config.worldState?.invasionCorpusCount ?? worldStateNumberOptions.invasionCorpusCount.default],
        [
            "FC_INFESTATION",
            config.worldState?.invasionOutbreakCount ?? worldStateNumberOptions.invasionOutbreakCount.default
        ]
    ] as const) {
        const chainToLast = new Map<string, IInvasionDatabase>();
        for (const invasion of fronts) {
            if (invasion.Faction == attacker) {
                const chainId = (invasion.ChainID ?? invasion._id).toString();
                const last = chainToLast.get(chainId);
                if (!last || (last.CompletedAt && (!invasion.CompletedAt || invasion.CompletedAt > last.CompletedAt))) {
                    chainToLast.set(chainId, invasion);
                }
            }
        }
        let numFronts = 0;
        for (const last of chainToLast.values()) {
            if (!last.CompletedAt) {
                ++numFronts;
                continue;
            }
            const rng = new SRng(parseInt(last._id.toString().substring(16), 16));
            const restMs =
                typeof restHours == "number"
                    ? restHours * unixTimesInMs.hour
                    : (attacker == "FC_INFESTATION" ? rng.randomInt(60, 120) : rng.randomInt(6 * 60, 18 * 60)) *
                      unixTimesInMs.minute;
            if (last.CompletedAt.getTime() + restMs > now) {
                ++numFronts;
            }
        }
        for (; numFronts < count; ++numFronts) {
            const node = getRandomElement(
                attacker == "FC_INFESTATION"
                    ? allInvasionNodes.filter(
                          x =>
                              !busyNodes.has(x) &&
                              !invadedPlanets.has(ExportRegions[x].systemName) &&
                              ExportRegions[x].missionType != "MT_ASSASSINATION" // Phorid only appears when an outbreak spreads to it
                      )
                    : invasionNodes[attacker == "FC_GRINEER" ? "FC_CORPUS" : "FC_GRINEER"].filter(
                          x =>
                              !busyNodes.has(x) &&
                              !invadedPlanets.has(ExportRegions[x].systemName) &&
                              !isInfestationOnlyInvasionNode(x)
                      )
            );
            if (!node) {
                break;
            }
            await startInvasion(node, attacker);
            busyNodes.add(node);
            invadedPlanets.add(ExportRegions[node].systemName);
        }
    }
};

export const getInvasionByOid = async (
    oid: string
): Promise<(IInvasionCompletion & { Completed: boolean }) | undefined> => {
    const arr = oid.split("fd148cb8");
    if (arr.length == 2 && arr[0].length == 8 && arr[1].length == 8) {
        return createLegacyInvasion(idToDay(oid), parseInt(arr[1], 16));
    }
    if (isValidObjectId(oid)) {
        const invasion = await Invasion.findById(oid);
        if (invasion) {
            return { ...getInvasionCompletion(invasion), Completed: !!invasion.CompletedAt };
        }
    }
    return undefined;
};

const getInvasionMissionsRequired = (faction: string, buildVersion: number): number =>
    faction != "FC_INFESTATION" && buildVersion < gameToBuildVersionInt["17.4.0"] ? 5 : 3;

export const updateQualifyingInvasions = async (
    buildVersion: number,
    inventory: Pick<
        TInventoryDatabaseDocument,
        | "accountOwnerId"
        | "QualifyingInvasions"
        | "finishInvasionsInOneMission"
        | "noDeathMarks"
        | "DeathSquadable"
        | "DeathSquadPoints"
        | "Harvestable"
        | "HarvesterPoints"
    >,
    progress: IInvasionProgressClient[]
): Promise<void> => {
    for (const clientProgress of progress) {
        const oid = fromOid(clientProgress._id);
        if (clientProgress.Delta) {
            await Invasion.updateOne(
                { _id: oid, CompletedAt: { $exists: false } },
                { $inc: { Count: Math.sign(clientProgress.Delta) } }
            );
            await completeInvasions();
        }
        const invasion = await getInvasionByOid(oid);
        const completion = invasion?.Completed ? invasion : undefined;
        if (invasion && inventory.finishInvasionsInOneMission) {
            const missionsRequired = getInvasionMissionsRequired(invasion.Faction, buildVersion);
            clientProgress.Delta *= missionsRequired;
            clientProgress.AttackerScore *= missionsRequired;
            clientProgress.DefenderScore *= missionsRequired;
        }
        const dbProgress = inventory.QualifyingInvasions.find(x => x.invasionId.equals(oid));
        if (dbProgress) {
            dbProgress.Delta += clientProgress.Delta;
            dbProgress.AttackerScore += clientProgress.AttackerScore;
            dbProgress.DefenderScore += clientProgress.DefenderScore;
            dbProgress.Completion = completion;
        } else {
            inventory.QualifyingInvasions.push({
                invasionId: new Types.ObjectId(oid),
                Delta: clientProgress.Delta,
                AttackerScore: clientProgress.AttackerScore,
                DefenderScore: clientProgress.DefenderScore,
                Completion: completion
            });
        }
        if (invasion && invasion.Faction != "FC_INFESTATION") {
            const factionSidedWith = clientProgress.AttackerScore ? invasion.Faction : invasion.DefenderFaction;
            const info = factionSidedWith != "FC_GRINEER" ? grineerDeathSquadInfo : corpusDeathSquadInfo;
            if (!inventory[info.booleanKey] && !inventory.noDeathMarks) {
                const numberKey = info.numberKey;
                inventory[numberKey] ??= 0;
                inventory[numberKey] += clientProgress.AttackerScore + clientProgress.DefenderScore;
                if (inventory[numberKey] >= 5) {
                    inventory[numberKey] = 0;
                    const isRepeatMark = inventory[info.booleanKey] !== undefined;
                    inventory[info.booleanKey] = true;
                    await createMessage(inventory.accountOwnerId, [
                        {
                            sndr: info.inboxSender,
                            msg: isRepeatMark ? info.inboxMessageRepeat : info.inboxMessage,
                            sub: info.inboxTitle,
                            icon: info.inboxIcon,
                            highPriority: true
                        }
                    ]);
                }
            }
        }
    }
};

export const payCompletedInvasions = async (
    buildVersion: number,
    inventory: TInventoryDatabaseDocument
): Promise<void> => {
    for (let i = 0; i != inventory.QualifyingInvasions.length; ) {
        const qi = inventory.QualifyingInvasions[i];
        let completion = qi.Completion;
        if (!completion) {
            const invasion = await getInvasionByOid(qi.invasionId.toString());
            if (!invasion) {
                logger.debug(`removing QualifyingInvasions entry for unknown invasion: ${qi.invasionId.toString()}`);
                inventory.QualifyingInvasions.splice(i, 1);
                continue;
            }
            if (invasion.Completed) {
                completion = invasion;
            }
        }
        if (completion) {
            let factionSidedWith: string | undefined;
            let battlePay: readonly ITypeCount[] | undefined;
            const missionsRequired = getInvasionMissionsRequired(completion.Faction, buildVersion);
            if (qi.Delta >= missionsRequired) {
                factionSidedWith = completion.Faction;
                battlePay = getInvasionReward(completion.Faction, completion.AttackerReward, buildVersion);
            } else if (qi.Delta <= -missionsRequired) {
                factionSidedWith = completion.DefenderFaction;
                battlePay = getInvasionReward(completion.DefenderFaction, completion.DefenderReward, buildVersion);
            }
            if (factionSidedWith && battlePay?.length) {
                logger.debug(`invasion pay from ${factionSidedWith}`, { battlePay });
                // Decoupling rewards from the inbox message because it may delete itself without being read
                for (const item of battlePay) {
                    await addItem(inventory, item.ItemType, item.ItemCount);
                }
                await createMessage(inventory.accountOwnerId, [
                    {
                        sndr:
                            factionSidedWith == "FC_GRINEER"
                                ? "/Lotus/Language/Menu/GrineerInvasionLeader"
                                : "/Lotus/Language/Menu/CorpusInvasionLeader",
                        msg: `/Lotus/Language/G1Quests/${factionSidedWith}_InvasionThankyouMessageBody`,
                        sub: `/Lotus/Language/G1Quests/${factionSidedWith}_InvasionThankyouMessageSubject`,
                        countedAtt: battlePay,
                        attVisualOnly: true,
                        icon:
                            factionSidedWith == "FC_GRINEER"
                                ? "/Lotus/Interface/Icons/Npcs/EliteRifleLancerAvatar.png" // Source: https://www.reddit.com/r/Warframe/comments/1aj4usx/battle_pay_worth_10_plat/, https://www.youtube.com/watch?v=XhNZ6ai6BOY
                                : "/Lotus/Interface/Icons/Npcs/CrewmanNormal.png", // My best source for this is https://www.youtube.com/watch?v=rxrCCFm73XE around 1:37
                        // TOVERIFY: highPriority?
                        endDate: new Date(Date.now() + 86400_000) // TOVERIFY: This type of inbox message seems to automatically delete itself. We'll just delete it after 24 hours, but it's not clear if this is correct.
                    }
                ]);
            }
            logger.debug(`removing QualifyingInvasions entry for completed invasion: ${qi.invasionId.toString()}`);
            inventory.QualifyingInvasions.splice(i, 1);
            continue;
        }
        ++i;
    }
};

const getInvasionReward = (faction: string, reward: ITypeCount[], buildVersion: number): ITypeCount[] =>
    reward.some(
        ({ ItemType }) =>
            (buildVersion <= gameToBuildVersionInt["19.5.3"] && ItemType.includes("/GrineerCombatKnife")) || // Sheev, added in 19.6.3
            (buildVersion < gameToBuildVersionInt["19.0.0"] && ItemType.startsWith("/Lotus/Types/Recipes/Weapons/")) || // Vandal & Wraith
            (buildVersion < gameToBuildVersionInt["17.7.1"] && ItemType.endsWith("/UtilityUnlockerBlueprint")) ||
            (buildVersion < gameToBuildVersionInt["15.5.0"] && ItemType.endsWith("/InfestedAladCoordinate"))
    )
        ? invasionRewards[faction as "FC_GRINEER" | "FC_CORPUS"].COMMON
        : reward;

const legacyInvasionTilesets = [
    "CorpusShip",
    "CorpusOutpost",
    "CorpusGasCity",
    "GrineerGalleon",
    "GrineerAsteroid",
    "GrineerSettlement"
];

const legacyWarSpecs = [
    "/Lotus/Types/Game/EnemySpecs/ExtremeInvasion",
    "/Lotus/Types/Game/EnemySpecs/ExtremeGrineerInvasion",
    "/Lotus/Types/Game/EnemySpecs/ExtremeCorpusInvasion"
];

const legacyOutbreakSpecs = {
    Corpus: [
        "/Lotus/Types/Game/CorpusInfestedMix",
        "/Lotus/Types/Game/CorpusInfestedMixB",
        "/Lotus/Types/Game/SupCorpusInfestedMix"
    ],
    Grineer: ["/Lotus/Types/Game/GrineerInfestedMix", "/Lotus/Types/Game/GrineerInfestedMixB"]
};

const legacyBoardingMissions: Record<string, { missionType: TMissionType; levelOverride: string }[]> = {
    FC_CORPUS: [
        { missionType: "MT_EXTERMINATION", levelOverride: "/Lotus/Levels/Proc/Transitional/GrineerToCorpusTorpedo" },
        { missionType: "MT_EXTERMINATION", levelOverride: "/Lotus/Levels/Proc/Transitional/GrineerToCorpusTunnel" },
        { missionType: "MT_INTEL", levelOverride: "/Lotus/Levels/Proc/Transitional/GrineerToCorpusIntel" },
        { missionType: "MT_RESCUE", levelOverride: "/Lotus/Levels/Proc/Transitional/GrineerToCorpusRescue" },
        { missionType: "MT_SABOTAGE", levelOverride: "/Lotus/Levels/Proc/Transitional/GrineerToCorpusSabotage" }
    ],
    FC_GRINEER: [
        { missionType: "MT_EXTERMINATION", levelOverride: "/Lotus/Levels/Proc/Transitional/CorpusToGrineerAsteroid" },
        { missionType: "MT_EXTERMINATION", levelOverride: "/Lotus/Levels/Proc/Transitional/CorpusToGrineerTeleport" },
        { missionType: "MT_EXTERMINATION", levelOverride: "/Lotus/Levels/Proc/Transitional/CorpusToGrineerTunnel" },
        { missionType: "MT_INTEL", levelOverride: "/Lotus/Levels/Proc/Transitional/CorpusToGrineerIntel" },
        { missionType: "MT_RESCUE", levelOverride: "/Lotus/Levels/Proc/Transitional/CorpusToGrineerRescue" },
        { missionType: "MT_SABOTAGE", levelOverride: "/Lotus/Levels/Proc/Transitional/CorpusToGrineerSabotage" }
    ]
};

const legacyOutbreakMissionTypes: TMissionType[] = [
    "MT_EXTERMINATION",
    "MT_DEFENSE",
    "MT_MOBILE_DEFENSE",
    "MT_SURVIVAL"
];

const getLegacyOutbreakMission = (
    rng: SRng,
    region: IRegion,
    regions: Record<string, IRegion>,
    tileset: string,
    tilesetFaction: "Corpus" | "Grineer",
    buildVersion: number
): Partial<IInvasionMissionInfo> => {
    if (region.missionType == "MT_ASSASSINATION") {
        return {
            missionType: "MT_ASSASSINATION",
            levelOverride: "/Lotus/Levels/Proc/Grineer/GrineerAsteroidBossInfested",
            vipAgent: "/Lotus/Types/Enemies/Infested/Vip/QuadrupedVIP"
        };
    }

    const missionType = legacyOutbreakMissionTypes.includes(region.missionType)
        ? region.missionType
        : rng.randomElement(legacyOutbreakMissionTypes)!;
    const levelOverride = [region, ...Object.values(regions)].find(
        x =>
            x.missionType == missionType &&
            x.levelOverride?.includes(`/${tileset}`) &&
            !x.levelOverride.endsWith("Simple") // Tutorial levels
    )?.levelOverride;
    if (!levelOverride) {
        return {};
    }

    const specFaction = buildVersion >= gameToBuildVersionInt["12.4.0"] ? tilesetFaction : ""; // Older versions share one spec
    const maxWaveNum = buildVersion >= gameToBuildVersionInt["15.5.0"] ? 10 : undefined;
    switch (missionType) {
        case "MT_DEFENSE":
            return {
                missionType,
                levelOverride,
                maxWaveNum,
                enemySpec: `/Lotus/Types/Game/InfestedDefense${specFaction}A`,
                vipAgent: "/Lotus/Types/Friendly/Agents/EventDefenseAgent"
            };
        case "MT_SURVIVAL":
            return {
                missionType,
                levelOverride,
                maxWaveNum,
                enemySpec: `/Lotus/Types/Game/InfestedSurvivalA${specFaction}`
            };
        case "MT_MOBILE_DEFENSE":
            return { missionType, levelOverride };
        default:
            return {};
    }
};

const getLegacyInvasionMissions = (
    invasion: IInvasionDatabase,
    regions: Record<string, IRegion>,
    buildVersion: number
): { attacker: IInvasionMissionInfo; defender: IInvasionMissionInfo } => {
    const rng = new SRng(parseInt(invasion._id.toString().substring(16), 16));
    const region = regions[invasion.Node];
    const tileset =
        legacyInvasionTilesets.find(x => region.levelOverride?.includes(x)) ??
        (invasion.DefenderFaction == "FC_CORPUS" ? "CorpusOutpost" : "GrineerGalleon");
    const tilesetFaction = tileset.startsWith("Corpus") ? "Corpus" : "Grineer";
    const isOutbreak = invasion.Faction == "FC_INFESTATION";

    let enemySpec = rng.randomElement(isOutbreak ? legacyOutbreakSpecs[tilesetFaction] : legacyWarSpecs);
    if (tileset == "GrineerSettlement" && buildVersion >= gameToBuildVersionInt["12.4.0"]) {
        enemySpec = isOutbreak
            ? "/Lotus/Types/Game/GrineerInfestedMixDesert"
            : "/Lotus/Types/Game/CorpusGrineerDesertMix";
    }

    const mission: Omit<IInvasionMissionInfo, "faction"> = {
        location: invasion.Node,
        seed: invasion.AttackerSeed,
        difficulty: 1,
        missionReward: { credits: 1000 },
        minEnemyLevel: region.minEnemyLevel + 2,
        maxEnemyLevel: region.minEnemyLevel + 7,
        missionType: "MT_EXTERMINATION",
        levelOverride: `/Lotus/Levels/Proc/${tilesetFaction}/${tileset}Exterminate`,
        enemySpec
    };
    const attacker: IInvasionMissionInfo = { ...mission, faction: invasion.DefenderFaction };
    const defender: IInvasionMissionInfo = { ...mission, faction: invasion.Faction };

    if (isOutbreak) {
        Object.assign(defender, getLegacyOutbreakMission(rng, region, regions, tileset, tilesetFaction, buildVersion));
    } else if (tileset == "CorpusShip" || tileset == "GrineerGalleon") {
        for (const side of [attacker, defender]) {
            // Before U18.5, all of these were extermination missions.
            const missions = legacyBoardingMissions[side.faction].filter(
                x => x.missionType == "MT_EXTERMINATION" || buildVersion >= gameToBuildVersionInt["18.5.0"]
            );
            Object.assign(side, rng.randomElement(missions));
        }
    }
    return { attacker, defender };
};

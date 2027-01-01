import type { RequestHandler } from "express";
import { ExportSyndicates } from "warframe-public-export-plus";
import type { ISyndicate } from "warframe-public-export-plus";
import { standingLimitBinToInventoryKey } from "../../helpers/dailyAffiliationHelpers.ts";
import { syndicateTags } from "../../services/itemDataService.ts";
import {
    accountCheatBooleans,
    accountCheatBooleansHiddenFromWebui,
    accountCheatNumbers,
    type IAccountCheats,
    type IInventoryClient
} from "../../types/inventoryTypes/inventoryTypes.ts";
import { guildCheatBooleans } from "../../types/guildTypes.ts";
import { qolConfigIntroducedIn, serverCheatBooleans, worldStateNumberOptions } from "../../services/configService.ts";
import { circuitGameModes } from "../../types/worldStateTypes.ts";
import { configAlerts } from "../../constants/configAlerts.ts";
import { lunarNewYearFlashSales } from "../../constants/flashSales.ts";
import { anniversaryDefaultYear, anniversaryEvents } from "../../constants/anniversary.ts";
import { baroRelayNodes, evilBaroDefaultYear, evilBaroEvents } from "../../constants/baro.ts";
import { constructionEventRelays } from "../../constants/constructionEvents.ts";
import { duviriMoods } from "../../constants/duviri.ts";

type TWebuiLoc = Record<string, string>;

function locAttrs(key: string, replace?: string): TWebuiLoc {
    return { "data-loc": replace === undefined ? key : `{${key}:loc:VAL=${replace}}` };
}

function itemMapAttrs(key: string, replace?: string): TWebuiLoc {
    return { "data-loc": replace === undefined ? `{${key}:itemMap}` : `{${key}:itemMap:VAL=${replace}}` };
}

function itemMapTcAttrs(key: string): TWebuiLoc {
    return locAttrs(`{${key}:itemMap:tc}`);
}

function placeholderAttrs(key: string): TWebuiLoc {
    return { "data-loc-placeholder": key };
}

function descAttrs(key: string): TWebuiLoc {
    return { "data-loc-title": `{${key}:loc}` };
}

function toDisableAttrs(value: number): TWebuiLoc {
    return { "data-loc-title": `{general_toDisable:loc:VAL=${value}}` };
}

function fromVersionAttrs(version: string): TWebuiLoc {
    return { "data-loc-title": `{general_worksFromVersion:loc:VAL=${version}}` };
}

type TWebuiUnit = "percent" | "minute" | "hour" | "day";

interface IWebuiNumberOption {
    type: "int" | "float";
    default?: number;
    min?: number;
    max?: number;
    step?: number | "any";
    unit?: TWebuiUnit;
}

// A plain "true", "false" or "null" is labelled enabled, disabled or normal.
type TWebuiEnumValue = string | { value: string; label: TWebuiLoc };

type TDbListColumn = { key: string; label?: TWebuiLoc; note?: TWebuiLoc[] } & (
    | { type: "boolean" } // if it has no label, it's shown as a checkbox before the name
    | IWebuiNumberOption
    | { type: "enum"; values?: TWebuiEnumValue[] } // if omitted, the options are in IDbListData
);

type TServerCheat = {
    key: string;
    label?: TWebuiLoc; // defaults to "worldState_<option name>"
    note?: TWebuiLoc[]; // shown as a (!) icon after the label, combined text is shown as a tooltip on hover
    sameRow?: true; // shown in the same row as the previous option
    sameGroup?: true; // toggle shown in the same wrapping row as the previous one
    groupLabel?: TWebuiLoc; // heading of the group or row that this option starts
    confirm?: string; // loc key of a question asked before saving a change or doing the action
    permission?: string; // needed to change this option
    incompatibleWith?: string[]; // keys of the options that this one can't be used together with
} & (
    | {
          type: "boolean";
          nullable?: boolean;
      }
    | {
          type: "enum";
          default: string;
          values?: TWebuiEnumValue[]; // if omitted, the WebUI fills the values from getItemLists
      }
    | IWebuiNumberOption
    | {
          type: "stringArray";
          values?: readonly string[];
      }
    | {
          type: "action";
          endpoint: string;
          query?: Record<string, string | number>;
          method?: "GET" | "POST"; // defaults to GET
          success?: string; // loc key of the toast shown when it's done, |COUNT| is replaced if the endpoint responds with { count }
          nothing?: string; // loc key of the toast shown when the endpoint responds with { count: 0 }
          debounce?: boolean;
      }
    | {
          // shown as a card of its own, items are from getItemLists[itemList]
          type: "itemList";
          itemList: string;
      }
    | {
          // shown as a card of its own, entries are stored in the database instead of the config
          type: "dbList";
          endpoint: string; // GET returns IDbListData, POST takes TDbListUpdate
          columns: TDbListColumn[]; // editable values of each entry
          fixedEntries?: true; // entries can't be added or removed
          placeholder?: TWebuiLoc; // of the name input
      }
);

const configAlertCheats = (): TServerCheat[] => {
    const cheats: TServerCheat[] = [];
    const weeklyCheats: TServerCheat[] = [];
    let group: string | undefined;
    for (const key of Object.keys(configAlerts)) {
        const match = key.match(/^([a-zA-Z]+?)(\d{4})Week(\d+)$/);
        if (!match) {
            cheats.push({ key: "worldState." + key, type: "boolean" });
            continue;
        }
        const [, event, year, week] = match;
        const isNewGroup = group != event + year;
        group = event + year;
        weeklyCheats.push({
            key: "worldState." + key,
            type: "boolean",
            label: locAttrs("worldState_week", week),
            ...(isNewGroup ? { groupLabel: locAttrs("worldState_" + event, year) } : { sameGroup: true })
        });
    }
    return [...cheats, ...weeklyCheats];
};

const relayEventCheats = (): TServerCheat[] =>
    constructionEventRelays.map((relay, i) => ({
        key: "worldState." + relay.configKey,
        type: "enum",
        default: "",
        values: [
            { value: "", label: locAttrs("normal") },
            { value: "FC_GRINEER", label: itemMapAttrs("/Lotus/Language/G1Quests/FomorianRevengeBattleName") },
            { value: "FC_CORPUS", label: itemMapAttrs("/Lotus/Language/Menu/CorpusRazorbackProject") },
            { value: "disabled", label: locAttrs("disabled") }
        ],
        label: locAttrs("worldState_relayEvent", `{${relay.VictimNode}:itemMap}`),
        ...(i % 2 == 1 ? { sameRow: true } : {})
    }));

const qolCheats: TServerCheat[] = Object.entries(qolConfigIntroducedIn).map(([key, version]) => ({
    key: "serversideQualityOfLife." + key,
    type: "enum",
    default: "null",
    values: [
        { value: "null", label: locAttrs("general_enabledFromVersion", version) },
        { value: "true", label: locAttrs("general_enabledForAllVersions") },
        { value: "false", label: locAttrs("general_disabledForAllVersions") }
    ],
    label: locAttrs("cheats_qol_" + key)
}));

const accountCheatDetails: Partial<Record<keyof IAccountCheats, Partial<TServerCheat>>> = {
    infiniteDirac: { note: [descAttrs("cheats_infiniteDiracDesc")] },
    infiniteRevives: { note: [descAttrs("cheats_infiniteRevivesDesc")] },
    polarizationDoesntResetRank: { note: [descAttrs("cheats_polarizationDoesntResetRankDesc")] },
    spoofMasteryRank: { note: [descAttrs("cheats_spoofMasteryRankDesc")] },
    guildVaultBonusSoloSquadSize: { note: [descAttrs("cheats_guildVaultBonusSoloSquadSizeDesc")] },
    guildVaultBonusProgressMultiplierOverride: {
        note: [descAttrs("cheats_guildVaultBonusProgressMultiplierOverrideDesc")]
    },
    nemesisExtraWeapon: { note: [descAttrs("cheats_nemesisExtraWeaponDesc")] }
};

const accountCheatToggles = accountCheatBooleans
    .filter(key => !accountCheatBooleansHiddenFromWebui.includes(key))
    .map(
        key =>
            ({
                key,
                type: "boolean",
                label: locAttrs("cheats_" + key),
                permission: "toggleCheat." + key,
                ...accountCheatDetails[key]
            }) as TServerCheat
    );

const guildCheats = guildCheatBooleans.map(
    (key): TServerCheat => ({
        key,
        type: "boolean",
        label: locAttrs("cheats_" + key),
        permission: "toggleCheat." + key
    })
);

const accountCheatValues = Object.entries(accountCheatNumbers).map(
    ([key, item]) =>
        ({
            key,
            type: "step" in item ? "float" : "int",
            ...item,
            label: locAttrs("cheats_" + key),
            ...accountCheatDetails[key as keyof typeof accountCheatNumbers]
        }) as TServerCheat
);

const accountCheatActions: TServerCheat[] = (
    [
        { key: "unlockAllShipFeatures", endpoint: "/custom/unlockAllShipFeatures", debounce: true },
        {
            key: "unlockAllNormalMissions",
            endpoint: "/custom/completeAllMissions",
            query: { normalOnly: 1 },
            success: "cheats_unlockAllMissions_ok",
            debounce: true
        },
        {
            key: "unlockAllMissions",
            endpoint: "/custom/completeAllMissions",
            success: "cheats_unlockAllMissions_ok",
            debounce: true
        },
        { key: "markAllAsRead", endpoint: "/custom/markAllAsRead", success: "code_succRelog", debounce: true },
        {
            key: "unlockAllScans",
            endpoint: "/custom/unlockAllScans",
            success: "cheats_unlockSuccRelog",
            debounce: true
        },
        { key: "unlockAllCapturaScenes", endpoint: "/custom/unlockAllCapturaScenes", debounce: true },
        {
            key: "unlockAllFocusSchools",
            endpoint: "/custom/unlockAllFocusSchools",
            success: "code_focusUnlocked",
            nothing: "code_focusAllUnlocked"
        },
        {
            key: "helminthUnlockAll",
            endpoint: "/api/infestedFoundry.php",
            query: { mode: "custom_unlockall" },
            method: "POST"
        },
        { key: "addMissingSubsumedAbilities", endpoint: "/custom/addMissingHelminthBlueprints", debounce: true },
        { key: "intrinsicsUnlockAll", endpoint: "/custom/unlockAllIntrinsics" },
        {
            key: "maxPlexus",
            endpoint: "/custom/maxPlexus",
            success: "code_succRankUp",
            nothing: "code_noEquipmentToRankUp",
            debounce: true
        },
        {
            key: "addMissingEquipmentMasteryPoints",
            endpoint: "/custom/addMissingEquipmentMasteryPoints",
            success: "code_succRankUp",
            nothing: "code_noEquipmentToRankUp",
            debounce: true
        },
        { key: "unlockAllJobChainBounties", endpoint: "/custom/unlockAllJobChainBounties", debounce: true },
        { key: "unlockAllSimarisResearchEntries", endpoint: "/custom/unlockAllSimarisResearchEntries", debounce: true },
        {
            key: "addMissingDangerRooms",
            endpoint: "/custom/addMissingDangerRooms",
            success: "code_succAdded",
            debounce: true
        }
    ] as const
).map(action => ({ ...action, type: "action", label: locAttrs("cheats_" + action.key) }));

interface IServerCheatCard {
    label?: TWebuiLoc;
    options: TServerCheat[];
}

const inventoryActions: IServerCheatCard = {
    label: locAttrs("general_bulkActions"),
    options: [
        {
            key: "removeIsNew",
            type: "action",
            label: locAttrs("inventory_removeIsNew"),
            endpoint: "/custom/removeIsNew",
            success: "code_succRemoved",
            debounce: true
        }
    ]
};

const serverCheats = {
    server: {
        label: locAttrs("cheats_server"),
        options: [
            ...serverCheatBooleans.map(key => ({ key, type: "boolean" as const, label: locAttrs("cheats_" + key) })),
            ...qolCheats
        ]
    },
    actions: {
        label: locAttrs("cheats_actions"),
        options: [
            {
                key: "resetIceBladeChampion",
                type: "action",
                endpoint: "/custom/resetIceBladeChampion",
                confirm: "code_resetIceBladeChampionConfirm",
                success: "code_succChange",
                debounce: true,
                label: locAttrs("worldState_resetIceBladeChampion")
            }
        ]
    },
    relaysAndVendors: {
        options: [
            { key: "worldState.tennoLiveRelay", type: "boolean" },
            { key: "worldState.baroTennoConRelay", type: "boolean" },
            { key: "worldState.baroAlwaysAvailable", type: "boolean", label: locAttrs("cheats_baroAlwaysAvailable") },
            { key: "worldState.baroFullyStocked", type: "boolean", label: locAttrs("cheats_baroFullyStocked") },
            { key: "worldState.varziaFullyStocked", type: "boolean" },
            { key: "worldState.vanguardVaultRelics", type: "boolean" },
            {
                key: "worldState.baroRelayOverride",
                type: "enum",
                default: "0",
                values: [
                    { value: "0", label: locAttrs("disabled") },
                    ...baroRelayNodes.map((node, i) => ({
                        value: String(i + 1),
                        label: itemMapAttrs(node, String(i + 1))
                    }))
                ]
            },
            {
                key: "worldState.evilBaroStage",
                type: "enum",
                default: "0",
                values: [
                    { value: "0", label: locAttrs("disabled") },
                    { value: "1", label: locAttrs("worldState_week", "1") },
                    { value: "2", label: locAttrs("worldState_week", "2") },
                    { value: "3", label: locAttrs("worldState_week", "3") },
                    { value: "4", label: locAttrs("worldState_week", "4") }
                ]
            },
            {
                key: "worldState.evilBaroYear",
                type: "enum",
                default: String(evilBaroDefaultYear),
                values: Object.keys(evilBaroEvents)
                    .reverse()
                    .map(year => ({ value: year, label: locAttrs("worldState_from_year", year) })),
                sameRow: true
            },
            { key: "worldState.darvoStockMultiplier", type: "float", ...worldStateNumberOptions.darvoStockMultiplier }
        ]
    },
    boosters: {
        options: [
            {
                key: "worldState.creditBoostMultiplier",
                type: "int",
                ...worldStateNumberOptions.creditBoostMultiplier,
                note: [fromVersionAttrs("9.5"), toDisableAttrs(0)]
            },
            {
                key: "worldState.affinityBoostMultiplier",
                type: "int",
                ...worldStateNumberOptions.affinityBoostMultiplier,
                note: [fromVersionAttrs("9.5"), toDisableAttrs(0)]
            },
            {
                key: "worldState.resourceBoostMultiplier",
                type: "int",
                ...worldStateNumberOptions.resourceBoostMultiplier,
                note: [fromVersionAttrs("10.8"), toDisableAttrs(0)]
            },
            {
                key: "worldState.resourceBoostAffectsAllPickups",
                type: "boolean",
                note: [descAttrs("worldState_resourceBoostAffectsAllPickupsDesc")],
                sameRow: true
            }
        ]
    },
    rotations: {
        options: [
            { key: "worldState.nightwaveOverride", type: "enum", default: "" },
            {
                key: "worldState.nightwaveEpisode",
                type: "int",
                ...worldStateNumberOptions.nightwaveEpisode,
                sameRow: true
            },
            {
                key: "worldState.eidolonOverride",
                type: "enum",
                default: "",
                values: [
                    { value: "", label: locAttrs("disabled") },
                    { value: "day", label: locAttrs("worldState_day") },
                    { value: "night", label: locAttrs("worldState_night") }
                ]
            },
            {
                key: "worldState.vallisOverride",
                type: "enum",
                default: "",
                values: [
                    { value: "", label: locAttrs("disabled") },
                    { value: "warm", label: itemMapAttrs("/Lotus/Language/Game/TimeOfDay_Warm") },
                    { value: "cold", label: itemMapAttrs("/Lotus/Language/Game/TimeOfDay_Cold") }
                ]
            },
            {
                key: "worldState.duviriOverride",
                type: "enum",
                default: "",
                values: [
                    { value: "", label: locAttrs("disabled") },
                    ...duviriMoods.map(({ mood, name }) => ({ value: mood, label: itemMapAttrs(name) }))
                ]
            },
            {
                key: "worldState.allTheFissures",
                type: "enum",
                default: "",
                values: [
                    { value: "", label: locAttrs("normal") },
                    { value: "normal", label: locAttrs("worldState_allAtOnceNormal") },
                    { value: "hard", label: locAttrs("worldState_allAtOnceSteelPath") }
                ],
                label: locAttrs("worldState_fissures")
            },
            { key: "worldState.varziaOverride", type: "enum", default: "" },
            {
                key: "worldState.circuitGameModes",
                type: "stringArray",
                values: circuitGameModes,
                label: locAttrs("worldState_theCircuitOverride")
            }
        ]
    },
    nightwaveExcludedChallenges: {
        options: [{ key: "worldState.nightwaveExcludedChallenges", type: "itemList", itemList: "NightwaveChallenges" }]
    },
    nightwaveWolf: {
        options: [
            {
                key: "worldState.nightwaveWolfSpawnChance",
                type: "float",
                ...worldStateNumberOptions.nightwaveWolfSpawnChance,
                unit: "percent",
                note: [descAttrs("worldState_nightwaveWolfSpawnChanceDesc")]
            },
            {
                key: "worldState.nightwaveWolfSpawnChanceBonus",
                type: "float",
                ...worldStateNumberOptions.nightwaveWolfSpawnChanceBonus,
                unit: "percent",
                note: [descAttrs("worldState_nightwaveWolfSpawnChanceBonusDesc")]
            },
            {
                key: "worldState.nightwaveWolfSpawnChanceBonusMinLevel",
                type: "int",
                ...worldStateNumberOptions.nightwaveWolfSpawnChanceBonusMinLevel,
                sameRow: true,
                note: [descAttrs("worldState_nightwaveWolfSpawnChanceBonusMinLevelDesc")]
            },
            {
                key: "worldState.nightwaveWolfFugitiveCount",
                type: "int",
                ...worldStateNumberOptions.nightwaveWolfFugitiveCount,
                note: [descAttrs("worldState_nightwaveWolfFugitiveCountDesc")]
            },
            {
                key: "worldState.nightwaveFugitiveGroupSize",
                type: "int",
                ...worldStateNumberOptions.nightwaveFugitiveGroupSize,
                sameRow: true,
                note: [descAttrs("worldState_nightwaveFugitiveGroupSizeDesc")]
            },
            {
                key: "worldState.nightwaveFugitiveSpawnInterval",
                type: "int",
                ...worldStateNumberOptions.nightwaveFugitiveSpawnInterval,
                unit: "minute",
                note: [descAttrs("worldState_nightwaveFugitiveSpawnIntervalDesc")]
            },
            {
                key: "worldState.nightwaveFugitiveMinGap",
                type: "float",
                ...worldStateNumberOptions.nightwaveFugitiveMinGap,
                unit: "minute",
                sameRow: true,
                note: [descAttrs("worldState_nightwaveFugitiveMinGapDesc")]
            },
            {
                key: "worldState.nightwaveFugitiveRewardMultiplier",
                type: "float",
                ...worldStateNumberOptions.nightwaveFugitiveRewardMultiplier,
                note: [fromVersionAttrs("25.7"), descAttrs("worldState_nightwaveFugitiveRewardMultiplierDesc")]
            }
        ]
    },
    nightwaveEmissary: {
        options: [
            {
                key: "worldState.nightwaveDevotedSpawnChance",
                type: "float",
                ...worldStateNumberOptions.nightwaveDevotedSpawnChance,
                unit: "percent",
                note: [descAttrs("worldState_nightwaveDevotedSpawnChanceDesc")]
            },
            {
                key: "worldState.nightwaveZealotRewardMultiplier",
                type: "float",
                ...worldStateNumberOptions.nightwaveZealotRewardMultiplier,
                sameRow: true,
                note: [descAttrs("worldState_nightwaveZealotRewardMultiplierDesc")]
            },
            {
                key: "worldState.nightwaveZealotSpawnInterval",
                type: "int",
                ...worldStateNumberOptions.nightwaveZealotSpawnInterval,
                unit: "minute",
                note: [descAttrs("worldState_nightwaveZealotSpawnIntervalDesc")]
            },
            {
                key: "worldState.nightwaveZealotMinGap",
                type: "float",
                ...worldStateNumberOptions.nightwaveZealotMinGap,
                unit: "minute",
                sameRow: true,
                note: [descAttrs("worldState_nightwaveZealotMinGapDesc")]
            },
            {
                key: "worldState.nightwaveInfestedInvasions",
                type: "boolean",
                note: [descAttrs("worldState_nightwaveInfestedInvasionsDesc")]
            }
        ]
    },
    nightwaveGlassmaker: {
        options: [
            {
                key: "worldState.nightwaveGlassmakerFissureInterval",
                type: "int",
                ...worldStateNumberOptions.nightwaveGlassmakerFissureInterval,
                unit: "minute",
                note: [descAttrs("worldState_nightwaveGlassmakerFissureIntervalDesc")]
            },
            {
                key: "worldState.nightwaveGlassmakerFissureMinGap",
                type: "float",
                ...worldStateNumberOptions.nightwaveGlassmakerFissureMinGap,
                unit: "minute",
                sameRow: true,
                note: [descAttrs("worldState_nightwaveGlassmakerFissureMinGapDesc")]
            },
            {
                key: "worldState.nightwaveGlassmakerTargets",
                type: "int",
                ...worldStateNumberOptions.nightwaveGlassmakerTargets,
                note: [descAttrs("worldState_nightwaveGlassmakerTargetsDesc")]
            },
            {
                key: "worldState.nightwaveGlassmakerTargetsAtLevel100",
                type: "int",
                ...worldStateNumberOptions.nightwaveGlassmakerTargetsAtLevel100,
                sameRow: true,
                note: [descAttrs("worldState_nightwaveGlassmakerTargetsAtLevel100Desc")]
            }
        ]
    },
    invasionsAndConstruction: {
        options: [
            {
                key: "worldState.invasionGrineerCount",
                type: "int",
                ...worldStateNumberOptions.invasionGrineerCount
            },
            {
                key: "worldState.invasionCorpusCount",
                type: "int",
                ...worldStateNumberOptions.invasionCorpusCount,
                sameRow: true
            },
            {
                key: "worldState.invasionOutbreakCount",
                type: "int",
                ...worldStateNumberOptions.invasionOutbreakCount,
                sameRow: true
            },
            { key: "worldState.invasionGoal", type: "int", ...worldStateNumberOptions.invasionGoal },
            {
                key: "worldState.invasionSimulatedHours",
                type: "int",
                ...worldStateNumberOptions.invasionSimulatedHours,
                unit: "hour",
                note: [toDisableAttrs(0)]
            },
            {
                key: "worldState.invasionSpreadHours",
                type: "int",
                ...worldStateNumberOptions.invasionSpreadHours,
                unit: "hour",
                note: [toDisableAttrs(0)]
            },
            {
                key: "worldState.invasionRestHoursOverride",
                type: "int",
                ...worldStateNumberOptions.invasionRestHoursOverride,
                unit: "hour"
            },
            {
                key: "worldState.constructionPctPerDay",
                type: "float",
                ...worldStateNumberOptions.constructionPctPerDay,
                unit: "percent"
            },
            {
                key: "worldState.constructionPctPerWin",
                type: "float",
                ...worldStateNumberOptions.constructionPctPerWin,
                unit: "percent",
                sameRow: true
            },
            ...relayEventCheats(),
            {
                key: "worldState.constructionEventMissions",
                type: "int",
                ...worldStateNumberOptions.constructionEventMissions
            },
            {
                key: "worldState.constructionEventDays",
                type: "int",
                ...worldStateNumberOptions.constructionEventDays,
                unit: "day",
                sameRow: true
            }
        ]
    },
    alerts: {
        options: [
            { key: "worldState.qtccAlerts", type: "boolean" },
            ...configAlertCheats(),
            {
                key: "worldState.classicAlerts",
                type: "enum",
                default: "null",
                values: [
                    { value: "null", label: locAttrs("worldState_classicAlertsUpTo") },
                    { value: "true", label: locAttrs("worldState_classicAlertsOnAllVersions") },
                    "false"
                ]
            }
        ]
    },
    events: {
        options: [
            { key: "unfaithfulBugFixes.useAnniversaryTagForOldGoals", type: "boolean" },
            {
                key: "worldState.bloodOfPerita",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/TauPrequel/TauPrequelFinal/TauPrequelEventAlertTitle")
            },
            {
                key: "worldState.scarletSpear",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/G1Quests/FlotillaOperation")
            },
            {
                key: "worldState.orphixVenom",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/Events/MechSurvivalName"),
                incompatibleWith: [
                    "worldState.galleonOfGhouls",
                    "worldState.wolfHunt",
                    "worldState.proxyRebellion",
                    "worldState.anniversary"
                ]
            },
            {
                key: "worldState.pyrusProject",
                type: "boolean",
                label: itemMapTcAttrs("/Lotus/Language/RelayReconstruction/RelayTitle")
            },
            {
                key: "worldState.longShadow",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/G1Quests/ProjectNightwatchTacAlertTitle"),
                incompatibleWith: ["worldState.anniversary"]
            },
            {
                key: "worldState.hostileMergers",
                type: "boolean",
                label: itemMapTcAttrs("/Lotus/Language/Events/AmalgamEventName")
            },
            {
                key: "worldState.hallowedFlame",
                type: "boolean",
                label: itemMapTcAttrs("/Lotus/Language/Events/TacAlertHalloweenLantern"),
                incompatibleWith: [
                    "worldState.hallowedNightmares",
                    "worldState.dogDaysOverride",
                    "worldState.anniversary"
                ]
            },
            {
                key: "worldState.snowdayShowdown",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/G1Quests/TacAlertSnowballFightTitle")
            },
            {
                key: "worldState.breedingGrounds",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/G1Quests/InfestedCorpusHiveEventName")
            },
            {
                key: "worldState.wolfHunt",
                type: "enum",
                default: "null",
                values: [
                    { value: "null", label: locAttrs("disabled") },
                    { value: "1", label: locAttrs("worldState_from_year", "2025") },
                    { value: "0", label: locAttrs("worldState_from_year", "2019") }
                ],
                label: itemMapAttrs("/Lotus/Language/Alerts/WolfAlert"),
                incompatibleWith: ["worldState.galleonOfGhouls", "worldState.orphixVenom", "worldState.anniversary"]
            },
            {
                key: "worldState.hallowedNightmares",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/G1Quests/TacAlertHalloweenTitle"),
                incompatibleWith: ["worldState.hallowedFlame", "worldState.dogDaysOverride", "worldState.anniversary"]
            },
            {
                key: "worldState.hallowedNightmaresRewardsOverride",
                type: "enum",
                default: "0",
                values: [
                    { value: "3", label: locAttrs("worldState_from_year", "2026") },
                    { value: "2", label: locAttrs("worldState_from_year", "2018") },
                    { value: "1", label: locAttrs("worldState_from_year", "2016") },
                    { value: "0", label: locAttrs("worldState_from_year", "2015") }
                ],
                label: locAttrs("worldState_hallowedNightmaresRewards"),
                sameRow: true
            },
            {
                key: "worldState.naberusNightsOverride",
                type: "boolean",
                nullable: true,
                label: itemMapAttrs("/Lotus/Language/Events/HalloweenNaberusName")
            },
            {
                key: "worldState.proxyRebellion",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/Alerts/TacAlertProxyRebellion"),
                incompatibleWith: ["worldState.anniversary", "worldState.orphixVenom"]
            },
            {
                key: "worldState.proxyRebellionRewardsOverride",
                type: "enum",
                default: "0",
                values: [
                    { value: "0", label: locAttrs("worldState_from_year", "2019") },
                    { value: "1", label: locAttrs("worldState_from_year", "2018") }
                ],
                label: locAttrs("worldState_proxyRebellionRewards"),
                sameRow: true
            },
            {
                key: "worldState.galleonOfGhouls",
                type: "enum",
                default: "0",
                values: [
                    { value: "0", label: locAttrs("disabled") },
                    { value: "1", label: locAttrs("worldState_we1") },
                    { value: "2", label: locAttrs("worldState_we2") },
                    { value: "3", label: locAttrs("worldState_we3") }
                ],
                label: itemMapAttrs("/Lotus/Language/Events/GalleonRobberyEventMissionTitle"),
                incompatibleWith: ["worldState.wolfHunt", "worldState.anniversary", "worldState.orphixVenom"]
            },
            {
                key: "worldState.anniversary",
                type: "enum",
                default: "null",
                values: [
                    { value: "null", label: locAttrs("disabled") },
                    ...anniversaryEvents[anniversaryDefaultYear].weeks.map((_, i) => ({
                        value: String(i),
                        label: locAttrs("worldState_week", String(i + 1))
                    }))
                ],
                incompatibleWith: [
                    "worldState.wolfHunt",
                    "worldState.galleonOfGhouls",
                    "worldState.hallowedNightmares",
                    "worldState.hallowedFlame",
                    "worldState.dogDaysOverride",
                    "worldState.proxyRebellion",
                    "worldState.longShadow",
                    "worldState.orphixVenom"
                ]
            },
            {
                key: "worldState.anniversaryYear",
                type: "enum",
                default: String(anniversaryDefaultYear),
                values: Object.keys(anniversaryEvents)
                    .reverse()
                    .map(year => ({ value: year, label: locAttrs("worldState_from_year", year) })),
                sameRow: true
            },
            {
                key: "worldState.ghoulEmergenceOverride",
                type: "boolean",
                nullable: true,
                label: itemMapTcAttrs("/Lotus/Language/GameModes/RecurringGhoulAlert")
            },
            {
                key: "worldState.plagueStarOverride",
                type: "boolean",
                nullable: true,
                label: itemMapTcAttrs("/Lotus/Language/InfestedPlainsEvent/InfestedPlainsBountyName")
            },
            {
                key: "worldState.starDaysOverride",
                type: "boolean",
                nullable: true,
                label: itemMapAttrs("/Lotus/Language/Events/ValentinesFortunaName")
            },
            {
                key: "worldState.saintPatrickOverride",
                type: "boolean",
                nullable: true,
                label: locAttrs("worldState_saintPatrick")
            },
            { key: "worldState.xmasOverride", type: "boolean", nullable: true, label: locAttrs("worldState_xmas") },
            { key: "worldState.prideOverride", type: "boolean", nullable: true },
            {
                key: "worldState.lunarNewYear",
                type: "enum",
                default: "null",
                values: [
                    { value: "null", label: locAttrs("disabled") },
                    { value: "all", label: locAttrs("worldState_allAtOnce") },
                    ...Object.keys(lunarNewYearFlashSales).map(year => ({
                        value: year,
                        label: locAttrs(
                            "worldState_lunarNewYearEntry",
                            `${year}|ANIMAL={worldState_lunarNewYearAnimal${((parseInt(year) - 4) % 12) + 1}:loc}`
                        )
                    }))
                ],
                label: itemMapAttrs("/Lotus/Language/Store/LunarNewYearSearchTag")
            },
            {
                key: "worldState.dogDaysOverride",
                type: "boolean",
                nullable: true,
                label: itemMapAttrs("/Lotus/Language/Alerts/TacAlertWaterFight"),
                incompatibleWith: [
                    "worldState.hallowedFlame",
                    "worldState.hallowedNightmares",
                    "worldState.anniversary"
                ]
            },
            {
                key: "worldState.dogDaysRewardsOverride",
                type: "enum",
                default: "null",
                values: [
                    "null",
                    { value: "4", label: locAttrs("worldState_from_year", "2026") },
                    { value: "3", label: locAttrs("worldState_from_year", "2025") },
                    { value: "2", label: locAttrs("worldState_from_year", "2024") },
                    { value: "1", label: locAttrs("worldState_from_year", "2023") },
                    { value: "0", label: locAttrs("worldState_pre_year", "2023") }
                ],
                label: locAttrs("worldState_dogDaysRewards"),
                sameRow: true
            },
            {
                key: "worldState.operationAtramentum",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/Shadowgrapher/ShadowgrapherEventName")
            },
            {
                key: "worldState.operationAtramentumProgressOverride",
                type: "int",
                ...worldStateNumberOptions.operationAtramentumProgressOverride,
                sameRow: true
            },
            {
                key: "worldState.bellyOfTheBeast",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/JadeShadows/EventAlertTitle")
            },
            {
                key: "worldState.bellyOfTheBeastProgressOverride",
                type: "int",
                ...worldStateNumberOptions.bellyOfTheBeastProgressOverride,
                sameRow: true
            },
            { key: "worldState.eightClaw", type: "boolean", label: itemMapAttrs("/Lotus/Language/Isleweaver/Event") },
            {
                key: "worldState.eightClawProgressOverride",
                type: "int",
                ...worldStateNumberOptions.eightClawProgressOverride,
                sameRow: true
            },
            {
                key: "worldState.thermiaFracturesOverride",
                type: "boolean",
                nullable: true,
                label: itemMapTcAttrs("/Lotus/Language/G1Quests/HeatFissuresEventName")
            },
            {
                key: "worldState.thermiaFracturesProgressOverride",
                type: "int",
                ...worldStateNumberOptions.thermiaFracturesProgressOverride,
                sameRow: true
            },
            {
                key: "worldState.epochOperationTaubound",
                type: "boolean",
                label: itemMapAttrs("/Lotus/Language/TauPrologue/RoadToTauEventName")
            },
            {
                key: "worldState.epochOperationTauboundProgressOverride",
                type: "int",
                ...worldStateNumberOptions.epochOperationTauboundProgressOverride,
                sameRow: true
            },
            {
                key: "worldState.communitySynthesisTarget",
                type: "int",
                ...worldStateNumberOptions.communitySynthesisTarget,
                note: [toDisableAttrs(0)]
            },
            {
                key: "worldState.communitySynthesisProgress",
                type: "float",
                ...worldStateNumberOptions.communitySynthesisProgress
            }
        ]
    },
    featuredGuilds: {
        label: itemMapAttrs("/Lotus/Language/Dojo/FeaturedDojo"),
        options: [
            {
                key: "featuredGuilds",
                type: "dbList",
                endpoint: "/custom/featuredGuilds",
                placeholder: placeholderAttrs("worldState_featuredDojoClanName"),
                columns: [
                    {
                        key: "icon",
                        type: "enum",
                        values: [
                            { value: "0", label: locAttrs("worldState_featuredDojoIcon_default") },
                            { value: "1", label: locAttrs("worldState_featuredDojoIcon_bestNew") },
                            { value: "2", label: locAttrs("worldState_featuredDojoIcon_allStar") },
                            {
                                value: "3",
                                label: itemMapAttrs("/Lotus/Language/Menu/Options_Controls_ControllerIconSet_TennoCon")
                            },
                            {
                                value: "4",
                                label: itemMapAttrs(
                                    "/Lotus/Language/EntratiLab/EntratiGeneral/EntratiEventTrophyTierTwo"
                                )
                            },
                            {
                                value: "5",
                                label: itemMapAttrs(
                                    "/Lotus/Language/EntratiLab/EntratiGeneral/EntratiEventTrophyTierThree"
                                )
                            },
                            {
                                value: "6",
                                label: itemMapAttrs(
                                    "/Lotus/Language/EntratiLab/EntratiGeneral/EntratiEventTrophyTierFour"
                                )
                            },
                            { value: "7", label: locAttrs("worldState_featuredDojoIcon_qtcc") },
                            { value: "8", label: locAttrs("worldState_featuredDojoIcon_qtccArthur") }
                        ]
                    }
                ]
            }
        ]
    }
} satisfies Record<string, IServerCheatCard>;

const serverCheatsLayout: (keyof typeof serverCheats)[][] = [
    [
        "server",
        "actions",
        "relaysAndVendors",
        "boosters",
        "rotations",
        "nightwaveExcludedChallenges",
        "nightwaveWolf",
        "nightwaveEmissary",
        "nightwaveGlassmaker"
    ],
    ["alerts", "events", "invasionsAndConstruction", "featuredGuilds"]
];

for (const name of Object.keys(serverCheats)) {
    if (serverCheatsLayout.flat().filter(x => x == name).length != 1) {
        throw new Error(`server cheats card ${name} must be in serverCheatsLayout exactly once`);
    }
}

const supportedSyndicates = Object.entries(ExportSyndicates)
    .filter(([, syndicate]) => !["STANDING_LIMIT_BIN_KAHL", "STANDING_LIMIT_BIN_PVP"].includes(syndicate.dailyLimitBin))
    .map(([tag]) => tag);

const syndicateBinOrder = [
    ...Object.keys(standingLimitBinToInventoryKey).filter(bin => bin != "STANDING_LIMIT_BIN_KAHL"),
    "STANDING_LIMIT_BIN_NONE"
];

const syndicateBinLabels: Partial<Record<string, string>> = {
    STANDING_LIMIT_BIN_NORMAL: "syndicates_dailyLimitBin_normal",
    STANDING_LIMIT_BIN_NONE: "syndicates_dailyLimitBin_none"
};

interface IWebuiSyndicateBin {
    bin: string;
    label?: string;
    syndicates: string[];
    nightwave?: true;
}

const syndicateBins: IWebuiSyndicateBin[] = syndicateBinOrder.flatMap(bin => {
    const tags = syndicateTags.filter(
        tag => ((ExportSyndicates[tag] as ISyndicate | undefined)?.dailyLimitBin ?? "STANDING_LIMIT_BIN_NONE") == bin
    );
    return [false, true]
        .map(nightwave => ({
            bin,
            label: syndicateBinLabels[bin],
            syndicates: tags.filter(tag => tag.startsWith("RadioLegion") == nightwave),
            nightwave: nightwave || undefined
        }))
        .filter(group => group.syndicates.length != 0);
});

const getCheatLabel = (cheat: TServerCheat): TWebuiLoc =>
    cheat.label ?? locAttrs("worldState_" + cheat.key.split(".")[1]);

const joinNotes = (notes: string[]): TWebuiLoc | undefined =>
    notes.length ? { "data-loc-title": notes.join("{general_noteSeparator:loc}") } : undefined;

const getNoteTexts = (note?: TWebuiLoc[]): string[] => note?.map(x => x["data-loc-title"]) ?? [];

type TWebuiCheat = Omit<TServerCheat, "note" | "incompatibleWith"> & { note?: TWebuiLoc };

const cheatsByKey = new Map(
    [
        ...accountCheatToggles,
        ...accountCheatValues,
        ...accountCheatActions,
        ...guildCheats,
        ...Object.values(serverCheats).flatMap((card: IServerCheatCard) => card.options)
    ].map(cheat => [cheat.key, cheat])
);

const toWebuiCheat = ({ incompatibleWith, note, ...rest }: TServerCheat): TWebuiCheat => {
    const notes = getNoteTexts(note);
    if (incompatibleWith) {
        const labels = incompatibleWith.map(key => {
            const label = getCheatLabel(cheatsByKey.get(key)!)["data-loc"];
            return label.startsWith("{") ? label.replace(":itemMap}", ":itemMap:tc}") : `{${label}:loc}`;
        });
        notes.push(`{worldState_incompatibleWith:loc:VAL=${labels.join("{general_listSeparator:loc}")}}`);
    }
    return {
        ...rest,
        ...("columns" in rest && {
            columns: rest.columns.map(x => ({ ...x, note: joinNotes(getNoteTexts(x.note)) }))
        }),
        label: getCheatLabel(rest),
        note: joinNotes(notes)
    };
};

interface IWebuiCard extends Omit<IServerCheatCard, "options"> {
    options: TWebuiCheat[];
}

interface IWebuiServerCheatCard extends IWebuiCard {
    column: number;
}

const toWebuiCard = (card: IServerCheatCard): IWebuiCard => ({ ...card, options: card.options.map(toWebuiCheat) });

const toWebuiServerCheats = (): Record<string, IWebuiServerCheatCard> =>
    Object.fromEntries(
        serverCheatsLayout.flatMap((names, column) =>
            names.map(name => [name, { ...toWebuiCard(serverCheats[name]), column }])
        )
    );

interface IWebuiCurrency {
    currency: string;
    label: TWebuiLoc;
    permission: string;
    amount: number; // prefilled in the input
}

interface IWebuiModularItem {
    items: string[]; // its parts are chosen when adding one of these
    variants?: Record<string, string[]>; // other items made of such parts, and which parts turn the added item into them
    parts: string[];
}

interface IWebuiInventoryCategory {
    category: keyof IInventoryClient;
    isWeapon?: boolean; // these need half as much XP and use Orokin Catalysts instead of Reactors
    hasCount?: boolean;
    modularItems?: IWebuiModularItem[];
    singleItem?: boolean; // there's nothing to choose but the parts of the only item
}

interface IWebuiData {
    accountCheats: {
        booleans: TWebuiCheat[];
        numbers: TWebuiCheat[];
        supportedSyndicates: string[];
        actions: TWebuiCheat[];
    };
    guildCheats: TWebuiCheat[];
    serverCheats: Record<string, IWebuiServerCheatCard>;
    syndicateBins: IWebuiSyndicateBin[];
    currencies: IWebuiCurrency[];
    inventoryCategories: IWebuiInventoryCategory[];
    inventoryActions: IWebuiCard;
    uniqueCategories: string[]; // items in these can only be added once
}

export const getWebuiDataController: RequestHandler = (_req, res) => {
    const data: IWebuiData = {
        accountCheats: {
            booleans: accountCheatToggles.map(toWebuiCheat),
            numbers: accountCheatValues.map(toWebuiCheat),
            supportedSyndicates,
            actions: accountCheatActions.map(toWebuiCheat)
        },
        guildCheats: guildCheats.map(toWebuiCheat),
        serverCheats: toWebuiServerCheats(),
        syndicateBins,
        currencies: [
            {
                currency: "RegularCredits",
                label: itemMapAttrs("/Lotus/Language/Menu/Store_BuyWithCredits"),
                permission: "addCredits",
                amount: 1000000
            },
            {
                currency: "PremiumCredits",
                label: itemMapAttrs("/Lotus/Language/Dojo/TradeTypePlatinum"),
                permission: "addPlatinum",
                amount: 100
            },
            {
                currency: "PrimeTokens",
                label: itemMapAttrs("/Lotus/Language/PrimeStore/Store_PrimeTokens"),
                permission: "addRegalAya",
                amount: 1
            },
            {
                currency: "FusionPoints",
                label: itemMapAttrs("/Lotus/Language/Items/FusionBundle"),
                permission: "addEndo",
                amount: 1000
            },
            {
                currency: "CrewShipFusionPoints",
                label: locAttrs("{/Lotus/Language/Menu/CrewShipFusionPointsName:itemMap:norm}"),
                permission: "addDirac",
                amount: 1000
            }
        ],
        inventoryCategories: [
            { category: "Suits" },
            {
                category: "LongGuns",
                isWeapon: true,
                modularItems: [
                    {
                        items: ["/Lotus/Weapons/SolarisUnited/Primary/LotusModularPrimary"],
                        variants: {
                            "/Lotus/Weapons/SolarisUnited/Primary/LotusModularPrimaryBeam": [
                                "/Lotus/Weapons/SolarisUnited/Secondary/SUModularSecondarySet1/Barrel/SUModularSecondaryBarrelDPart",
                                "/Lotus/Weapons/Infested/Pistols/InfKitGun/Barrels/InfBarrelBeam/InfModularBarrelBeamPart"
                            ],
                            "/Lotus/Weapons/SolarisUnited/Primary/LotusModularPrimaryLauncher": [],
                            "/Lotus/Weapons/SolarisUnited/Primary/LotusModularPrimaryShotgun": [
                                "/Lotus/Weapons/SolarisUnited/Secondary/SUModularSecondarySet1/Barrel/SUModularSecondaryBarrelAPart",
                                "/Lotus/Weapons/Infested/Pistols/InfKitGun/Barrels/InfBarrelEgg/InfModularBarrelEggPart"
                            ],
                            "/Lotus/Weapons/SolarisUnited/Primary/LotusModularPrimarySniper": []
                        },
                        parts: ["GUN_BARREL", "GUN_PRIMARY_HANDLE", "GUN_CLIP"]
                    }
                ]
            },
            {
                category: "Pistols",
                isWeapon: true,
                modularItems: [
                    {
                        items: ["/Lotus/Weapons/SolarisUnited/Secondary/LotusModularSecondary"],
                        variants: {
                            "/Lotus/Weapons/SolarisUnited/Secondary/LotusModularSecondaryBeam": [
                                "/Lotus/Weapons/SolarisUnited/Secondary/SUModularSecondarySet1/Barrel/SUModularSecondaryBarrelDPart",
                                "/Lotus/Weapons/Infested/Pistols/InfKitGun/Barrels/InfBarrelBeam/InfModularBarrelBeamPart"
                            ],
                            "/Lotus/Weapons/SolarisUnited/Secondary/LotusModularSecondaryShotgun": [
                                "/Lotus/Weapons/SolarisUnited/Secondary/SUModularSecondarySet1/Barrel/SUModularSecondaryBarrelAPart",
                                "/Lotus/Weapons/Infested/Pistols/InfKitGun/Barrels/InfBarrelEgg/InfModularBarrelEggPart"
                            ]
                        },
                        parts: ["GUN_BARREL", "GUN_SECONDARY_HANDLE", "GUN_CLIP"]
                    }
                ]
            },
            {
                category: "Melee",
                isWeapon: true,
                modularItems: [
                    {
                        items: ["/Lotus/Weapons/Ostron/Melee/LotusModularWeapon"],
                        parts: ["BLADE", "HILT", "HILT_WEIGHT"]
                    }
                ]
            },
            { category: "SpaceSuits" },
            { category: "SpaceGuns", isWeapon: true },
            { category: "SpaceMelee", isWeapon: true },
            { category: "MechSuits" },
            { category: "Sentinels" },
            {
                category: "MoaPets",
                modularItems: [
                    {
                        items: ["/Lotus/Types/Friendly/Pets/MoaPets/MoaPetPowerSuit"],
                        parts: ["MOA_ENGINE", "MOA_PAYLOAD", "MOA_HEAD", "MOA_LEG"]
                    },
                    {
                        items: ["/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetPowerSuit"],
                        variants: {
                            "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetAPowerSuit": [
                                "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetParts/ZanukaPetPartHeadA"
                            ],
                            "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetBPowerSuit": [
                                "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetParts/ZanukaPetPartHeadB"
                            ],
                            "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetCPowerSuit": [
                                "/Lotus/Types/Friendly/Pets/ZanukaPets/ZanukaPetParts/ZanukaPetPartHeadC"
                            ]
                        },
                        parts: ["ZANUKA_BODY", "ZANUKA_HEAD", "ZANUKA_LEG", "ZANUKA_TAIL"]
                    }
                ]
            },
            {
                category: "KubrowPets",
                modularItems: [
                    {
                        items: [
                            "/Lotus/Types/Friendly/Pets/CreaturePets/VulpineInfestedCatbrowPetPowerSuit",
                            "/Lotus/Types/Friendly/Pets/CreaturePets/HornedInfestedCatbrowPetPowerSuit",
                            "/Lotus/Types/Friendly/Pets/CreaturePets/ArmoredInfestedCatbrowPetPowerSuit"
                        ],
                        parts: ["CATBROW_ANTIGEN", "CATBROW_MUTAGEN"]
                    },
                    {
                        items: [
                            "/Lotus/Types/Friendly/Pets/CreaturePets/VizierPredatorKubrowPetPowerSuit",
                            "/Lotus/Types/Friendly/Pets/CreaturePets/PharaohPredatorKubrowPetPowerSuit",
                            "/Lotus/Types/Friendly/Pets/CreaturePets/MedjayPredatorKubrowPetPowerSuit"
                        ],
                        parts: ["KUBROW_ANTIGEN", "KUBROW_MUTAGEN"]
                    }
                ]
            },
            { category: "SentinelWeapons", isWeapon: true },
            {
                category: "OperatorAmps",
                isWeapon: true,
                modularItems: [
                    {
                        items: ["/Lotus/Weapons/Sentients/OperatorAmplifiers/OperatorAmpWeapon"],
                        variants: {
                            "/Lotus/Weapons/Sentients/OperatorAmplifiers/SentTrainingAmplifier/OperatorTrainingAmpWeapon":
                                []
                        },
                        parts: ["AMP_OCULUS", "AMP_CORE", "AMP_BRACE"]
                    }
                ]
            },
            {
                category: "Hoverboards",
                singleItem: true,
                modularItems: [
                    {
                        items: ["/Lotus/Types/Vehicles/Hoverboard/HoverboardSuit"],
                        parts: ["HB_DECK", "HB_ENGINE", "HB_FRONT", "HB_JET"]
                    }
                ]
            },
            { category: "QuestKeys" },
            { category: "EvolutionProgress" },
            { category: "Boosters" },
            { category: "FlavourItems" },
            { category: "ShipDecorations", hasCount: true },
            { category: "WeaponSkins" },
            { category: "Ships" }
        ],
        inventoryActions: toWebuiCard(inventoryActions),
        uniqueCategories: [
            "QuestKeys",
            "EvolutionProgress",
            "FlavourItems",
            "WeaponSkins",
            "Ships",
            "TechProjects",
            "VaultDecoRecipes"
        ]
    };
    res.json(data);
};

import type { Types } from "mongoose";
import type {
    IOid,
    IMongoDate,
    IOidWithLegacySupport,
    ITypeCount,
    IMongoDateWithLegacySupport
} from "../commonTypes.ts";
import type {
    IColor,
    IItemConfig,
    IOperatorConfigClient,
    IOperatorConfigDatabase,
    ITennoOperatorDatabase,
    IFlavourItem,
    ILotusCustomization,
    IShipCustomization
} from "./commonInventoryTypes.ts";
import type { IFingerprintStat } from "../../helpers/rivenHelper.ts";
import type { TDailyAffiliationKey } from "../../helpers/dailyAffiliationHelpers.ts";
import type { IOrbiterClient } from "../personalRoomsTypes.ts";
import type { ICountedStoreItem } from "warframe-public-export-plus";
import type {
    IEquipmentClient,
    IEquipmentDatabase,
    IEquipmentSelectionClient,
    IEquipmentSelectionDatabase,
    IKubrowPetDatabase,
    ITraits
} from "../equipmentTypes.ts";
import type { ILoadoutConfigClientLegacy, ILoadOutPresets } from "../saveLoadoutTypes.ts";
import type { CalendarSeasonType } from "../worldStateTypes.ts";
import type { IPendingTradeClient } from "../tradingTypes.ts";

type InventoryDatabaseEquipment = {
    KubrowPets: IKubrowPetDatabase[];
} & {
    [_ in TEquipmentKey]: IEquipmentDatabase[];
};

// Fields specific to SNS
export const accountCheatBooleans = [
    "skipAllDialogue",
    "skipAllPopups",
    "dontSubtractPurchaseCreditCost",
    "dontSubtractPurchasePlatinumCost",
    "dontSubtractRushPlatinumCost",
    "dontSubtractPurchaseItemCost",
    "dontSubtractPurchaseStandingCost",
    "dontSubtractKuvaForRivens",
    "dontSubtractVoidTraces",
    "dontSubtractConsumables",
    "dontSubtractKeys",
    "finishInvasionsInOneMission",
    "guildVaultBonusAlwaysDoubled",
    "infiniteCredits",
    "infinitePlatinum",
    "infiniteEndo",
    "infiniteDirac",
    "infiniteRegalAya",
    "infiniteRevives",
    "infiniteTrades",
    "infiniteGifts",
    "infiniteHelminthMaterials",
    "universalPolarityEverywhere",
    "unlockDoubleCapacityPotatoesEverywhere",
    "unlockExilusEverywhere",
    "unlockArcanesEverywhere",
    "polarizationDoesntResetRank",
    "alertsRepeatable",
    "syndicateMissionsRepeatable",
    "instantFinishRivenChallenge",
    "noDailyStandingLimits",
    "noDailyFocusLimit",
    "noArgonCrystalDecay",
    "noMasteryRankUpCooldown",
    "noVendorPurchaseLimits",
    "noNodeEntryFees",
    "noDeathMarks",
    "noNemesis",
    "noKimCooldowns",
    "noBlessingCooldown",
    "claimingBlueprintRefundsIngredients",
    "instantResourceExtractorDrones",
    "noResourceExtractorDronesDamage",
    "missionsCanGiveAllRelics",
    "exceptionalRelicsAlwaysGiveBronzeReward",
    "flawlessRelicsAlwaysGiveSilverReward",
    "radiantRelicsAlwaysGiveGoldReward",
    "disableDailyTribute",
    "incrementDailyTributeBy50",
    "tradesDontTouchInventory" // API-only cheat for bot developers
] as const;
export const accountCheatBooleansHiddenFromWebui: readonly (typeof accountCheatBooleans)[number][] = [
    "tradesDontTouchInventory"
];
export const accountCheatNumbers = {
    nemesisHenchmenKillsMultiplierGrineer: { min: 0, max: 65535, default: 1, step: "any" },
    nemesisHenchmenKillsMultiplierCorpus: { min: 0, max: 65535, default: 1, step: "any" },
    nemesisAntivirusGainMultiplier: { min: 0, max: 65535, default: 1, step: "any" },
    nemesisHintProgressMultiplierGrineer: { min: 0, max: 65535, default: 1, step: "any" },
    nemesisHintProgressMultiplierCorpus: { min: 0, max: 65535, default: 1, step: "any" },
    nemesisExtraWeapon: { min: 0, max: 65535, default: 0 },
    spoofMasteryRank: { min: -1, max: 65535, default: -1 },
    dailyTributeRewardMultiplier: { min: 1, max: 1000000, default: 1, step: "any" },
    relicRewardItemCountMultiplier: { min: 1, max: 1000000, default: 1 },
    relicPlatinumBonusCommon: { min: 0, max: 1000000, default: 0 },
    relicPlatinumBonusUncommon: { min: 0, max: 1000000, default: 0 },
    relicPlatinumBonusRare: { min: 0, max: 1000000, default: 0 },
    teralystCapturePlatinumBonus: { min: 0, max: 1000000, default: 0 },
    gantulystCapturePlatinumBonus: { min: 0, max: 1000000, default: 0 },
    hydrolystCapturePlatinumBonus: { min: 0, max: 1000000, default: 0 },
    nightwaveStandingMultiplier: { min: 1, max: 1000000, default: 1, step: "any" },
    guildVaultBonusSoloSquadSize: { min: 0, max: 4, default: 0 },
    guildVaultBonusProgressMultiplierOverride: { min: 0, max: 1000000, default: 3, step: "any" }
} as const;

export type TAccountCheatBooleanKey = (typeof accountCheatBooleans)[number];
type TAccountCheatNumberKey = keyof typeof accountCheatNumbers;

type IAccountCheatBooleans = {
    [_ in TAccountCheatBooleanKey]: boolean | undefined;
};
type IAccountCheatNumbers = {
    [_ in TAccountCheatNumberKey]: number | undefined;
};

export interface IAccountCheats extends IAccountCheatBooleans, IAccountCheatNumbers {}

export interface IInventoryDatabase
    extends
        Omit<
            IInventoryClient,
            | "TrainingDate"
            | "LoadOutPresets"
            | "Mailbox"
            | "GuildId"
            | "PendingRecipes"
            | "Created"
            | "QuestKeys"
            | "BlessingCooldown"
            | "Ships"
            | "WeaponSkins"
            | "Upgrades"
            | "CrewShipWeaponSkins"
            | "CrewShipSalvagedWeaponSkins"
            | "AdultOperatorLoadOuts"
            | "OperatorLoadOuts"
            | "TennoOperator"
            | "KahlLoadOuts"
            | "InfestedFoundry"
            | "DialogueHistory"
            | "KubrowPetEggs"
            | "KubrowPetPrints"
            | "PendingCoupon"
            | "Drones"
            | "RecentVendorPurchases"
            | "NextRefill"
            | "Nemesis"
            | "NemesisHistory"
            | "LastNemesisAllySpawnTime"
            | "EntratiVaultCountResetDate"
            | "BrandedSuits"
            | "LockedWeaponGroup"
            | "PersonalTechProjects"
            | "LastSortieReward"
            | "LastLiteSortieReward"
            | "CrewMembers"
            | "QualifyingInvasions"
            | "LastInventorySync"
            | "EndlessXP"
            | "DescentRewards"
            | "PersonalGoalProgress"
            | "CurrentLoadOutIds"
            | "FocusLoadouts"
            | "ChallengeInstanceStates"
            | "PeriodicMissionCompletions"
            | "Missions"
            | "FusionTreasures"
            | "PendingTrades"
            | "StepSequencers"
            | "KuvaKeys"
            | "KuvaKeysRewards"
            | TEquipmentKey
        >,
        InventoryDatabaseEquipment,
        IAccountCheats {
    // SNS-specific fields for server-side tracking
    accountOwnerId: Types.ObjectId;
    MissionRelicRewards?: ITypeCount[];
    HarvesterPoints?: number;
    DeathSquadPoints?: number;
    NemesisTaxedCredits?: number;
    NemesisTaxedFusionPoints?: number;
    NemesisTaxedMiscItems?: ITypeCount[];
    NemesisTaxedCollectedItems?: ITypeCount[]; // ItemType is a store item here
    duviriSeedRefresh?: Date;
    HybridFusionTreasures: IHybridFusionTreasure[]; // SNS-specific in-database format to support both modern & legacy clients
    receivedThousandYearFishDeco?: true; // placed decos are not in inventory, hence this boolean
    petsInStasisSlots?: boolean; // SNS-specific: whether pets currently occupy PetBin (< U28) instead of SentinelBin
    convertedStasisSlots?: number; // SNS-specific: stasis slot capacity that was converted into SentinelBin
    pendingPremiumCredits?: number;

    Created: Date;
    CurrentLoadOutIds: Types.ObjectId[];
    TrainingDate: Date;
    Missions: IMissionDatabase[];
    LoadOutPresets: Types.ObjectId; // LoadOutPresets changed from ILoadOutPresets to Types.ObjectId for population
    //Mailbox?: IMailboxDatabase;
    GuildId: Types.ObjectId | undefined;
    PendingRecipes: IPendingRecipeDatabase[];
    QuestKeys: IQuestKeyDatabase[];
    BlessingCooldown?: Date;
    Ships: Types.ObjectId[];
    WeaponSkins: IWeaponSkinDatabase[];
    Upgrades: IUpgradeDatabase[];
    CrewShipWeaponSkins: IUpgradeDatabase[];
    CrewShipSalvagedWeaponSkins: IUpgradeDatabase[];
    AdultOperatorLoadOuts: IOperatorConfigDatabase[];
    OperatorLoadOuts: IOperatorConfigDatabase[];
    TennoOperator?: ITennoOperatorDatabase;
    KahlLoadOuts: IOperatorConfigDatabase[];
    InfestedFoundry?: IInfestedFoundryDatabase;
    DialogueHistory?: IDialogueHistoryDatabase;
    KubrowPetEggs?: [];
    KubrowPetPrints: IKubrowPetPrintDatabase[];
    PendingCoupon?: IPendingCouponDatabase;
    Drones: IDroneDatabase[];
    RecentVendorPurchases?: IRecentVendorPurchaseDatabase[];
    NextRefill?: Date;
    Nemesis?: INemesisDatabase;
    NemesisHistory?: INemesisBaseDatabase[];
    LastNemesisAllySpawnTime?: Date;
    EntratiVaultCountResetDate?: Date;
    BrandedSuits?: Types.ObjectId[];
    LockedWeaponGroup?: ILockedWeaponGroupDatabase;
    PersonalTechProjects: IPersonalTechProjectDatabase[];
    LastSortieReward?: ILastSortieRewardDatabase[];
    LastLiteSortieReward?: ILastSortieRewardDatabase[];
    CrewMembers: ICrewMemberDatabase[];
    QualifyingInvasions: IInvasionProgressDatabase[];
    EndlessXP?: IEndlessXpProgressDatabase[];
    DescentRewards?: IDescentCategoryRewardDatabase[];
    PersonalGoalProgress?: IGoalProgressDatabase[];
    FocusLoadouts?: IFocusLoadoutDatabase[];
    ChallengeInstanceStates?: IChallengeInstanceStateDatabase[];
    PeriodicMissionCompletions: IPeriodicMissionCompletionDatabase[];
    FusionTreasures?: IFusionTreasure[];
    StepSequencers: IStepSequencerDatabase[];
    KuvaKeys: IKuvaKeyDatabase[];
    KuvaKeysRewards?: IKuvaKeysRewardsDatabase;
}

export interface IQuestKeyDatabase {
    Progress?: IQuestStage[];
    unlock?: boolean;
    Completed?: boolean;
    CustomData?: string;
    ItemType: string;
    CompletionDate?: Date;
}

export interface IQuestKeyClient extends Omit<IQuestKeyDatabase, "CompletionDate"> {
    CompletionDate?: IMongoDate;
}

export interface IQuestStage {
    c: number;
    i: boolean;
    m: boolean;
    b: any[];
}

export interface ITauPrequelQuestCustomData {
    ChosenMemories?: Record<string, { Name: string; Choice: number }> & { InboxMessageSent?: boolean };
    AsyncMissionAssistDeploys?: {
        MissionTag: string;
        LoadOutSaveOption: number;
        DeploymentType: string;
        LocationTag: string;
    }[]; // TODO: Should we maybe handle these deploys in some way (in asyncMissionAssistController)?
}

export const equipmentKeys = [
    "Suits",
    "LongGuns",
    "Pistols",
    "Melee",
    "SpecialItems",
    "Sentinels",
    "SentinelWeapons",
    "SpaceSuits",
    "SpaceGuns",
    "SpaceMelee",
    "Hoverboards",
    "OperatorAmps",
    "Antiques",
    "MoaPets",
    "Scoops",
    "Horses",
    "DrifterGuns",
    "DrifterMelee",
    "Motorcycles",
    "CrewShips",
    "DataKnives",
    "MechSuits",
    "CrewShipHarnesses",
    "KubrowPets",
    "CrewShipWeapons",
    "CrewShipSalvagedWeapons",
    "OperatorSuits"
] as const;

export const loadoutKeysLegacy = ["NORMAL", "NORMAL_PVP", "LUNARO", "ARCHWING", "SENTINEL", "OPERATOR"] as const;

export type TEquipmentKey = (typeof equipmentKeys)[number];

export interface IDuviriInfo {
    Seed: bigint;
    NumCompletions: number;
}

export interface IFocusLoadoutClient {
    Preset: IEquipmentSelectionClient;
    FocusAbility: string;
}

export interface IFocusLoadoutDatabase extends Omit<IFocusLoadoutClient, "Preset"> {
    Preset: IEquipmentSelectionDatabase;
}

interface IMailboxClient {
    LastInboxId: IOid;
}

/*export interface IMailboxDatabase {
    LastInboxId: Types.ObjectId;
}*/

export type TSolarMapRegion =
    | "Earth"
    | "Ceres"
    | "Eris"
    | "Europa"
    | "Jupiter"
    | "Mars"
    | "Mercury"
    | "Neptune"
    | "Phobos"
    | "Pluto"
    | "Saturn"
    | "Sedna"
    | "Uranus"
    | "Venus"
    | "Void"
    | "SolarMapDeimosName"
    | "1999MapName";

//TODO: perhaps split response and database into their own files

export const eLoadoutIndex = {
    NORMAL: 0,
    SENTINEL: 1,
    ARCHWING: 2,
    NORMAL_PVP: 3,
    LUNARO: 4,
    OPERATOR: 5,
    KDRIVE: 6,
    DATAKNIFE: 7,
    MECH: 8,
    OPERATOR_ADULT: 9,
    DRIFTER: 10
} as const;

export const eLegacyLoadoutSlot = {
    SUIT: 0,
    PISTOL: 1,
    LONG_GUN: 2,
    MELEE: 3,
    SENTINEL: 4, // U7+
    SENTINEL_WEAPON: 5,
    SPACE_SUIT: 6, // U15+
    SPACE_GUN: 7,
    SPACE_MELEE: 8
} as const;

export type IDailyAffiliations = Record<TDailyAffiliationKey, number>;

type InventoryClientEquipment = {
    [_ in TEquipmentKey]: IEquipmentClient[];
};

type InventorySlots = {
    [_ in TInventorySlot]: ISlots;
};

export interface IInventoryAccolades {
    Staff?: boolean;
    Founder?: number;
    Guide?: number;
    Moderator?: boolean;
    Partner?: boolean;
    Accolades?: IAccolades;
}

export interface IInventoryClient
    extends IDailyAffiliations, IInventoryAccolades, InventoryClientEquipment, InventorySlots {
    AdultOperatorLoadOuts: IOperatorConfigClient[];
    OperatorLoadOuts: IOperatorConfigClient[];
    TennoOperator?: IOperatorConfigClient; // U18
    KahlLoadOuts: IOperatorConfigClient[];
    FocusLoadouts?: IFocusLoadoutClient[];
    OneTimePurchases?: string[];

    DuviriInfo?: IDuviriInfo;
    Mailbox?: IMailboxClient;
    SubscribedToEmails: number;
    Created: IMongoDate;
    RewardSeed: bigint;
    RegularCredits: number;
    PremiumCredits: number;
    PremiumCreditsFree: number;
    FusionPoints: number;
    CrewShipFusionPoints: number; // Dirac (pre-rework Railjack)
    PrimeTokens: number;
    TradesRemaining: number;
    DailyFocus: number;
    GiftsRemaining: number;
    HandlerPoints: number;
    MiscItems: IMiscItem[];
    HasOwnedVoidProjectionsPreviously?: boolean;
    ChallengesFixVersion?: number;
    ChallengeProgress: IChallengeProgress[];
    RawUpgrades: IRawUpgrade[];
    ReceivedStartingGear: boolean;
    Ships: IShipInventory[];
    ActiveShipId?: IOid; // SNS specific field, only provided to webui
    QuestKeys: IQuestKeyClient[];
    ActiveQuest: string;
    FlavourItems: IFlavourItem[];
    LoadOutPresets?: ILoadOutPresets; // U16+
    LoadoutPresets?: ILoadoutConfigClientLegacy[]; // U7.7.0-10.3.3, U14-U15
    CurrentLoadOutIds: IOid[];
    CurrentLoadout?:
        | ILoadoutConfigClientLegacy // U7.7-U13
        | { $id: string }; // U14-U15
    Missions: IMission[];
    RandomUpgradesIdentified?: number;
    LastRegionPlayed: TSolarMapRegion;
    MadeStoryModeDecision?: boolean;
    XPInfo: ITypeXPItem[];
    Recipes: ITypeCount[];
    WeaponSkins: IWeaponSkinClient[];
    PendingRecipes: IPendingRecipeClient[];
    TrainingDate: IMongoDateWithLegacySupport;
    PlayerLevel: number;
    Counselor?: boolean;
    Upgrades: IUpgradeClient[];
    Cards?: IUpgradeClient[]; // U8
    EquippedGear: string[];
    DeathMarks: string[];
    FusionTreasures: IFusionTreasure[] | IFusionTreasureClientLegacy[];
    //WebFlags: IWebFlags;
    CompletedAlerts: string[];
    Consumables: ITypeCount[];
    LevelKeys: ITypeCount[];
    TauntHistory?: ITaunt[];
    StoryModeChoice: string;
    PeriodicMissionCompletions: IPeriodicMissionCompletionResponse[];
    KubrowPetEggs?: IKubrowPetEgg[];
    LoreFragmentScans: ILoreFragmentScan[];
    EquippedEmotes: string[];
    PendingTrades: IPendingTradeClient[];
    Boosters: IBooster[];
    ActiveDojoColorResearch: string;
    //SentientSpawnChanceBoosters: ISentientSpawnChanceBoosters;
    SupportedSyndicate?: string;
    Affiliations: IAffiliation[];
    QualifyingInvasions: IInvasionProgressClient[];
    FactionScores: number[];
    ArchwingEnabled?: boolean;
    PendingSpectreLoadouts?: ISpectreLoadout[];
    SpectreLoadouts?: ISpectreLoadout[];
    UsedDailyDeals: string[];
    EmailItems: ITypeCount[];
    CompletedSyndicates: string[];
    FocusXP?: IFocusXP;
    FocusCapacity?: number; // Focus 2.0
    Wishlist: string[];
    Alignment?: IAlignment;
    CompletedSorties: string[];
    LastSortieReward?: ILastSortieRewardClient[] | ILastSortieRewardClient; // single object before U18.4.5
    LastLiteSortieReward?: ILastSortieRewardClient[];
    SortieRewardAttenuation?: IRewardAttenuation[];
    Drones: IDroneClient[];
    StepSequencers: IStepSequencerClient[];
    ActiveAvatarImageType?: string;
    TitleType?: string;
    ShipDecorations: ITypeCount[];
    DiscoveredMarkers: IDiscoveredMarker[];
    //CompletedJobs: ICompletedJob[];
    FocusAbility?: string;
    FocusUpgrades: IFocusUpgrade[];
    HasContributedToDojo?: boolean;
    HWIDProtectEnabled?: boolean;
    KubrowPetPrints: IKubrowPetPrintClient[];
    AlignmentReplay?: IAlignment;
    IndifferenceReaction?: TIndifferenceReaction;
    PersonalGoalProgress?: IGoalProgressClient[];
    ThemeStyle: string;
    ThemeBackground: string;
    ThemeSounds: string;
    BountyScore?: number;
    ChallengeInstanceStates?: IChallengeInstanceStateClient[];
    LoginMilestoneRewards: string[];
    RecentVendorPurchases?: IRecentVendorPurchaseClient[];
    NodeIntrosCompleted: string[];
    GuildId?: IOid;
    CompletedJobChains?: ICompletedJobChain[];
    SeasonChallengeHistory: ISeasonChallenge[];
    EquippedInstrument?: string;
    //InvasionChainProgress: IInvasionChainProgress[];
    Nemesis?: INemesisClient;
    NemesisHistory?: INemesisBaseClient[];
    LastNemesisAllySpawnTime?: IMongoDate;
    Settings?: ISettings;
    PersonalTechProjects: IPersonalTechProjectClient[];
    PlayerSkills: IPlayerSkills;
    CrewShipAmmo: ITypeCount[];
    CrewShipWeaponSkins: IUpgradeClient[];
    CrewShipSalvagedWeaponSkins: IUpgradeClient[];
    //TradeBannedUntil?: IMongoDate;
    PlayedParkourTutorial: boolean;
    SubscribedToEmailsPersonalized: number;
    InfestedFoundry?: IInfestedFoundryClient;
    BlessingCooldown?: IMongoDate;
    CrewShipRawSalvage: ITypeCount[];
    CrewMembers: ICrewMemberClient[];
    LotusCustomization?: ILotusCustomization;
    UseAdultOperatorLoadout?: boolean;
    OperatorCustomizationSlotPurchases?: number;
    NemesisAbandonedRewards: string[];
    LastInventorySync?: IOid;
    NextRefill?: IMongoDateWithLegacySupport;
    FoundToday: IMiscItem[] | undefined; // for Argon Crystals
    CustomMarkers?: ICustomMarkers[];
    //ActiveLandscapeTraps: any[];
    EvolutionProgress?: IEvolutionProgress[];
    //RepVotes: any[];
    //LeagueTickets: any[];
    //Quests: any[];
    //Robotics: any[];
    LibraryPersonalTarget?: string;
    LibraryPersonalProgress: ILibraryPersonalProgress[];
    CollectibleSeries?: ICollectibleEntry[];
    LibraryAvailableDailyTaskInfo?: ILibraryDailyTaskInfo;
    LibraryActiveDailyTaskInfo?: ILibraryDailyTaskInfo;
    HasResetAccount: boolean;
    PendingCoupon?: IPendingCouponClient;
    Harvestable?: boolean;
    DeathSquadable?: boolean;
    EndlessXP?: IEndlessXpProgressClient[];
    DescentRewards?: IDescentCategoryRewardClient[];
    DialogueHistory?: IDialogueHistoryClient;
    CalendarProgress?: ICalendarProgress;
    SongChallenges?: ISongChallenge[];
    EntratiVaultCountLastPeriod?: number;
    EntratiVaultCountResetDate?: IMongoDate;
    EntratiLabConquestUnlocked?: number;
    EntratiLabConquestHardModeStatus?: number;
    EntratiLabConquestCacheScoreMission?: number;
    EntratiLabConquestActiveFrameVariants?: string[];
    EchoesHexConquestUnlocked?: number;
    EchoesHexConquestHardModeStatus?: number;
    EchoesHexConquestCacheScoreMission?: number;
    EchoesHexConquestActiveFrameVariants?: string[];
    EchoesHexConquestActiveStickers?: string[];
    BrandedSuits?: IOidWithLegacySupport[];
    LockedWeaponGroup?: ILockedWeaponGroupClient;
    HubNpcCustomizations?: IHubNpcCustomization[];
    Ship?: IOrbiterClient; // U22 and below, response only
    ClaimedJunctionChallengeRewards?: string[]; // U39
    SpecialItemRewardAttenuation?: IRewardAttenuation[]; // Baro's Void Surplus
    NokkoColony?: INokkoColony; // Field Guide
    RetroWallpaperId?: number;
    RetroFastTyping?: boolean;
    RetroPlayAllConvos?: boolean;
    RetroDisableKissInboxMessage?: boolean;
    Sketches?: ISketch[];
    WeeklyGuildVaultBonusInfo?: IWeeklyGuildVaultBonus[] | IWeeklyGuildVaultBonus; // should be an array
    MiscAccountData?: IMiscAccountData[];
    VesselCustomization?: IVesselCustomization;
    KuvaKeys?: IKuvaKeyClient[];
    KuvaKeysRewards?: IKuvaKeysRewardsClient;
}

export interface IAffiliation {
    Initiated?: boolean;
    Standing: number;
    Title?: number;
    FreeFavorsEarned?: number[];
    FreeFavorsUsed?: number[];
    WeeklyMissions?: IWeeklyMission[]; // Kahl
    Tag: string;
}

export interface IWeeklyMission {
    MissionIndex: number;
    CompletedMission: boolean;
    JobManifest: string;
    Challenges: string[];
    ChallengesReset?: boolean;
    WeekCount: number;
}

export interface IWeeklyMissionChallengeInfo {
    Syndicate: "KahlSyndicate";
    WeekCount: number;
    ResetChallenges?: boolean;
    CompletedChallenges: string[];
}

export type TIndifferenceReaction = "IR_LOVE" | "IR_HATE";

export interface IAlignment {
    Wisdom: number;
    Alignment: number;
}

export interface IBooster {
    ExpiryDate: number;
    ItemType: string;
    UsesRemaining?: number;
}

export interface IChallengeInstanceStateDatabase {
    Progress: number;
    params: IParam[];
    IsRewardCollected: boolean;
    _id: Types.ObjectId;
}

export interface IChallengeInstanceStateClient extends Omit<IChallengeInstanceStateDatabase, "_id"> {
    id: IOidWithLegacySupport;
}

export interface IParam {
    n: string;
    v: string;
}

export interface IRecentVendorPurchaseClient {
    VendorType: string;
    PurchaseHistory: IVendorPurchaseHistoryEntryClient[];
}

export interface IVendorPurchaseHistoryEntryClient {
    Expiry: IMongoDate;
    NumPurchased: number;
    ItemId: string;
}

export interface IRecentVendorPurchaseDatabase {
    VendorType: string;
    PurchaseHistory: IVendorPurchaseHistoryEntryDatabase[];
}

export interface IVendorPurchaseHistoryEntryDatabase {
    Expiry: Date;
    NumPurchased: number;
    ItemId: string;
}

export interface IChallengeProgress {
    Progress: number;
    Completed?: string[];
    ReceivedJunctionReward?: boolean; // U39
    Name: string;
}

export interface ICollectibleEntry {
    CollectibleType: string;
    Count: number;
    Tracking: string;
    ReqScans: number;
    IncentiveStates: IIncentiveState[];
}

export interface IIncentiveState {
    threshold: number;
    complete: boolean;
    sent: boolean;
}

export interface ICompletedJobChain {
    LocationTag: string;
    Jobs: string[];
}

/*interface ICompletedJob {
    JobId: string;
    StageCompletions: number[];
}*/

export interface ICrewMemberSkill {
    Assigned: number;
}

export interface ICrewMemberSkillEfficiency {
    PILOTING: ICrewMemberSkill;
    GUNNERY: ICrewMemberSkill;
    ENGINEERING: ICrewMemberSkill;
    COMBAT: ICrewMemberSkill;
    SURVIVABILITY: ICrewMemberSkill;
}

export interface ICrewMemberClient {
    ItemType: string;
    NemesisFingerprint: bigint;
    Seed: bigint;
    AssignedRole?: number;
    SkillEfficiency: ICrewMemberSkillEfficiency;
    WeaponConfigIdx: number;
    WeaponId?: IOid;
    XP: number;
    PowersuitType?: string;
    Configs?: IItemConfig[];
    SecondInCommand?: boolean; // on call
    ItemId: IOid;
}

export interface ICrewMemberDatabase extends Omit<ICrewMemberClient, "WeaponId" | "ItemId"> {
    WeaponId?: Types.ObjectId;
    _id: Types.ObjectId;
}

export const eInventorySlot = {
    SUITS: "SuitBin",
    WEAPONS: "WeaponBin",
    SPACESUITS: "SpaceSuitBin",
    SPACEWEAPONS: "SpaceWeaponBin",
    MECHSUITS: "MechBin",
    PVE_LOADOUTS: "PveBonusLoadoutBin",
    PVP_LOADOUTS: "PvpBonusLoadoutBin",
    SENTINELS: "SentinelBin",
    AMPS: "OperatorAmpBin",
    RJ_COMPONENT_AND_ARMAMENTS: "CrewShipSalvageBin",
    CREWMEMBERS: "CrewMemberBin",
    RIVENS: "RandomModBin",
    PETS: "PetBin"
} as const;
export type TInventorySlot = (typeof eInventorySlot)[keyof typeof eInventorySlot];
export const slotNames = Object.values(eInventorySlot);

export interface ISlots {
    Extra?: number;
    Slots: number;
}

export interface IUpgradeClient {
    ItemType: string;
    UpgradeFingerprint?: string;
    PendingRerollFingerprint?: string;
    ItemId: IOidWithLegacySupport;
    // Stuff for U7-U8
    ParentId?: IOidWithLegacySupport;
    Slot?: number;
    AmountRemaining?: number;
    Rank?: number;
}

export interface IUpgradeDatabase extends Omit<
    IUpgradeClient,
    "ItemId" | "ParentId" | "Slot" | "AmountRemaining" | "Rank"
> {
    _id: Types.ObjectId;
}

export interface IUpgradeFromClient {
    ItemType: string;
    ItemId: IOidWithLegacySupport;
    FromSKU?: boolean;
    UpgradeFingerprint?: string;
    PendingRerollFingerprint: string;
    ItemCount?: number;
    LastAdded: IOidWithLegacySupport;
}

export type IMiscItem = ITypeCount;

export interface IDiscoveredMarker {
    tag: string;
    discoveryState: number[];
}

export interface IDroneClient {
    ItemType: string;
    CurrentHP: number;
    ItemId: IOidWithLegacySupport;
    RepairStart?: IMongoDate;
}

export interface IDroneDatabase {
    ItemType: string;
    CurrentHP: number;
    _id: Types.ObjectId;
    RepairStart?: Date;

    DeployTime?: Date;
    System?: number;
    DamageTime?: Date;
    PendingDamage?: number;
    ResourceType?: string;
    ResourceCount?: number;
}

export interface ITypeXPItem {
    ItemType: string;
    XP: number;
}

export interface IFocusUpgrade {
    ItemType: string;
    Level?: number;
    IsUniversal?: boolean;
    IsActive?: number | boolean; // Focus 2.0 | Focus 1.0
    TotalCapacity?: number; // Focus 1.0
    CooldownTier?: number; // Focus 1.0
    IsCooldownReductionActive?: boolean; // Focus 1.0
}

export interface IFocusXP {
    AP_POWER?: number;
    AP_TACTIC?: number;
    AP_DEFENSE?: number;
    AP_ATTACK?: number;
    AP_WARD?: number;
}

export type TFocusPolarity = keyof IFocusXP;

// SNS-specific in-database format to support both modern & legacy clients
export interface IHybridFusionTreasure {
    _id: Types.ObjectId;
    ItemType: string;
    Sockets: number;
}

// >= U25.7
export interface IFusionTreasure {
    ItemCount: number;
    ItemType: string;
    Sockets: number;
}

// < U25.7
export interface IFusionTreasureClientLegacy {
    ItemId: IOidWithLegacySupport;
    ItemType: string;
    Sockets: Record<string, string>; // Record<"a" | "b" | "c" | "d", "/Lotus/Types/Items/FusionTreasures/OroFusexOrnamentA" | "/Lotus/Types/Items/FusionTreasures/OroFusexOrnamentB">;
}

export interface IHelminthFoodRecord {
    ItemType: string;
    Date: number;
}

export interface IHelminthResource {
    ItemType: string;
    Count: number;
    RecentlyConvertedResources?: IHelminthFoodRecord[];
}

export interface IInfestedFoundryClient {
    Name?: string;
    Resources?: IHelminthResource[];
    Slots?: number;
    XP?: number;
    ConsumedSuits?: IConsumedSuit[];
    InvigorationIndex?: number;
    InvigorationSuitOfferings?: string[];
    InvigorationsApplied?: number;
    LastConsumedSuit?: IEquipmentClient;
    AbilityOverrideUnlockCooldown?: IMongoDate;
}

export interface IInfestedFoundryDatabase extends Omit<
    IInfestedFoundryClient,
    "LastConsumedSuit" | "AbilityOverrideUnlockCooldown"
> {
    LastConsumedSuit?: IEquipmentDatabase;
    AbilityOverrideUnlockCooldown?: Date;
}

export interface IConsumedSuit {
    s: string;
    c?: IColor;
}

/*interface IInvasionChainProgress {
    id: IOid;
    count: number;
}*/

export interface IInvasionProgressClient {
    _id: IOid;
    Delta: number;
    AttackerScore: number;
    DefenderScore: number;
}

export interface IInvasionProgressDatabase extends Omit<IInvasionProgressClient, "_id"> {
    invasionId: Types.ObjectId;
    Completion?: IInvasionCompletion; // SNS only field for battle pay
}

export interface IInvasionCompletion {
    Faction: string;
    DefenderFaction: string;
    AttackerReward: ITypeCount[];
    DefenderReward: ITypeCount[];
}

export interface IKubrowPetEgg {
    ItemType: string;
    ExpirationDate: IMongoDateWithLegacySupport; // seems to be set to 7 days ahead @ 0 UTC
    ItemId: IOidWithLegacySupport;
}

export interface IKubrowPetPrintClient {
    ItemType: "/Lotus/Types/Game/KubrowPet/ImprintedTraitPrint";
    Name: string;
    IsMale: boolean;
    Size: number; // seems to be 0.7 to 1.0
    DominantTraits: ITraits;
    RecessiveTraits: ITraits;
    ItemId: IOidWithLegacySupport;
    InheritedModularParts?: string[];
}

export interface IKubrowPetPrintDatabase extends Omit<IKubrowPetPrintClient, "ItemId"> {
    _id: Types.ObjectId;
}

export interface ILastSortieRewardClient {
    SortieId: IOid;
    StoreItem: string;
    Manifest: string;
}

export interface ILastSortieRewardDatabase extends Omit<ILastSortieRewardClient, "SortieId"> {
    SortieId: Types.ObjectId;
}

export interface IRewardAttenuation {
    Tag: string;
    Atten: number;
}

export interface ILibraryDailyTaskInfo {
    EnemyTypes: string[];
    EnemyLocTag: string;
    EnemyIcon: string;
    Scans?: number;
    ScansRequired: number;
    RewardStoreItem: string;
    RewardQuantity: number;
    RewardStanding: number;
}

export interface ILibraryPersonalProgress {
    TargetType: string;
    Scans: number;
    Completed: boolean;
}

export interface ILoreFragmentScan {
    Progress: number;
    Region: string;
    ItemType: string;
}

export interface IMissionDatabase {
    Tag: string;
    Completes: number;
    Tier?: number;
    RewardsCooldownTime?: Date;
}

export interface IMission extends Omit<IMissionDatabase, "RewardsCooldownTime"> {
    RewardsCooldownTime?: IMongoDate;
}

export type TNemesisFaction = "FC_GRINEER" | "FC_CORPUS" | "FC_INFESTATION";

export interface INemesisBaseClient {
    fp: bigint | number;
    manifest: string;
    KillingSuit: string;
    killingDamageType: number;
    ShoulderHelmet: string;
    WeaponIdx: number;
    AgentIdx: number;
    BirthNode: string;
    Faction: TNemesisFaction;
    Rank: number;
    k: boolean;
    Traded: boolean;
    d: IMongoDate;
    PrevOwners: number;
    SecondInCommand?: boolean;
    Weakened: boolean;
}

export interface INemesisBaseDatabase extends Omit<INemesisBaseClient, "fp" | "d"> {
    fp: bigint;
    d: Date;
}

export interface INemesisClient extends INemesisBaseClient {
    InfNodes: IInfNode[];
    HenchmenKilled: number;
    HintProgress: number;
    Hints: number[];
    GuessHistory: number[];
    MissionCount: number;
    LastEnc: number;
}

export interface INemesisDatabase extends Omit<INemesisClient, "fp" | "d"> {
    fp: bigint;
    d: Date;
}

export interface IInfNode {
    Node: string;
    Influence: number;
}

export interface IPendingCouponDatabase {
    Expiry: Date;
    Discount: number;
}

export interface IPendingCouponClient {
    Expiry: IMongoDate;
    Discount: number;
}

export interface IPendingRecipeDatabase {
    ItemType: string;
    CompletionDate: Date;
    TargetFingerprint?: string;
    LongGuns?: IEquipmentDatabase[];
    Pistols?: IEquipmentDatabase[];
    Melee?: IEquipmentDatabase[];
    SuitToUnbrand?: Types.ObjectId;
    KubrowPet?: Types.ObjectId;
}

export interface IPendingRecipeClient extends Omit<
    IPendingRecipeDatabase,
    "CompletionDate" | "LongGuns" | "Pistols" | "Melee" | "SuitToUnbrand" | "KubrowPet"
> {
    ItemId: IOid;
    CompletionDate: IMongoDateWithLegacySupport;
    TargetItemId?: string;
}

export interface IAccolades {
    Heirloom?: boolean;
}

export interface IInnateDamageFingerprint {
    compat: string;
    buffs: IFingerprintStat[];
}

export interface ICrewShipComponentFingerprint extends IInnateDamageFingerprint {
    SubroutineIndex?: number;
}

export interface INemesisWeaponTargetFingerprint {
    ItemType: string;
    UpgradeFingerprint: IInnateDamageFingerprint;
    Name: string;
}

export interface INemesisPetTargetFingerprint {
    Parts: string[];
    Name: string;
}

export interface IPeriodicMissionCompletionDatabase {
    date: Date;
    tag: string;
    count?: number;
}

export interface IPeriodicMissionCompletionResponse extends Omit<IPeriodicMissionCompletionDatabase, "date"> {
    date: IMongoDate;
}

export interface IGoalProgressClient {
    Best?: number;
    Count: number;
    Tag: string;
    _id: IOidWithLegacySupport;
    //ReceivedClanReward0?: boolean;
    //ReceivedClanReward1?: boolean;
}

export interface IGoalProgressDatabase extends Omit<IGoalProgressClient, "_id"> {
    goalId: Types.ObjectId;
}

export interface IPersonalTechProjectDatabase {
    State: number;
    ReqCredits: number;
    ItemType: string;
    ProductCategory?: string;
    CategoryItemId?: Types.ObjectId;
    ReqItems: ITypeCount[];
    HasContributions?: boolean;
    CompletionDate?: Date;
}

export interface IPersonalTechProjectClient extends Omit<
    IPersonalTechProjectDatabase,
    "CategoryItemId" | "CompletionDate"
> {
    CategoryItemId?: IOid;
    CompletionDate?: IMongoDate;
    ItemId: IOid;
}

export interface IPlayerSkills {
    LPP_SPACE: number;
    LPS_PILOTING: number;
    LPS_GUNNERY: number;
    LPS_TACTICAL: number;
    LPS_ENGINEERING: number;
    LPS_COMMAND: number;
    LPP_DRIFTER: number;
    LPS_DRIFT_COMBAT: number;
    LPS_DRIFT_RIDING: number;
    LPS_DRIFT_OPPORTUNITY: number;
    LPS_DRIFT_ENDURANCE: number;
}

export interface IRawUpgrade {
    ItemType: string;
    ItemCount: number;
    LastAdded?: IOidWithLegacySupport;
    takenRivens?: number[]; // SNS-specific: Numbers of the riven mods already taken off this stack by clients older than U33.5
}

export interface ISeasonChallenge {
    challenge: string;
    id: string;
}

/*interface ISentientSpawnChanceBoosters {
    numOceanMissionsCompleted: number;
}*/

export interface ISettings {
    FriendInvRestriction: "GIFT_MODE_ALL" | "GIFT_MODE_FRIENDS" | "GIFT_MODE_NONE";
    GiftMode: "GIFT_MODE_ALL" | "GIFT_MODE_FRIENDS" | "GIFT_MODE_NONE";
    GuildInvRestriction: "GIFT_MODE_ALL" | "GIFT_MODE_FRIENDS" | "GIFT_MODE_NONE";
    ShowFriendInvNotifications: boolean;
    TradingRulesConfirmed: boolean;
    SubscribedToSurveys?: boolean;
}

export interface IShipInventory {
    ItemType: string;
    ShipExterior?: IShipCustomization;
    AirSupportPower?: string;
    ItemId: IOidWithLegacySupport;
}

export interface ISpectreLoadout {
    ItemType: string;
    Suits: string;
    LongGuns: string;
    LongGunsModularParts?: string[];
    Pistols: string;
    PistolsModularParts?: string[];
    Melee: string;
    MeleeModularParts?: string[];
}

export interface IStepSequencerClient {
    NotePacks: INotePacks;
    FingerPrint: string;
    Name: string;
    ItemId: IOid; // Octavia was introduced in U20, which is after the oid format change in U19.5.
}

export interface IStepSequencerDatabase extends Omit<IStepSequencerClient, "ItemId"> {
    _id: Types.ObjectId;
}

export interface INotePacks {
    MELODY: string;
    BASS: string;
    PERCUSSION: string;
}

export interface ITaunt {
    node: string;
    state: "TS_UNLOCKED" | "TS_COMPLETED";
}

export interface IWeaponSkinDatabase {
    ItemType: string;
    Favorite?: boolean;
    IsNew?: boolean;
    UpgradeType?: string;
    UpgradeFingerprint?: string;
    _id: Types.ObjectId;
}

export interface IWeaponSkinClient extends Omit<IWeaponSkinDatabase, "_id"> {
    ItemId: IOidWithLegacySupport;
}

/*interface IWebFlags {
    activeBuyPlat: number;
    noShow2FA: boolean;
    Tennocon2018Digital: boolean;
    VisitPrimeAccess: IMongoDate;
    VisitTennocon2019: IMongoDate;
    enteredSC2019: IMongoDate;
    VisitPrimeVault: IMongoDate;
    VisitBuyPlatinum: IMongoDate;
    ClickedSku_640_Page__en_buyplatinum: IMongoDate;
    ClickedSku_640_Page__buyplatinum: IMongoDate;
    VisitStarterPack: IMongoDate;
    Tennocon2020Digital: boolean;
    Anniversary2021: boolean;
    HitDownloadBtn: IMongoDate;
}*/

export interface IEvolutionProgress {
    Progress: number;
    Rank: number;
    ItemType: string;
}

export type TEndlessXpCategory = "EXC_NORMAL" | "EXC_HARD";

export interface IEndlessXpProgressDatabase {
    Category: TEndlessXpCategory;
    Earn: number;
    Claim: number;
    BonusAvailable?: Date;
    Expiry?: Date;
    Choices: string[];
    PendingRewards: IEndlessXpReward[];
}

export interface IEndlessXpProgressClient extends Omit<IEndlessXpProgressDatabase, "BonusAvailable" | "Expiry"> {
    BonusAvailable?: IMongoDate;
    Expiry?: IMongoDate;
}

export interface IEndlessXpReward {
    RequiredTotalXp: number;
    Rewards: ICountedStoreItem[];
}

export type TDescentCategory = "DM_COH_NORMAL" | "DM_COH_HARD";

export interface IDescentCategoryRewardClient {
    Category: TDescentCategory;
    Expiry: IMongoDate;
    FloorClaimed: number;
    PendingRewards: IDescentLevelReward[];
    Seed: number;
    SelectedUpgrades: string[];
}

export interface IDescentCategoryRewardDatabase extends Omit<IDescentCategoryRewardClient, "Expiry"> {
    Expiry: Date;
}

export interface IDescentLevelReward {
    FloorCheckpoint: number;
    Rewards: ICountedStoreItem[];
}

export interface IKuvaKeyClient {
    ItemType: string;
    ItemId: IOid;
    Seed: bigint;
}

export interface IKuvaKeyDatabase extends Omit<IKuvaKeyClient, "ItemId"> {
    _id: Types.ObjectId;
}

export interface IKuvaKeyChoice {
    ItemType: string;
    Seed: bigint;
    Claimed: boolean;
}

export interface IKuvaKeysRewardsClient {
    Expiry: IMongoDate;
    Choices: IKuvaKeyChoice[];
}

export interface IKuvaKeysRewardsDatabase extends Omit<IKuvaKeysRewardsClient, "Expiry"> {
    Expiry: Date;
}

export interface IDialogueHistoryClient {
    YearIteration?: number;
    Resets?: number; // added in 38.5.0, removed in 41.0.0
    ResetDates?: IDialogueResetDateClient[]; // added in 41.0.0
    Dialogues?: IDialogueClient[];
}

export interface IDialogueHistoryDatabase {
    YearIteration?: number;
    Resets?: number;
    ResetDates?: IDialogueResetDateDatabase[];
    Dialogues?: IDialogueDatabase[];
}

export interface IDialogueResetDateClient {
    Date: IMongoDate;
    Pack: "Hex" | "Roundtable" | "Triad";
    Resets: number;
}

export interface IDialogueResetDateDatabase extends Omit<IDialogueResetDateClient, "Date"> {
    Date: Date;
}

export interface IDialogueClient {
    Rank: number;
    Chemistry: number;
    AvailableDate: IMongoDate;
    AvailableGiftDate: IMongoDate;
    RankUpExpiry: IMongoDate;
    BountyChemExpiry: IMongoDate;
    EventExpiry?: IMongoDate; // U41
    QueuedDialogues: string[];
    Gifts: IDialogueGift[];
    Booleans: string[];
    Counters?: IDialogueCounter[];
    Completed: ICompletedDialogue[];
    DialogueName: string;
}

export interface IDialogueDatabase extends Omit<
    IDialogueClient,
    "AvailableDate" | "AvailableGiftDate" | "RankUpExpiry" | "BountyChemExpiry" | "EventExpiry"
> {
    AvailableDate: Date;
    AvailableGiftDate: Date;
    RankUpExpiry: Date;
    BountyChemExpiry: Date;
    EventExpiry?: Date;
    lastDateEmail?: Date; // SNS specific
}

export interface IDialogueGift {
    Item: string;
    GiftedQuantity: number;
}

export interface ICompletedDialogue {
    Id: string;
    Persist?: boolean;
    Booleans: string[];
    Counters?: IDialogueCounter[];
    Choices: number[];
}

export interface IDialogueCounter {
    Name: string;
    Count: number;
    Persist: boolean;
}

export interface ICustomMarkers {
    tag: string;
    markerInfos: IMarkerInfo[];
}

export interface IMarkerInfo {
    icon: string;
    markers: IMarker[];
}

export interface IMarker {
    anchorName: string;
    color: number;
    label?: string;
    x: number;
    y: number;
    z: number;
    showInHud: boolean;
}

interface ISeasonProgress {
    SeasonType: CalendarSeasonType;
    LastCompletedDayIdx: number;
    LastCompletedChallengeDayIdx: number;
    ActivatedChallenges: string[];
}

export interface ICalendarProgress {
    Version: number;
    Iteration: number;
    YearProgress: { Upgrades: string[] };
    SeasonProgress: ISeasonProgress;
}

export interface ISongChallenge {
    Song: string;
    Difficulties: number[];
}

export interface ILockedWeaponGroupClient {
    s: IOid;
    p?: IOid;
    l?: IOid;
    m?: IOid;
    sn?: IOid;
}

export interface ILockedWeaponGroupDatabase {
    s: Types.ObjectId;
    p?: Types.ObjectId;
    l?: Types.ObjectId;
    m?: Types.ObjectId;
    sn?: Types.ObjectId;
}

export type TPartialStartingGear = Pick<IInventoryClient, "LongGuns" | "Suits" | "Pistols" | "Melee">;

export interface IHubNpcCustomization {
    Colors?: IColor;
    Pattern: string;
    Tag: string;
}

export interface IJournalEntry {
    EntryType: string;
    Progress: number;
}

export interface INokkoColony {
    FeedLevel: number;
    JournalEntries: IJournalEntry[];
}

type TSketches =
    | "ExplosiveBarrel"
    | "ArcTrap"
    | "RocketLauncher"
    | "Amphor"
    | "DeathOrb"
    | "TetherTurret"
    | "LohkSurge"
    | "AmmoGenerator"
    | "JumpPad"
    | "TreasureHunt"
    | "LifeSupport"
    | "PowerCell"
    | "DefenseObjective"
    | "ConduitKey";

export interface ISketch {
    decoId: TSketches;
    canvas?: string;
}

export interface IWeeklyGuildVaultBonus {
    Progress?: number;
    WeekCount: number;
    BonusRegion: string;
    Rewards: IWeekGuildVaultBonusReward[];
}

export interface IWeekGuildVaultBonusReward {
    RewardClaimed: boolean;
    PointThreshold: number;
    ItemCount: number;
    Reward: string;
}

export interface IMiscAccountData {
    PropertyName: string;
    Json: string;
}
export interface IVesselCustomization {
    Customization?: { pricol?: IColor };
    IsMale?: boolean;
}

export interface ITennoCon2026Cust {
    VesselBodyMale?: boolean;
    pricol?: IColor;
}

export const duviriMoods = [
    { mood: "sorrow", name: "/Lotus/Language/Duviri/SadMoodTitleShort" },
    { mood: "fear", name: "/Lotus/Language/Duviri/ScaredMoodTitleShort" },
    { mood: "joy", name: "/Lotus/Language/Duviri/HappyMoodTitleShort" },
    { mood: "anger", name: "/Lotus/Language/Duviri/AngryMoodTitleShort" },
    { mood: "envy", name: "/Lotus/Language/Duviri/JealousMoodTitleShort" }
] as const;

export const eDuviriTier = {
    DEFAULT: 1,
    TWO_WINNERS: 2,
    THREE_WINNERS: 3,
    FOUR_WINNERS: 4,
    WARFRAME_ARENA: 5,
    DRAGON: 6,
    QUEST: 7,
    ENDLESS_INTRINSICS: 8,
    ENDLESS_BOON: 9,
    STEELDRAGON: 10,
    STEELPATHWARFRAME_ARENA: 11,
    MEGAPUZZLE_REWARD: 12,
    WARFRAME_STATIC_ARENA: 13,
    STEELPATHWARFRAME_STATIC_ARENA: 14,
    KULLERVO_REWARDS: 15,
    MURMURINVASION_REWARDS: 16,
    MURMURINVASIONFINAL_REWARDS: 17,
    STEELMURMURINVASION_REWARDS: 18,
    STEELMURMURINVASIONFINAL_REWARDS: 19
} as const;

const eDuviriBonusTier = {
    KULLERVO: 1,
    STEELPATHKULLERVO: 2,
    MURMUREVENT: 3,
    STEELPATHMURMUREVENT: 4
} as const;

export const duviriBonusRewards: Record<number, string> = {
    [eDuviriBonusTier.KULLERVO]: "/Lotus/Types/Game/MissionDecks/DuviriEncounterRewards/DuviriKullervoNormalRNGRewards",
    [eDuviriBonusTier.STEELPATHKULLERVO]:
        "/Lotus/Types/Game/MissionDecks/DuviriEncounterRewards/DuviriKullervoSteelPathRNGRewards",
    [eDuviriBonusTier.MURMUREVENT]:
        "/Lotus/Types/Game/MissionDecks/DuviriEncounterRewards/DuviriMurmurEventResourceRewards",
    [eDuviriBonusTier.STEELPATHMURMUREVENT]:
        "/Lotus/Types/Game/MissionDecks/DuviriEncounterRewards/DuviriMurmurEventSteelResourceRewards"
};

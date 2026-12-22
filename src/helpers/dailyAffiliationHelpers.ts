export const standingLimitBinToInventoryKey = {
    STANDING_LIMIT_BIN_NORMAL: "DailyAffiliation",
    STANDING_LIMIT_BIN_PVP: "DailyAffiliationPvp",
    STANDING_LIMIT_BIN_LIBRARY: "DailyAffiliationLibrary",
    STANDING_LIMIT_BIN_CETUS: "DailyAffiliationCetus",
    STANDING_LIMIT_BIN_QUILLS: "DailyAffiliationQuills",
    STANDING_LIMIT_BIN_SOLARIS: "DailyAffiliationSolaris",
    STANDING_LIMIT_BIN_VENTKIDS: "DailyAffiliationVentkids",
    STANDING_LIMIT_BIN_VOX: "DailyAffiliationVox",
    STANDING_LIMIT_BIN_ENTRATI: "DailyAffiliationEntrati",
    STANDING_LIMIT_BIN_NECRALOID: "DailyAffiliationNecraloid",
    STANDING_LIMIT_BIN_CAVIA: "DailyAffiliationCavia",
    STANDING_LIMIT_BIN_ZARIMAN: "DailyAffiliationZariman",
    STANDING_LIMIT_BIN_KAHL: "DailyAffiliationKahl",
    STANDING_LIMIT_BIN_HEX: "DailyAffiliationHex",
    STANDING_LIMIT_BIN_GLAIVE: "DailyAffiliationGlaive",
    STANDING_LIMIT_BIN_TAUFORNAX: "DailyAffiliationTaufornax"
} as const;

export type TDailyAffiliationKey = (typeof standingLimitBinToInventoryKey)[keyof typeof standingLimitBinToInventoryKey];

export const allDailyAffiliationKeys: TDailyAffiliationKey[] = Object.values(standingLimitBinToInventoryKey);

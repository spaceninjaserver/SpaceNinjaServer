import type { Types } from "mongoose";
import type { TRarity } from "warframe-public-export-plus";

export const ePlatform = {
    Windows: 0,
    PlayStation: 1,
    Xbox: 2,
    Switch: 3,
    iOS: 4,
    Android: 5
} as const;
export type TPlatform = (typeof ePlatform)[keyof typeof ePlatform];

interface IAccountAndLoginResponseCommons {
    DisplayName: string;
    CountryCode?: string;
    ClientType?: string;
    CrossPlatformAllowed?: boolean;
    ForceLogoutVersion?: number;
    GoogleTokenId?: string;
    ConsentNeeded?: boolean;
    TrackedSettings?: string[];
    Nonce: number;
}

export interface IAccountCreationData extends IAccountAndLoginResponseCommons {
    email: string;
    password: string;
    Language?: string;
    BuildLabel: string | undefined;
    LastLogin: Date;
}

interface IDatabaseAccount extends IAccountCreationData {
    LastPlatform?: TPlatform;
    Dropped?: true;
    LatestEventMessageDate: Date;
    LastLoginRewardDate: number;
    LoginDays: number;
    LastLegacyLoginRewardDate: number;
    LegacyLoginStreak: number;
    DailyFirstWinDate: number;
    receivedEventMessages?: string[];
}

// Includes virtual ID
export interface IDatabaseAccountJson extends IDatabaseAccount {
    id: string;
}

export interface ILoginRequest {
    email: string;
    password: string;
    time: number;
    s?: string;
    lang?: string; // >= U17
    date: number;
    ClientType?: string;
    PS?: string;
    GoogleTokenId?: string;
    kick?: boolean;
}

export interface ILoginResponse extends IAccountAndLoginResponseCommons {
    id: string;
    Groups?: IGroup[];
    BuildLabel?: string;
    MatchmakingBuildId?: string;
    platformCDNs?: string[];
    NRS?: string[];
    DTLS?: number;
    IRC?: string[];
    HUB?: string;
    NatHash?: string;
    SteamId?: string;
    AmazonAuthToken?: string;
    AmazonRefreshToken?: string;
    Token?: string;
    TokenTTL?: number;
}

export interface IGroup {
    experiment: string;
    experimentGroup: string;
}

// Pre-U18
export interface ILegacyLoginReward {
    RewardType: string;
    Icon: string;
    ItemType: string; // for RT_ITEM_XP, an empty type means the client picks the equipped item of the ProductCategory
    ProductCategory: string;
    Amount: number;
    Tier: number;
    Rarity: TRarity;
}

export interface IIgnore {
    ignorer: Types.ObjectId;
    ignoree: Types.ObjectId;
}

export interface IAndroidAccount {
    email?: string;
    userId: string;
}

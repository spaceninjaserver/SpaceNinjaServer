import type { Types } from "mongoose";

export interface IActiveWagerDatabase {
    accountId: Types.ObjectId;
    wagerId: string; // chosen by the client
    category: string;
    index: number;
    stake: number;
    createdAt: Date;
}

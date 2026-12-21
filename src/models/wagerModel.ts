import { model, Schema } from "mongoose";
import type { IActiveWagerDatabase } from "../types/wagerTypes.ts";

const activeWagerSchema = new Schema<IActiveWagerDatabase>({
    accountId: { type: Schema.Types.ObjectId, required: true },
    wagerId: { type: String, required: true },
    category: { type: String, required: true },
    index: { type: Number, required: true },
    stake: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now }
});

activeWagerSchema.index({ accountId: 1, wagerId: 1 }, { unique: true });

// A wager that is never settled (e.g. the client crashed) is forfeited.
activeWagerSchema.index({ createdAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

export const ActiveWager = model<IActiveWagerDatabase>("ActiveWager", activeWagerSchema);

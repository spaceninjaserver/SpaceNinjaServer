import type { RequestHandler } from "express";
import { getAccountIdForRequest } from "../../services/loginService.ts";
import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { addMiscItems, getInventory } from "../../services/inventoryService.ts";
import type { IInventoryChanges } from "../../types/purchaseTypes.ts";
import type { IMiscItem } from "../../types/inventoryTypes/inventoryTypes.ts";
import { logger } from "../../utils/logger.ts";
import { ActiveWager } from "../../models/wagerModel.ts";
import type { IActiveWagerDatabase } from "../../types/wagerTypes.ts";

const wagerTables: Record<string, IWager[]> = {
    TauPoker: [
        { amount: 10000 },
        { amount: 15000 },
        { amount: 0, reward: 50000 },
        { atLeast: 1, amount: 30000, reward: 0 }
    ]
};

export const wagerController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const inventory = await getInventory(accountId, "MiscItems");
    const inventoryChanges: IInventoryChanges = {};
    const giveChips = (count: number): void => {
        const items: IMiscItem[] = [
            { ItemType: "/Lotus/Types/Gameplay/TauFornax/Resources/TauFornaxResourceChips", ItemCount: count }
        ];
        addMiscItems(inventory, items);
        (inventoryChanges.MiscItems ??= []).push(...items);
    };

    if (req.query.mode == "start") {
        const data = getJSONfromString<IWagerStartRequest>(String(req.body));
        const wager = wagerTables[data.Category] as IWager[] | undefined;
        if (!wager?.[data.Index]) {
            throw new Error(`unknown wager: ${data.Category}[${data.Index}]`);
        }
        const meta = wager[data.Index];
        const balance =
            inventory.MiscItems.find(
                x => x.ItemType == "/Lotus/Types/Gameplay/TauFornax/Resources/TauFornaxResourceChips"
            )?.ItemCount ?? 0;
        const stake = meta.atLeast !== undefined && meta.amount > 0 ? Math.min(balance, meta.amount) : meta.amount;
        if (stake > 0) {
            giveChips(-stake);
        }
        await ActiveWager.create({
            accountId,
            wagerId: data.Id,
            category: data.Category,
            index: data.Index,
            stake
        });
    } else if (req.query.mode == "settle") {
        const data = getJSONfromString<IWagerSettleRequest>(String(req.body));
        const active = await ActiveWager.findOneAndDelete({ accountId, wagerId: data.Id });
        if (!active) {
            logger.warn(`settling unknown wager ${data.Id}`);
        } else {
            const payout = getWagerPayout(active, data.Outcome);
            if (payout > 0) {
                giveChips(payout);
            }
        }
    } else {
        throw new Error(`unknown wager mode: ${String(req.query.mode)}`);
    }

    await inventory.save();
    res.json({ InventoryChanges: inventoryChanges });
};

const getWagerPayout = ({ category, index, stake }: IActiveWagerDatabase, outcome: string): number => {
    switch (outcome) {
        case "WIN":
            return stake * 2 + (wagerTables[category][index].reward ?? 0);
        case "TIE":
            return stake;
        case "LOSS":
            return 0;
    }
    logger.warn(`unhandled wager outcome ${outcome} for ${category}`);
    return 0;
};

interface IWagerStartRequest {
    Id: string;
    Category: string;
    Index: number;
}

interface IWagerSettleRequest {
    Id: string;
    Outcome: string; // WIN, TIE, LOSS
}

interface IWager {
    amount: number;
    atLeast?: number;
    reward?: number;
}

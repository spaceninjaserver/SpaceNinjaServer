import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { getInventory2 } from "../../services/inventoryService.ts";
import { getAccountIdForRequest } from "../../services/loginService.ts";
import type { TIndifferenceReaction } from "../../types/inventoryTypes/inventoryTypes.ts";
import type { RequestHandler } from "express";

export const updateReactionController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const inventory = await getInventory2(accountId, "IndifferenceReaction");
    const body = getJSONfromString<IUpdateReactionRequest>(String(req.body));
    inventory.IndifferenceReaction = body.reaction;
    await inventory.save();
    res.end();
};

interface IUpdateReactionRequest {
    reaction: TIndifferenceReaction;
}

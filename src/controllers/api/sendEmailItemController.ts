import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { addEmailItem, getInventory2 } from "../../services/inventoryService.ts";
import { getAccountIdForRequest } from "../../services/loginService.ts";
import type { RequestHandler } from "express";

export const sendEmailItemController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const { EmailItem } = getJSONfromString<ISendEmailItemRequest>(String(req.body));
    const inventory = await getInventory2(
        accountId,
        "accountOwnerId",
        "EmailItems",
        "AdultOperatorLoadOuts",
        "OperatorSuits"
    );
    const inventoryChanges = await addEmailItem(inventory, EmailItem);
    await inventory.save();
    res.json({ InventoryChanges: inventoryChanges });
};

interface ISendEmailItemRequest {
    EmailItem: string;
}

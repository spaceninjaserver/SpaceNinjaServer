import { getAccountForRequest, hasPermission } from "../../services/loginService.ts";
import { getInventory, addItem } from "../../services/inventoryService.ts";
import type { RequestHandler } from "express";
import { broadcastInventoryUpdate } from "../../services/wsService.ts";
import { logger } from "../../utils/logger.ts";
import { BV_LATEST } from "../../constants/gameVersions.ts";
import type { ITypeCount } from "../../types/commonTypes.ts";

export const addItemsController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    if (!hasPermission(account, "addItems")) {
        res.status(500).send(`Permission denied`).end();
        return;
    }
    const requests = req.body as IAddItemRequest[];
    const inventory = await getInventory(account._id, undefined);
    const bins: ITypeCount[][] = [
        inventory.MiscItems,
        inventory.Recipes,
        inventory.Consumables,
        inventory.ShipDecorations,
        inventory.RawUpgrades,
        inventory.CrewShipRawSalvage,
        inventory.LevelKeys
    ];
    for (const request of requests) {
        const owned = bins.flat().find(x => x.ItemType == request.ItemType)?.ItemCount;
        if (owned) {
            request.ItemCount = Math.max(request.ItemCount, -owned);
        }
        try {
            await addItem(
                inventory,
                request.ItemType,
                request.ItemCount,
                true,
                undefined,
                request.Fingerprint,
                true,
                BV_LATEST
            );
        } catch (e) {
            logger.debug(`AddItemRequest ${JSON.stringify(request)} failed: ${(e as Error).message}`);
            res.status(500)
                .send((e as Error).message)
                .end();
            return;
        }
    }
    const modifiedPaths = inventory.modifiedPaths();
    if (modifiedPaths.length) {
        await inventory.save();
    }
    res.json(modifiedPaths);
    if (modifiedPaths.length) {
        broadcastInventoryUpdate(req);
    }
};

interface IAddItemRequest {
    ItemType: string;
    ItemCount: number;
    Fingerprint?: string;
}

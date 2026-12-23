import { getAccountIdForRequest } from "../../services/loginService.ts";
import { getInventory } from "../../services/inventoryService.ts";
import type { RequestHandler } from "express";
import { broadcastInventoryUpdate } from "../../services/wsService.ts";
import { getPersonalRooms } from "../../services/personalRoomsService.ts";
import { Ship } from "../../models/shipModel.ts";
import type { TEquipmentKey } from "../../types/inventoryTypes/inventoryTypes.ts";

export const removeItemsController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const category = req.query.category as
        | TEquipmentKey
        | "WeaponSkins"
        | "ShipDecorations"
        | "FlavourItems"
        | "QuestKeys"
        | "Ships"
        | undefined;
    if (category == "Ships") {
        const [inventory, personalRooms, ships] = await Promise.all([
            getInventory(accountId, "Ships"),
            getPersonalRooms(accountId, "activeShipId"),
            Ship.find({ ShipOwnerId: accountId }, "_id")
        ]);
        const oid = req.query.oid as string | undefined;
        const removedIds = ships
            .map(x => x._id)
            .filter(x => !x.equals(personalRooms.activeShipId) && (!oid || x.equals(oid)));
        if (oid && removedIds.length == 0) {
            res.status(400).send(`ship is active or does not exist`).end();
            return;
        }
        inventory.Ships = inventory.Ships.filter(x => !removedIds.some(id => id.equals(x)));
        await inventory.save();
        await Ship.deleteMany({ _id: { $in: removedIds } });
        broadcastInventoryUpdate(req);
    } else if (category) {
        const inventory = await getInventory(accountId, category);
        if (category in inventory) {
            inventory.set(category, []);
            await inventory.save();
            broadcastInventoryUpdate(req);
        }
    }
    res.end();
};

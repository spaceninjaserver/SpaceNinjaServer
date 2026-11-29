import { getAccountIdForRequest } from "../../services/loginService.ts";
import { getInventory } from "../../services/inventoryService.ts";
import type { RequestHandler } from "express";
import { broadcastInventoryUpdate } from "../../services/wsService.ts";

export const setPetStatsController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const request = req.body as ISetPetStatsRequest;
    const inventory = await getInventory(accountId, "KubrowPets");
    const pet = inventory.KubrowPets.id(request.oid);
    if (pet) {
        pet.Details.Integrity = request.Integrity;
        pet.Details.Loyalty = request.Loyalty;
        pet.Details.InteractionBonusCap = request.InteractionBonusCap;
        await inventory.save();
        res.json(pet.toJSON());
        broadcastInventoryUpdate(req);
    }
    res.end();
};

interface ISetPetStatsRequest {
    oid: string;
    Integrity: number;
    Loyalty: number;
    InteractionBonusCap: number;
}

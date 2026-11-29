import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { getInventory } from "../../services/inventoryService.ts";
import { getAccountIdForRequest } from "../../services/loginService.ts";
import { eStatus } from "../../types/equipmentTypes.ts";
import type { RequestHandler } from "express";

export const sendPetToStasisController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const inventory = await getInventory(accountId, "KubrowPets");
    const { petId } = getJSONfromString<{ petId: string }>(String(req.body));
    const details = inventory.KubrowPets.id(petId)!.Details;
    details.Status = eStatus.StatusStasis;
    details.AvailableDate = undefined;
    await inventory.save();
    res.json({ petId });
};

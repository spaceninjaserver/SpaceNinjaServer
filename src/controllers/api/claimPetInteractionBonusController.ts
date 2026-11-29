import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { getInventory } from "../../services/inventoryService.ts";
import { getAccountForRequest } from "../../services/loginService.ts";
import type { RequestHandler } from "express";

export const claimPetInteractionBonusController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    const inventory = await getInventory(account._id, "KubrowPets");
    const { petId } = getJSONfromString<{ petId: string }>(String(req.body));
    const details = inventory.KubrowPets.id(petId)!.Details;

    details.InteractionBonusCap! -= 1;
    details.Loyalty = Math.min(10, details.Loyalty! + 1);
    await inventory.save();

    res.json({
        petId,
        newLoyalty: details.Loyalty,
        newBonusCap: details.InteractionBonusCap
    });
};

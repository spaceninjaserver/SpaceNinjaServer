import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { addMiscItem, getInventory } from "../../services/inventoryService.ts";
import { getAccountForRequest, getBuildVersion } from "../../services/loginService.ts";
import gameToBuildVersionInt from "../../constants/gameToBuildVersionInt.ts";
import type { RequestHandler } from "express";

export const maintainPetController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    const buildVersion = getBuildVersion(req, account);
    const inventory = await getInventory(account._id, "KubrowPets MiscItems");
    const { petId } = getJSONfromString<{ petId: string }>(String(req.body));
    const pet = inventory.KubrowPets.id(petId)!;

    const restored = buildVersion < gameToBuildVersionInt["24.6.0"] ? 4 : 2;
    pet.Details.Integrity = Math.min(10, pet.Details.Integrity! + restored);
    addMiscItem(inventory, "/Lotus/Types/Game/KubrowPet/KubrowPetFood", -1);
    await inventory.save();

    res.json({
        petId,
        newIntegrity: pet.Details.Integrity,
        usedItemType: "/Lotus/Types/Game/KubrowPet/KubrowPetFood",
        usedItemQty: 1
    });
};

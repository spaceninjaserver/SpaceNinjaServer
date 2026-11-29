import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { getInventory, petsUseStasisSlots } from "../../services/inventoryService.ts";
import { getAccountForRequest, getBuildVersion } from "../../services/loginService.ts";
import { getPersonalRooms } from "../../services/personalRoomsService.ts";
import { toMongoDate2 } from "../../helpers/inventoryHelpers.ts";
import gameToBuildVersionInt from "../../constants/gameToBuildVersionInt.ts";
import { shouldDoServerQol } from "../../services/configService.ts";
import { unixTimesInMs } from "../../constants/timeConstants.ts";
import { eStatus } from "../../types/equipmentTypes.ts";
import type { RequestHandler } from "express";

export const retrievePetFromStasisController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    const buildVersion = getBuildVersion(req, account);
    const inventory = await getInventory(account._id, "KubrowPets");
    const { petId } = getJSONfromString<{ petId: string }>(String(req.body));
    const pet = inventory.KubrowPets.id(petId)!;

    if (petsUseStasisSlots(buildVersion)) {
        const hasNutrio =
            buildVersion >= gameToBuildVersionInt["17.7.1"] &&
            (await getPersonalRooms(account._id, "Ship.Features")).Ship.Features.includes(
                "/Lotus/Types/Items/ShipFeatureItems/GeneticFoundryUpgradeFeatureItem"
            );
        const isPostU23_10 = buildVersion >= gameToBuildVersionInt["23.10.0"];
        let availableDate = new Date();
        if (shouldDoServerQol("instantPetStasisRecovery", buildVersion) || (isPostU23_10 && hasNutrio)) {
            pet.Details.Status = eStatus.StatusAvailable;
            pet.Details.AvailableDate = undefined;
        } else {
            availableDate = new Date(
                Date.now() + (isPostU23_10 || hasNutrio ? 30 * unixTimesInMs.minute : 3 * unixTimesInMs.hour)
            );
            pet.Details.Status = eStatus.StatusStasisRecovery;
            pet.Details.AvailableDate = availableDate;
        }
        await inventory.save();
        res.json({
            petId,
            availableDate: toMongoDate2(availableDate, buildVersion)
        });
        return;
    }

    let oldPetId: string | undefined;
    for (const otherPet of inventory.KubrowPets) {
        if (otherPet.Details.Status == eStatus.StatusAvailable) {
            otherPet.Details.Status = eStatus.StatusStasis;
            oldPetId = otherPet._id.toString();
            break;
        }
    }

    pet.Details.Status = eStatus.StatusAvailable;

    await inventory.save();
    res.json({
        petId,
        oldPetId,
        status: eStatus.StatusAvailable
    });
};

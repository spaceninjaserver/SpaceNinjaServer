import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { CurrencyType, getInventory, updateCurrency } from "../../services/inventoryService.ts";
import { getAccountForRequest, getBuildVersion } from "../../services/loginService.ts";
import { toMongoDate2 } from "../../helpers/inventoryHelpers.ts";
import type { IMongoDateWithLegacySupport } from "../../types/commonTypes.ts";
import { eStatus } from "../../types/equipmentTypes.ts";
import type { RequestHandler } from "express";

export const completePetStasisRecoveryController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    const inventory = await getInventory(
        account._id,
        "KubrowPets RegularCredits PremiumCredits PremiumCreditsFree infinitePlatinum infiniteCredits"
    );
    const data = getJSONfromString<ICompletePetStasisRecoveryRequest>(String(req.body));
    const details = inventory.KubrowPets.id(data.petId)!.Details;

    const currencyChanges = !data.rush
        ? {}
        : data.rushWithCredits
          ? updateCurrency(inventory, 10000, CurrencyType.CREDITS)
          : updateCurrency(inventory, 10, CurrencyType.PLATINUM);

    details.Status = eStatus.StatusAvailable;
    details.AvailableDate = undefined;
    await inventory.save();

    res.json({
        petId: data.petId,
        availableDate: toMongoDate2(new Date(), getBuildVersion(req, account)),
        premiumCost: -(currencyChanges.PremiumCredits ?? 0),
        regularCost: -(currencyChanges.RegularCredits ?? 0)
    } satisfies ICompletePetStasisRecoveryResponse);
};

interface ICompletePetStasisRecoveryRequest {
    petId: string;
    rush: boolean;
    rushWithCredits: boolean;
}

interface ICompletePetStasisRecoveryResponse {
    petId: string;
    availableDate: IMongoDateWithLegacySupport;
    premiumCost: number;
    regularCost: number;
}

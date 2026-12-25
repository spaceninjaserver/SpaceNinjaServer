import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { updateQualifyingInvasions } from "../../services/invasionService.ts";
import { getInventory2 } from "../../services/inventoryService.ts";
import { getAccountForRequest, getBuildVersion } from "../../services/loginService.ts";
import type { RequestHandler } from "express";
import type { IInvasionProgressClient } from "../../types/inventoryTypes/inventoryTypes.ts";

export const invasionsController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    const buildVersion = getBuildVersion(req, account);
    const inventory = await getInventory2(
        account._id,
        "accountOwnerId",
        "QualifyingInvasions",
        "finishInvasionsInOneMission",
        "noDeathMarks",
        "DeathSquadable",
        "DeathSquadPoints",
        "Harvestable",
        "HarvesterPoints"
    );
    const payload = getJSONfromString<IInvasionsRequest>(String(req.body));

    await updateQualifyingInvasions(buildVersion, inventory, payload.Progress);
    await inventory.save();

    res.status(200).end();
};

interface IInvasionsRequest {
    Progress: IInvasionProgressClient[];
}

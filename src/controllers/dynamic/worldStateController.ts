import type { RequestHandler } from "express";
import {
    getWorldState,
    populateDailyDeal,
    populateFeaturedGuilds,
    populateFissures,
    populateInvasions,
    populateConstructionEvents,
    populateAlerts,
    populateIceBladeChampion,
    populateGalleonRescueAlerts
} from "../../services/worldStateService.ts";
import { getAccountForRequest, getBuildLabel } from "../../services/loginService.ts";
import { BL_LATEST } from "../../constants/gameVersions.ts";
import gameToBuildVersionInt from "../../constants/gameToBuildVersionInt.ts";
import { getInventory2 } from "../../services/inventoryService.ts";
import { buildLabelToVersionInt } from "../../helpers/versionHelper.ts";
import type { IMissionDatabase } from "../../types/inventoryTypes/inventoryTypes.ts";

export const worldStateController: RequestHandler = async (req, res) => {
    let buildLabel: string;
    let missions: IMissionDatabase[] | undefined;
    if (req.query.accountId) {
        const account = await getAccountForRequest(req);
        buildLabel = getBuildLabel(req, account);
        const buildVersion = buildLabelToVersionInt(buildLabel);
        if (buildVersion >= gameToBuildVersionInt["8.3.0"] && buildVersion < gameToBuildVersionInt["9.1.0"]) {
            missions = (await getInventory2(account._id, "Missions")).Missions;
        }
    } else if (typeof req.query.buildLabel == "string") {
        buildLabel = req.query.buildLabel.replaceAll(" ", "+");
    } else {
        buildLabel = BL_LATEST;
    }

    const worldState = getWorldState(buildLabelToVersionInt(buildLabel));
    worldState.BuildLabel = buildLabel;
    await Promise.all([
        populateDailyDeal(worldState),
        populateFeaturedGuilds(worldState),
        populateFissures(worldState),
        populateInvasions(worldState),
        populateConstructionEvents(worldState),
        populateAlerts(worldState),
        populateIceBladeChampion(worldState)
    ]);

    if (missions) {
        await populateGalleonRescueAlerts(worldState, missions);
    }

    if (req.query.l) {
        for (const event of worldState.Events) {
            const msg = event.Messages.find(x => x.LanguageCode == req.query.l)?.Message ?? event.Msg;
            if (msg) {
                event.Messages = [{ Message: msg }];
            }
        }
    }

    res.json(worldState);
};

import {
    getDojoClient,
    getGuildForRequestEx,
    hasAccessToDojo,
    hasPermissionToDecorateComponent,
    refundDojoDeco,
    removeDojoDeco
} from "../../services/guildService.ts";
import { getInventory } from "../../services/inventoryService.ts";
import { getAccountForRequest, getBuildVersion } from "../../services/loginService.ts";
import { logger } from "../../utils/logger.ts";
import type { RequestHandler } from "express";
import { eDojoRequestStatus } from "../../types/guildTypes.ts";

export const destroyDojoDecoController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    const inventory = await getInventory(account._id, "GuildId LevelKeys");
    const guild = await getGuildForRequestEx(req, inventory);
    const request = JSON.parse(String(req.body)) as IDestroyDojoDecoRequest | IClearObstacleCourseRequest;
    const buildVersion = getBuildVersion(req, account);
    if (
        !hasAccessToDojo(inventory) ||
        !(await hasPermissionToDecorateComponent(guild, account._id.toString(), request.ComponentId))
    ) {
        res.json({ DojoRequestStatus: eDojoRequestStatus.INVALID_PERMISSION });
        return;
    }
    if ("DecoType" in request) {
        removeDojoDeco(guild, request.ComponentId, request.DecoId, buildVersion);
    } else if (request.Act == "cObst") {
        const component = guild.DojoComponents.id(request.ComponentId)!;
        if (component.Decos) {
            for (const deco of component.Decos) {
                refundDojoDeco(guild, component, deco, buildVersion);
            }
            component.Decos.splice(0, component.Decos.length);
        }
    } else {
        logger.error(`unhandled destroyDojoDeco request`, request);
    }

    await guild.save();
    res.json(await getDojoClient(guild, eDojoRequestStatus.VALID_REQUEST, request.ComponentId, buildVersion));
};

interface IDestroyDojoDecoRequest {
    DecoType: string;
    ComponentId: string;
    DecoId: string;
}

interface IClearObstacleCourseRequest {
    ComponentId: string;
    Act: "cObst" | "maybesomethingelsewedontknowabout";
}

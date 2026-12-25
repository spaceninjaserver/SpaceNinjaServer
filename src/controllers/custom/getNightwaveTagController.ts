import type { RequestHandler } from "express";
import { getAccountBuildVersion, getAccountForRequest } from "../../services/loginService.ts";
import { getNightwaveSyndicateTag, nightwaveTagToSeason } from "../../services/worldStateService.ts";
import { config } from "../../services/configService.ts";

export const getNightwaveTagController: RequestHandler = async (req, res) => {
    const override = config.worldState?.nightwaveOverride;
    if (override && override in nightwaveTagToSeason) {
        res.json(override);
        return;
    }
    const account = await getAccountForRequest(req);
    const buildVersion = getAccountBuildVersion(account);
    res.json(getNightwaveSyndicateTag(buildVersion) ?? null);
};

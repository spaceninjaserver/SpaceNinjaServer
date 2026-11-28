import type { RequestHandler } from "express";
import { ExportDojoRecipes } from "warframe-public-export-plus";
import { GuildMember } from "../../models/guildModel.ts";
import { getGuildForRequest, processDojoBuildMaterialsGathered } from "../../services/guildService.ts";
import { getAccountIdForRequest } from "../../services/loginService.ts";
import { broadcastGuildUpdate } from "../../services/wsService.ts";

export const addMissingClanAffinityController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const guild = await getGuildForRequest(req, accountId);
    const member = await GuildMember.findOne({ accountId: accountId, guildId: guild._id }, "rank");
    if (!member || member.rank > 1) {
        res.status(400).send("-1").end();
        return;
    }
    let count = 0;
    for (const build of [...Object.values(ExportDojoRecipes.rooms), ...Object.values(ExportDojoRecipes.decos)]) {
        if (build.guildXpValue && !guild.ClaimedXP?.includes(build.resultType)) {
            processDojoBuildMaterialsGathered(guild, build);
            ++count;
        }
    }
    if (count == 0) {
        res.json({ count });
        return;
    }
    await guild.save();
    res.json({ count });
    broadcastGuildUpdate(req, guild._id.toString());
};

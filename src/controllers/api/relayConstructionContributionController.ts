import type { RequestHandler } from "express";
import { Types } from "mongoose";
import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { fromOid, toOid2 } from "../../helpers/inventoryHelpers.ts";
import type { IOidWithLegacySupport } from "../../types/commonTypes.ts";
import { getInventory2 } from "../../services/inventoryService.ts";
import { getAccountForRequest, getBuildVersion } from "../../services/loginService.ts";
import { createMessage } from "../../services/inboxService.ts";
import { getWorldState } from "../../services/worldStateService.ts";
import gameToBuildVersionInt from "../../constants/gameToBuildVersionInt.ts";

export const relayConstructionContributionController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    const buildVersion = getBuildVersion(req, account);
    const goalId = fromOid(getJSONfromString<IRelayConstructionContributionRequest>(String(req.body)).goalId);
    const goal = getWorldState(buildVersion, false, false).Goals.find(
        x => "RelayReconstruction" in x && x.RelayReconstruction && fromOid(x._id) == goalId
    );
    if (!goal) {
        throw new Error(`unknown relay construction goal: ${goalId}`);
    }

    const inventory = await getInventory2(account._id, "PersonalGoalProgress");
    inventory.PersonalGoalProgress ??= [];
    if (inventory.PersonalGoalProgress.some(x => x.goalId.equals(goalId) && x.Count >= 1)) {
        throw new Error(`relay construction tasks were already claimed`);
    }
    inventory.PersonalGoalProgress = inventory.PersonalGoalProgress.filter(x => !x.goalId.equals(goalId));
    inventory.PersonalGoalProgress.push({ Best: 1, Count: 1, Tag: goal.Tag, goalId: new Types.ObjectId(goalId) });
    await inventory.save();

    await createMessage(account._id, [
        {
            sndr: "/Lotus/Language/Syndicates/SteelMeridianName",
            sub: "/Lotus/Language/RelayReconstruction/RelayReconTasksCompleteSubject",
            msg: "/Lotus/Language/RelayReconstruction/RelayReconTasksCompleteBody",
            icon: "/Lotus/Interface/Icons/Player/Syndicates/SteelMeridianAvatar.png",
            transmission: "/Lotus/Sounds/Dialog/RelayReconstruction/DCressaFinshed0110SteelM",
            att: [
                "/Lotus/StoreItems/Types/Items/ShipDecos/RelayEmberBobbleHead",
                "/Lotus/StoreItems/Upgrades/Mods/Randomized/RawPistolRandomMod",
                "/Lotus/StoreItems/Weapons/Tenno/Pistols/ConclaveLeverPistol/ConclaveLeverPistol"
            ],
            highPriority: true,
            minBuildVersion: gameToBuildVersionInt["23.6.0"]
        }
    ]);

    res.json({ goalProgress: { _id: toOid2(goalId, buildVersion), Count: 1, Best: 1, Tag: goal.Tag } });
};

interface IRelayConstructionContributionRequest {
    goalId: IOidWithLegacySupport;
}

import { getJSONfromString } from "../../helpers/stringHelpers.ts";
import { getAccountForRequest, getBuildVersion } from "../../services/loginService.ts";
import type { RequestHandler } from "express";
import type { IUpgradeClient, IUpgradeFromClient } from "../../types/inventoryTypes/inventoryTypes.ts";
import {
    addCrewShipFusionPoints,
    addFusionPoints,
    addMiscItem,
    addMods,
    getInventory2,
    updateCredits
} from "../../services/inventoryService.ts";
import { broadcastInventoryUpdate } from "../../services/wsService.ts";
import { convertFromLegacyFingerprint, fromOid } from "../../helpers/inventoryHelpers.ts";
import gameToBuildVersionInt from "../../constants/gameToBuildVersionInt.ts";
import { getFusionCoreTypeName } from "../../services/itemDataService.ts";

export const artifactsController: RequestHandler = async (req, res) => {
    const account = await getAccountForRequest(req);
    const artifactsData = getJSONfromString<IArtifactsRequest>(String(req.body));

    const { Upgrade, LevelDiff, Cost, FusionPointCost, Consumed, Fingerprint } = artifactsData;

    const inventory = await getInventory2(
        account._id,
        "Upgrades",
        "MiscItems",
        "RawUpgrades",
        "infiniteCredits",
        "RegularCredits",
        "infiniteEndo",
        "FusionPoints",
        "infiniteDirac",
        "CrewShipFusionPoints"
    );
    const { Upgrades } = inventory;
    const { ItemType, UpgradeFingerprint, ItemId } = Upgrade;

    const buildVersion = getBuildVersion(req, account);
    if (buildVersion >= gameToBuildVersionInt["18.18.0"]) {
        const useDiracForFusion =
            buildVersion < gameToBuildVersionInt["29.10.0"] &&
            Upgrade.ItemType.startsWith("/Lotus/Upgrades/Mods/Railjack/");
        const safeUpgradeFingerprint = UpgradeFingerprint || '{"lvl":0}';
        const parsedUpgradeFingerprint = JSON.parse(safeUpgradeFingerprint) as { lvl: number; variant?: number };
        parsedUpgradeFingerprint.lvl += LevelDiff;
        if (artifactsData.VariantFusion !== undefined) {
            parsedUpgradeFingerprint.variant = artifactsData.VariantFusion;
            addMiscItem(inventory, "/Lotus/Types/Items/MiscItems/FoilModUnlocker", -1);
        }
        const stringifiedUpgradeFingerprint = JSON.stringify(parsedUpgradeFingerprint);

        let itemId = fromOid(ItemId);
        let itemIndex = Upgrades.findIndex(upgrade => upgrade._id.equals(itemId));

        if (itemIndex !== -1) {
            Upgrades[itemIndex].UpgradeFingerprint = stringifiedUpgradeFingerprint;
        } else {
            itemIndex =
                Upgrades.push({
                    UpgradeFingerprint: stringifiedUpgradeFingerprint,
                    ItemType
                }) - 1;
            itemId = Upgrades[itemIndex]._id.toString();

            addMods(inventory, [{ ItemType, ItemCount: -1 }]);
        }

        updateCredits(inventory, Cost);

        if (useDiracForFusion) {
            addCrewShipFusionPoints(inventory, -FusionPointCost);
        } else {
            addFusionPoints(inventory, -FusionPointCost);
        }

        if (artifactsData.LegendaryFusion) {
            addMods(inventory, [
                {
                    ItemType: "/Lotus/Upgrades/Mods/Fusers/LegendaryModFuser",
                    ItemCount: -1
                }
            ]);
        }

        await inventory.save();

        res.send(itemId);
    } else {
        // Pre-U18.18.0 uses the old pre-Endo fusion system which uses a different UpgradeFingerprint format
        // that has to be converted and consumes upgrades in the fusion proccess
        const safeUpgradeFingerprint = convertFromLegacyFingerprint(Fingerprint ?? "lvl=0|");
        const parsedUpgradeFingerprint = JSON.parse(safeUpgradeFingerprint) as { lvl: number };
        if (LevelDiff) {
            parsedUpgradeFingerprint.lvl += LevelDiff;
        }
        const stringifiedUpgradeFingerprint = JSON.stringify(parsedUpgradeFingerprint);

        let target: (typeof Upgrades)[number] | undefined;

        // Old clients keep using the RawUpgrades id for a mod after it was moved to Upgrades, so fall back to matching the fingerprint.
        const findUpgrade = (
            upgrade: Pick<IUpgradeFromClient, "ItemType" | "ItemId" | "UpgradeFingerprint">
        ): typeof target => {
            const byId = Upgrades.id(fromOid(upgrade.ItemId));
            if (byId) {
                return byId;
            }
            const fingerprint = convertFromLegacyFingerprint(upgrade.UpgradeFingerprint || "lvl=0|");
            if (
                fingerprint == '{"lvl":0}' &&
                inventory.RawUpgrades.some(x => x.ItemType == upgrade.ItemType && x.ItemCount > 0)
            ) {
                return undefined;
            }
            return Upgrades.find(
                x =>
                    x !== target &&
                    x.ItemType == upgrade.ItemType &&
                    (x.UpgradeFingerprint || '{"lvl":0}') == fingerprint
            );
        };

        target = findUpgrade(Upgrade);
        if (target) {
            target.UpgradeFingerprint = stringifiedUpgradeFingerprint;
        } else {
            target =
                Upgrades[
                    Upgrades.push({
                        UpgradeFingerprint: stringifiedUpgradeFingerprint,
                        ItemType
                    }) - 1
                ];

            addMods(inventory, [{ ItemType, ItemCount: -1 }]);
        }

        const itemId = target._id.toString();

        if (!inventory.infiniteCredits) {
            inventory.RegularCredits -= Cost;
        }
        if (Consumed && Consumed.length > 0) {
            for (const upgrade of Consumed) {
                const consumed = findUpgrade(upgrade);
                // The client does not send the expected information about the mods, so we have to check if it's an Upgrade or RawUpgrade manually.
                if (
                    buildVersion < gameToBuildVersionInt["13.2.0"] &&
                    upgrade.ItemType.includes("ModFuser") &&
                    !upgrade.ItemType.includes("Legendary")
                ) {
                    // Handle using Fusion Cores in pre-U13.2.0 clients.
                    const fingerprint = convertFromLegacyFingerprint((upgrade.UpgradeFingerprint ||= "lvl=0|"));
                    addMods(inventory, [
                        {
                            ItemType: getFusionCoreTypeName(upgrade.ItemType, fingerprint),
                            ItemCount: -1
                        }
                    ]);
                } else if (consumed) {
                    Upgrades.pull({ _id: consumed._id });
                } else {
                    const count = upgrade.ItemCount ?? 1; // Builds older than U12 don't have ItemCount.
                    addMods(inventory, [
                        {
                            ItemType: upgrade.ItemType,
                            ItemCount: -count
                        }
                    ]);
                }
            }
        }

        await inventory.save();

        res.send(itemId);
    }

    broadcastInventoryUpdate(req);
};

interface IArtifactsRequest {
    Upgrade: IUpgradeClient;
    LevelDiff: number;
    Cost: number;
    FusionPointCost: number;
    LegendaryFusion?: boolean;
    Fingerprint?: string;
    Consumed?: IUpgradeFromClient[];
    VariantFusion?: number;
}

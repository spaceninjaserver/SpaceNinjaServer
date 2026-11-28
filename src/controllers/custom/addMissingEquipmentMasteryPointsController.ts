import type { RequestHandler } from "express";
import { ExportSentinels, ExportWarframes, ExportWeapons } from "warframe-public-export-plus";
import { getInventory2 } from "../../services/inventoryService.ts";
import { getMaxLevelCap } from "../../services/itemDataService.ts";
import { getAccountIdForRequest } from "../../services/loginService.ts";
import { broadcastInventoryUpdate } from "../../services/wsService.ts";
import { modularWeaponTypes, xpEarningParts } from "../../helpers/modularWeaponHelper.ts";

const getMasterableItems = (): Record<string, number> => {
    const items: Record<string, number> = {};
    const add = (uniqueName: string, multiplier: number): void => {
        const rank = getMaxLevelCap(uniqueName);
        items[uniqueName] = multiplier * rank * rank;
    };
    for (const [uniqueName, item] of Object.entries(ExportWarframes)) {
        if (item.productCategory != "SpecialItems") {
            add(uniqueName, 1000);
        }
    }
    for (const [uniqueName, item] of Object.entries(ExportSentinels)) {
        if (
            item.productCategory == "Sentinels" ||
            item.productCategory == "KubrowPets" ||
            item.productCategory == "SpecialItems"
        ) {
            add(uniqueName, 1000);
        }
    }
    for (const [uniqueName, item] of Object.entries(ExportWeapons)) {
        if (item.partType) {
            if (item.partType in xpEarningParts && !uniqueName.split("/")[7]?.startsWith("PvPVariant")) {
                add(uniqueName, xpEarningParts[item.partType]);
            }
        } else if (
            item.totalDamage !== 0 &&
            !(uniqueName in modularWeaponTypes) &&
            (item.productCategory == "LongGuns" ||
                item.productCategory == "Pistols" ||
                item.productCategory == "Melee" ||
                item.productCategory == "SpaceGuns" ||
                item.productCategory == "SpaceMelee" ||
                item.productCategory == "SentinelWeapons")
        ) {
            add(uniqueName, 500);
        }
    }
    return items;
};

export const addMissingEquipmentMasteryPointsController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const inventory = await getInventory2(accountId, "XPInfo");
    let count = 0;
    for (const [ItemType, XP] of Object.entries(getMasterableItems())) {
        const entry = inventory.XPInfo.find(x => x.ItemType == ItemType);
        if (!entry) {
            inventory.XPInfo.push({ ItemType, XP });
            ++count;
        } else if (entry.XP < XP) {
            entry.XP = XP;
            ++count;
        }
    }
    if (count == 0) {
        res.json({ count });
        return;
    }
    await inventory.save();
    res.json({ count });
    broadcastInventoryUpdate(req);
};

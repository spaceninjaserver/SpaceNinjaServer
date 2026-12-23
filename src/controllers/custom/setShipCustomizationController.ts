import { getAccountIdForRequest } from "../../services/loginService.ts";
import { getShip } from "../../services/shipService.ts";
import type { RequestHandler } from "express";
import { broadcastInventoryUpdate } from "../../services/wsService.ts";
import { ExportFlavour, ExportGear } from "warframe-public-export-plus";
import { Types } from "mongoose";

export const setShipCustomizationController: RequestHandler = async (req, res) => {
    const accountId = await getAccountIdForRequest(req);
    const { oid, skin, sumdali, airSupportPower } = req.body as ISetShipCustomizationRequest;
    if (skin && !(skin in ExportFlavour && ExportFlavour[skin].base == "/Lotus/Types/Items/ShipExteriorSkinItem")) {
        res.status(400).send(`${skin} is not a landing craft skin`).end();
        return;
    }
    if (
        airSupportPower &&
        !(
            airSupportPower in ExportGear &&
            ExportGear[airSupportPower].parentName == "/Lotus/Types/Restoratives/LisetBaseAirSupportPower"
        )
    ) {
        res.status(400).send(`${airSupportPower} is not an air support power`).end();
        return;
    }
    if (
        sumdali &&
        !(sumdali in ExportFlavour && ExportFlavour[sumdali].base == "/Lotus/Types/Items/ShipAttachmentItem")
    ) {
        res.status(400).send(`${sumdali} is not a sumdali`).end();
        return;
    }
    const ship = await getShip(new Types.ObjectId(oid));
    if (!ship.ShipOwnerId.equals(accountId)) {
        res.status(403).end();
        return;
    }
    ship.SkinFlavourItem = skin || undefined;
    ship.ShipAttachments = sumdali ? { HOOD_ORNAMENT: sumdali } : undefined;
    ship.AirSupportPower = airSupportPower || undefined;
    await ship.save();
    res.end();
    broadcastInventoryUpdate(req);
};

interface ISetShipCustomizationRequest {
    oid: string;
    skin: string;
    sumdali: string;
    airSupportPower: string;
}

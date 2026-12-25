import type { RequestHandler } from "express";
import type { IMessageClient } from "../../types/inboxTypes.ts";
import { Inbox } from "../../models/inboxModel.ts";
import {
    createMessage,
    deleteAllMessagesRead,
    deleteAllMessagesReadNonCin,
    deleteMessageRead,
    exportInboxMessage,
    getMessagesSorted,
    goalEventMessagesByTag,
    readMessage,
    type IMessageCreationTemplate
} from "../../services/inboxService.ts";
import { getAccountForRequest, getBuildVersion, type TAccountDocument } from "../../services/loginService.ts";
import { logger } from "../../utils/logger.ts";
import type { IOid } from "../../types/commonTypes.ts";
import { config } from "../../services/configService.ts";
import {
    getBaroNode,
    getBaroTimes,
    getEvilBaro,
    getWorldState,
    populateConstructionEvents
} from "../../services/worldStateService.ts";
import { fromMongoDate } from "../../helpers/inventoryHelpers.ts";
import { Types } from "mongoose";
import gameToBuildVersionInt from "../../constants/gameToBuildVersionInt.ts";

export const inboxController: RequestHandler = async (req, res) => {
    const { deleteId, lastMessage: latestClientMessageId, messageId } = req.query;

    const account = await getAccountForRequest(req);
    const buildVersion = getBuildVersion(req, account);

    if (deleteId) {
        if (deleteId === "DeleteAllRead") {
            await deleteAllMessagesRead(account._id);
        } else if (deleteId === "DeleteAllReadNonCin") {
            await deleteAllMessagesReadNonCin(account._id);
        } else {
            await deleteMessageRead(parseOid(deleteId as string));
        }
        res.status(200).end();
    } else if (messageId) {
        const message = await Inbox.findById(parseOid(messageId as string));
        if (!message) {
            // in this case, we must send a 200 response to avoid softlocking the client
            logger.warn(`client just read a message we don't know (anymore), attachments will not be received`);
            res.end();
            return;
        }
        const inventoryChanges = await readMessage(account, message, buildVersion);
        if (inventoryChanges) {
            res.json({ InventoryChanges: inventoryChanges });
        } else {
            res.end();
        }
    } else if (latestClientMessageId) {
        await createNewEventMessages(account, buildVersion);
        const newMessages = await getMessagesSorted(
            account._id,
            buildVersion,
            parseOid(latestClientMessageId as string)
        );

        if (newMessages.length === 0) {
            res.send("no-new");
            return;
        }

        res.json({ Inbox: newMessages.map(x => exportInboxMessage(x, buildVersion)) satisfies IMessageClient[] });
    } else {
        //newly created event messages must be newer than account.LatestEventMessageDate
        await createNewEventMessages(account, buildVersion);
        const messages = await getMessagesSorted(account._id, buildVersion);
        const inbox = messages.map(x => exportInboxMessage(x, buildVersion));
        res.json({ Inbox: inbox satisfies IMessageClient[] });
    }
};

const claimEventMessage = (account: TAccountDocument, key: string): boolean => {
    account.receivedEventMessages ??= [];
    if (account.receivedEventMessages.includes(key)) {
        return false;
    }
    account.receivedEventMessages.push(key);
    return true;
};

const createNewEventMessages = async (account: TAccountDocument, buildVersion: number): Promise<void> => {
    const newEventMessages: IMessageCreationTemplate[] = [];

    // Baro
    const { baroIndex, baroStart, baroActualStart, baroEnd } = getBaroTimes();
    const evilBaro = getEvilBaro(buildVersion);
    if (Date.now() >= baroActualStart && account.LatestEventMessageDate.getTime() < baroActualStart) {
        newEventMessages.push({
            sndr: "/Lotus/Language/G1Quests/VoidTraderName",
            sub: "/Lotus/Language/CommunityMessages/VoidTraderAppearanceTitle",
            msg: "/Lotus/Language/CommunityMessages/VoidTraderAppearanceMessage",
            icon: "/Lotus/Interface/Icons/Npcs/BaroKiTeerPortrait.png",
            transmission: "",
            startDate: new Date(baroActualStart),
            endDate: new Date(baroEnd),
            CrossPlatform: true,
            arg: [
                {
                    Key: "NODE_NAME",
                    Tag: getBaroNode(baroIndex, buildVersion)
                }
            ],
            date: new Date(baroActualStart),
            minBuildVersion: gameToBuildVersionInt["18.18.0"], // Baro was introduced in U15.6. Unclear when exactly this inbox message was introduced, tho.
            ...evilBaro?.week.message
        });
    }
    if (
        evilBaro?.event.endingMessage &&
        evilBaro.stage == evilBaro.event.weeks.length &&
        Date.now() >= baroStart &&
        account.LatestEventMessageDate.getTime() < baroStart
    ) {
        newEventMessages.push({
            startDate: new Date(baroStart),
            endDate: new Date(baroActualStart),
            CrossPlatform: true,
            date: new Date(baroStart),
            ...evilBaro.event.endingMessage
        });
    }

    if (config.worldState?.creditBoostMultiplier && claimEventMessage(account, "creditBoost")) {
        newEventMessages.push({
            globaUpgradeId: new Types.ObjectId("5b23106f283a555109666672"),
            sndr: "/Lotus/Language/Menu/Mailbox_WarframeSender",
            sub: "/Lotus/Language/Items/EventDoubleCreditsName",
            msg: "/Lotus/Language/Items/EventDoubleCreditsDesc",
            icon: "/Lotus/Interface/Icons/Npcs/Lotus_d.png",
            startDate: new Date(),
            CrossPlatform: true,
            minBuildVersion: gameToBuildVersionInt["10.3.3"]
        });
    }
    if (config.worldState?.affinityBoostMultiplier && claimEventMessage(account, "affinityBoost")) {
        newEventMessages.push({
            globaUpgradeId: new Types.ObjectId("5b23106f283a555109666673"),
            sndr: "/Lotus/Language/Menu/Mailbox_WarframeSender",
            sub: "/Lotus/Language/Items/EventDoubleAffinityName",
            msg: "/Lotus/Language/Items/EventDoubleAffinityDesc",
            icon: "/Lotus/Interface/Icons/Npcs/Lotus_d.png",
            startDate: new Date(),
            CrossPlatform: true,
            minBuildVersion: gameToBuildVersionInt["10.3.3"]
        });
    }
    if (config.worldState?.resourceBoostMultiplier && claimEventMessage(account, "resourceBoost")) {
        newEventMessages.push({
            globaUpgradeId: new Types.ObjectId("5b23106f283a555109666674"),
            sndr: "/Lotus/Language/Menu/Mailbox_WarframeSender",
            sub: "/Lotus/Language/Items/EventDoubleResourceName",
            msg: "/Lotus/Language/Items/EventDoubleResourceDesc",
            icon: "/Lotus/Interface/Icons/Npcs/Lotus_d.png",
            startDate: new Date(),
            CrossPlatform: true,
            minBuildVersion: gameToBuildVersionInt["21.0.0"]
        });
    }
    if (config.worldState?.galleonOfGhouls && claimEventMessage(account, "galleonOfGhouls")) {
        newEventMessages.push({
            sndr: "/Lotus/Language/Bosses/BossCouncilorVayHek",
            sub: "/Lotus/Language/Events/GalleonRobberyIntroMsgTitle",
            msg: "/Lotus/Language/Events/GalleonRobberyIntroMsgDesc",
            icon: "/Lotus/Interface/Icons/Npcs/VayHekPortrait.png",
            transmission: "/Lotus/Sounds/Dialog/GalleonOfGhouls/DGhoulsWeekOneInbox0010VayHek",
            att: ["/Lotus/Upgrades/Skins/Events/OgrisOldSchool"],
            startDate: new Date(),
            goalTag: "GalleonRobbery",
            minBuildVersion: gameToBuildVersionInt["38.5.11"]
        });
    }
    if (config.worldState?.bloodOfPerita && claimEventMessage(account, "bloodOfPerita")) {
        newEventMessages.push({
            sndr: "/Lotus/Language/1999/MessengerRoatheName",
            sub: "/Lotus/Language/TauPrequel/TauPrequelFinal/RoathesValorIntroInboxTitle",
            msg: "/Lotus/Language/TauPrequel/TauPrequelFinal/RoathesValorIntroInbox",
            icon: "/Lotus/Interface/Icons/Npcs/Roathe.png",
            startDate: new Date(),
            transmission: "/Lotus/Sounds/Dialog/Tau/RoatheEventOutroInbox/DRoatheEventIntroInbox0010Roathe",
            QuestReq: "/Lotus/Types/Keys/TauPrequel/TauPrequelQuestKeyChain",
            minBuildVersion: gameToBuildVersionInt["41.0.0"]
        });
    }
    if (config.worldState?.longShadow && claimEventMessage(account, "longShadow")) {
        newEventMessages.push({
            sndr: "/Lotus/Language/Menu/Mailbox_WarframeSender",
            sub: "/Lotus/Language/G1Quests/ProjectNightwatchTacAlertCommunityMsgTitle",
            msg: "/Lotus/Language/G1Quests/ProjectNightwatchTacAlertCommunityMsgDesc",
            icon: "/Lotus/Interface/Icons/Npcs/Lotus_d.png",
            startDate: new Date(),
            goalTag: "NightwatchTacAlert"
        });
    }
    if (config.worldState?.operationAtramentum && claimEventMessage(account, "operationAtramentum")) {
        newEventMessages.push({
            sndr: "/Lotus/Language/Shadowgrapher/ZorbaName",
            sub: "/Lotus/Language/Shadowgrapher/ShadowgrapherEventInboxSubject",
            msg: "/Lotus/Language/Shadowgrapher/ShadowgrapherEventInboxBody",
            icon: "/Lotus/Interface/Icons/Npcs/Syndicates/Zorba.png",
            transmission: "/Lotus/Sounds/Dialog/Shadowgrapher/Vendor/DSGInbox0011AspirantZorba",
            startDate: new Date(),
            QuestReq: "/Lotus/Types/Keys/PriestFrameQuest/PriestQuestKeyChain",
            CrossPlatform: true,
            minBuildVersion: gameToBuildVersionInt["42.0.0"]
        });
    }
    if (config.worldState?.breedingGrounds && claimEventMessage(account, "breedingGrounds")) {
        newEventMessages.push({
            sndr: "/Lotus/Language/Menu/Mailbox_WarframeSender",
            sub: "/Lotus/Language/G1Quests/HiveEventLotusInboxTitle",
            msg: "/Lotus/Language/G1Quests/HiveEventLotusInboxDesc",
            icon: "/Lotus/Interface/Icons/Npcs/Lotus_d.png",
            startDate: new Date(),
            CrossPlatform: true,
            minBuildVersion: gameToBuildVersionInt["14.0.0"]
        });
    }
    if (
        config.worldState?.pyrusProject &&
        buildVersion >= gameToBuildVersionInt["23.6.0"] &&
        buildVersion < gameToBuildVersionInt["29.10.0"] &&
        claimEventMessage(account, "pyrusProject")
    ) {
        newEventMessages.push({
            sndr: "/Lotus/Language/Syndicates/SteelMeridianName",
            sub: "/Lotus/Language/RelayReconstruction/RelayReconIntroSubject",
            msg: "/Lotus/Language/RelayReconstruction/RelayReconIntroBody",
            icon: "/Lotus/Interface/Icons/Player/Syndicates/SteelMeridianAvatar.png",
            transmission: "/Lotus/Sounds/Dialog/RelayReconstruction/DCressaIntro0010SteelM",
            att: ["/Lotus/StoreItems/Types/Recipes/Components/RelayThermicStrutBlueprint"],
            startDate: new Date(),
            CrossPlatform: true,
            minBuildVersion: gameToBuildVersionInt["23.6.0"]
        });
    }
    if (config.worldState?.epochOperationTaubound && claimEventMessage(account, "epochOperationTaubound")) {
        newEventMessages.push({
            sndr: "/Lotus/Language/Menu/Mailbox_WarframeSender",
            sub: "/Lotus/Language/TauPrologue/ErisMortemEventInboxSubject",
            msg: "/Lotus/Language/TauPrologue/ErisMortemEventInboxBody",
            icon: "/Lotus/Interface/Icons/Npcs/Lotus_d.png",
            startDate: new Date(),
            lowPrioNewPlayers: true,
            CrossPlatform: true,
            transmission: "/Lotus/Sounds/Dialog/RoadToTau/DErisMortem0560Lotus",
            QuestReq: "/Lotus/Types/Keys/VorsPrize/VorsPrizeQuestKeyChain",
            minBuildVersion: gameToBuildVersionInt["44.1.2"]
        });
    }

    const worldState = getWorldState(undefined, false);
    await populateConstructionEvents(worldState);
    for (const goal of worldState.Goals) {
        if (goal.Tag in goalEventMessagesByTag) {
            const activation = fromMongoDate(goal.Activation);
            if (account.LatestEventMessageDate < activation) {
                newEventMessages.push({
                    ...goalEventMessagesByTag[goal.Tag].start,
                    startDate: activation,
                    endDate: fromMongoDate(goal.Expiry),
                    date: activation
                });
            }
        }
    }

    if (newEventMessages.length === 0) {
        return;
    }

    await createMessage(account._id, newEventMessages);

    const latestEventMessage = newEventMessages.reduce((prev, current) =>
        prev.startDate! > current.startDate! ? prev : current
    );
    account.LatestEventMessageDate = new Date(latestEventMessage.startDate!);
    await account.save();
};

// 33.6.0 has query arguments like lastMessage={"$oid":"68112baebf192e786d1502bb"} instead of lastMessage=68112baebf192e786d1502bb
const parseOid = (oid: string): string => {
    if (oid[0] == "{") {
        return (JSON.parse(oid) as IOid).$oid;
    }
    return oid;
};

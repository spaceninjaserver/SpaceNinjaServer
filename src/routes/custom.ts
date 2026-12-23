import express from "express";

import { tunablesController } from "../controllers/custom/tunablesController.ts";
import { equipmentFeaturesController } from "../controllers/custom/equipmentFeaturesController.ts";
import { exportController } from "../controllers/custom/exportController.ts";
import { getItemListsController } from "../controllers/custom/getItemListsController.ts";
import { getWebuiDataController } from "../controllers/custom/getWebuiDataController.ts";
import { pushArchonCrystalUpgradeController } from "../controllers/custom/pushArchonCrystalUpgradeController.ts";
import { popArchonCrystalUpgradeController } from "../controllers/custom/popArchonCrystalUpgradeController.ts";
import { deleteAccountController } from "../controllers/custom/deleteAccountController.ts";
import { getNameController } from "../controllers/custom/getNameController.ts";
import { getAccountInfoController } from "../controllers/custom/getAccountInfoController.ts";
import { getGuildController } from "../controllers/custom/getGuildController.ts";
import { getAllianceController } from "../controllers/custom/getAllianceController.ts";
import { renameAccountController } from "../controllers/custom/renameAccountController.ts";
import { changePasswordController } from "../controllers/custom/changePasswordController.ts";
import { changeEmailController } from "../controllers/custom/changeEmailController.ts";
import { ircDroppedController } from "../controllers/custom/ircDroppedController.ts";
import { hubDroppedController } from "../controllers/custom/hubDroppedController.ts";
import { unlockAllIntrinsicsController } from "../controllers/custom/unlockAllIntrinsicsController.ts";
import { addMissingMaxRankModsController } from "../controllers/custom/addMissingMaxRankModsController.ts";
import { addMissingEquipmentMasteryPointsController } from "../controllers/custom/addMissingEquipmentMasteryPointsController.ts";
import { webuiFileChangeDetectedController } from "../controllers/custom/webuiFileChangeDetectedController.ts";
import { completeAllMissionsController } from "../controllers/custom/completeAllMissionsController.ts";
import { addMissingHelminthBlueprintsController } from "../controllers/custom/addMissingHelminthBlueprintsController.ts";
import { addMissingDangerRoomsController } from "../controllers/custom/addMissingDangerRoomsController.ts";
import { addMissingClanAffinityController } from "../controllers/custom/addMissingClanAffinityController.ts";
import { maxPlexusController } from "../controllers/custom/maxPlexusController.ts";
import { markAllAsReadController } from "../controllers/custom/markAllAsReadController.ts";
import { unlockAllFocusSchoolsController } from "../controllers/custom/unlockAllFocusSchoolsController.ts";
import { unlockAllJobChainBountiesController } from "../controllers/custom/unlockAllJobChainBountiesController.ts";
import { unlockAllSimarisResearchEntriesController } from "../controllers/custom/unlockAllSimarisResearchEntriesController.ts";
import { unlockAllScansController } from "../controllers/custom/unlockAllScansController.ts";
import { unlockAllShipFeaturesController } from "../controllers/custom/unlockAllShipFeaturesController.ts";
import { unlockAllCapturaScenesController } from "../controllers/custom/unlockAllCapturaScenesController.ts";
import { removeCustomizationController } from "../controllers/custom/removeCustomizationController.ts";
import { removeIsNewController } from "../controllers/custom/removeIsNewController.ts";
import { removeItemsController } from "../controllers/custom/removeItemsController.ts";
import { retroactivelyApplyCheatController } from "../controllers/api/retroactivelyApplyCheatController.ts";
import { retroactivelyApplyGuildCheatController } from "../controllers/custom/retroactivelyApplyGuildCheatController.ts";
import { getRegisteredLosersController } from "../controllers/custom/getRegisteredLosersController.ts";

import { abilityOverrideController } from "../controllers/custom/abilityOverrideController.ts";
import { createMessageController } from "../controllers/custom/createMessageController.ts";
import { resetIceBladeChampionController } from "../controllers/custom/resetIceBladeChampionController.ts";
import {
    getFeaturedGuildsController,
    setFeaturedGuildController
} from "../controllers/custom/featuredGuildsController.ts";
import { addCurrencyController } from "../controllers/custom/addCurrencyController.ts";
import { addItemsController } from "../controllers/custom/addItemsController.ts";
import {
    addTechProjectController,
    completeTechProjectsController,
    fundTechProjectController,
    removeTechProjectController
} from "../controllers/custom/techProjectController.ts";
import { addVaultTypeCountController } from "../controllers/custom/addVaultTypeCountController.ts";
import { addXpController } from "../controllers/custom/addXpController.ts";
import { importController } from "../controllers/custom/importController.ts";
import { manageQuestsController } from "../controllers/custom/manageQuestsController.ts";
import { setEvolutionProgressController } from "../controllers/custom/setEvolutionProgressController.ts";
import { setSyndicateStandingController } from "../controllers/custom/setSyndicateStandingController.ts";
import { setSupportedSyndicateController } from "../controllers/custom/setSupportedSyndicateController.ts";
import { getNightwaveTagController } from "../controllers/custom/getNightwaveTagController.ts";
import { setBoosterController } from "../controllers/custom/setBoosterController.ts";
import { updateFingerprintController } from "../controllers/custom/updateFingerprintController.ts";
import { unlockLevelCapController } from "../controllers/custom/unlockLevelCapController.ts";
import { changeModularPartsController } from "../controllers/custom/changeModularPartsController.ts";
import { setInvigorationController } from "../controllers/custom/setInvigorationController.ts";
import { setUmbraEchoesController } from "../controllers/custom/setUmbraEchoesController.ts";
import { setPetStatsController } from "../controllers/custom/setPetStatsController.ts";
import { setShipCustomizationController } from "../controllers/custom/setShipCustomizationController.ts";
import { setAccountCheatController } from "../controllers/custom/setAccountCheatController.ts";
import { setGuildCheatController } from "../controllers/custom/setGuildCheatController.ts";

import { getConfigController, setConfigController } from "../controllers/custom/configController.ts";

const customRouter = express.Router();

customRouter.get("/tunables.json", tunablesController);
customRouter.get("/equipmentFeatures", equipmentFeaturesController);
customRouter.get("/export", exportController);
customRouter.get("/getItemLists", getItemListsController);
customRouter.get("/getWebuiData", getWebuiDataController);
customRouter.get("/pushArchonCrystalUpgrade", pushArchonCrystalUpgradeController);
customRouter.get("/popArchonCrystalUpgrade", popArchonCrystalUpgradeController);
customRouter.get("/deleteAccount", deleteAccountController);
customRouter.get("/getName", getNameController);
customRouter.get("/getAccountInfo", getAccountInfoController);
customRouter.get("/getGuild", getGuildController);
customRouter.get("/getAlliance", getAllianceController);
customRouter.get("/renameAccount", renameAccountController);
customRouter.get("/ircDropped", ircDroppedController);
customRouter.get("/hubDropped", hubDroppedController);
customRouter.get("/unlockAllIntrinsics", unlockAllIntrinsicsController);
customRouter.get("/addMissingMaxRankMods", addMissingMaxRankModsController);
customRouter.get("/addMissingEquipmentMasteryPoints", addMissingEquipmentMasteryPointsController);
customRouter.get("/webuiFileChangeDetected", webuiFileChangeDetectedController);
customRouter.get("/completeAllMissions", completeAllMissionsController);
customRouter.get("/addMissingHelminthBlueprints", addMissingHelminthBlueprintsController);
customRouter.get("/addMissingDangerRooms", addMissingDangerRoomsController);
customRouter.get("/addMissingClanAffinity", addMissingClanAffinityController);
customRouter.get("/maxPlexus", maxPlexusController);
customRouter.get("/markAllAsRead", markAllAsReadController);
customRouter.get("/unlockAllFocusSchools", unlockAllFocusSchoolsController);
customRouter.get("/unlockAllJobChainBounties", unlockAllJobChainBountiesController);
customRouter.get("/unlockAllSimarisResearchEntries", unlockAllSimarisResearchEntriesController);
customRouter.get("/unlockAllScans", unlockAllScansController);
customRouter.get("/resetIceBladeChampion", resetIceBladeChampionController);
customRouter.get("/featuredGuilds", getFeaturedGuildsController);
customRouter.post("/featuredGuilds", setFeaturedGuildController);
customRouter.get("/unlockAllShipFeatures", unlockAllShipFeaturesController);
customRouter.get("/unlockAllCapturaScenes", unlockAllCapturaScenesController);
customRouter.get("/removeCustomization", removeCustomizationController);
customRouter.get("/removeIsNew", removeIsNewController);
customRouter.get("/removeItems", removeItemsController);
customRouter.get("/retroactivelyApplyCheat", retroactivelyApplyCheatController);
customRouter.get("/retroactivelyApplyGuildCheat", retroactivelyApplyGuildCheatController);
customRouter.get("/getRegisteredLosers", getRegisteredLosersController);
customRouter.get("/getNightwaveTag", getNightwaveTagController);

customRouter.post("/abilityOverride", abilityOverrideController);
customRouter.post("/createMessage", createMessageController);
customRouter.post("/addCurrency", addCurrencyController);
customRouter.post("/addItems", addItemsController);
customRouter.post("/addTechProject", addTechProjectController);
customRouter.post("/removeTechProject", removeTechProjectController);
customRouter.post("/addVaultTypeCount", addVaultTypeCountController);
customRouter.post("/fundTechProject", fundTechProjectController);
customRouter.post("/completeTechProject", completeTechProjectsController);
customRouter.post("/addXp", addXpController);
customRouter.post("/import", importController);
customRouter.post("/manageQuests", manageQuestsController);
customRouter.post("/setEvolutionProgress", setEvolutionProgressController);
customRouter.post("/setSyndicateStanding", setSyndicateStandingController);
customRouter.post("/setSupportedSyndicate", setSupportedSyndicateController);
customRouter.post("/setBooster", setBoosterController);
customRouter.post("/updateFingerprint", updateFingerprintController);
customRouter.post("/unlockLevelCap", unlockLevelCapController);
customRouter.post("/changeModularParts", changeModularPartsController);
customRouter.post("/setInvigoration", setInvigorationController);
customRouter.post("/setUmbraEchoes", setUmbraEchoesController);
customRouter.post("/setPetStats", setPetStatsController);
customRouter.post("/setShipCustomization", setShipCustomizationController);
customRouter.post("/setAccountCheat", setAccountCheatController);
customRouter.post("/setGuildCheat", setGuildCheatController);

customRouter.post("/changePassword", changePasswordController);
customRouter.post("/changeEmail", changeEmailController);

customRouter.post("/getConfig", getConfigController);
customRouter.post("/setConfig", setConfigController);

export { customRouter };

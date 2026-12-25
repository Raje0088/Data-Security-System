const express = require("express");
const router = express.Router();
const { checkPermissions } = require("../middleware/checkPermission.js")
const { GenerateClientSerialNumber, searchByClientId, searchAllClientsThroughQuery,
     createClient, updateClient, getCheckClientIdPresent, filterClientData, CheckClientIdforExcelSheet,deactivateClientData,activateClientData ,deleteClientDBData} = require("../controllers/clientController.js")

const { updateDataMergeAndDelete } = require("../controllers/DuplicateAndMergeDataController.js")
const {
    getClientsAssignedToEmployee,
    checkAlreadyDataExist,
    verifyClient,
    getClientWorkflow,
    createClientWorkflow,
    updateClientWorkflow,
    getClientVisitHistory,
    updateClientReminderOutcome,
    deactivateClientWorkflow,
    verifyClientWorkflow,
} = require("../controllers/clientController");
router.get("/assigned-clients/:userId", getClientsAssignedToEmployee);


router.get("/generate-serial-client-id", GenerateClientSerialNumber)
// router.post("/create-client-detail",createClient);
// router.get("/search-client-history", getClientHistory)

// router.post("/create-client-detail",createClient)
router.post("/create-client-detail", createClient)
router.put("/update-client/:id", updateClient);

//to check is client id present in client db or not
router.get("/check-clientid-present/:id", getCheckClientIdPresent)
router.get("/search-client-id/:id", searchByClientId)
router.get("/search-allclient-match", searchAllClientsThroughQuery)
router.post("/filter-clientdata", filterClientData)
router.get("/checkclientIdforexcelsheet/:id", CheckClientIdforExcelSheet)
router.put("/deactivate-client/:id", deactivateClientData)
router.put("/activate-client/:id", activateClientData)
router.post("/check-already-exist", checkAlreadyDataExist)
router.put("/verified/:id",verifyClient)
router.delete("/delete-allclientIds",deleteClientDBData)
router.post("/updateclient-merge-delete", updateDataMergeAndDelete)

// Consolidated ClientPage workflow endpoints
router.get("/workflow/:clientId", getClientWorkflow)
router.post("/workflow", createClientWorkflow)
router.put("/workflow/:clientId", updateClientWorkflow)
router.get("/workflow/:clientId/visits", getClientVisitHistory)
router.patch("/workflow/:clientId/reminders/:reminderId", updateClientReminderOutcome)
router.put("/workflow/:clientId/deactivate", deactivateClientWorkflow)
router.put("/workflow/:clientId/verify", verifyClientWorkflow)

module.exports = router;
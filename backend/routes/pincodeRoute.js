const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path")
const { authMiddleware, authMiddlewareWithQueryToken } = require("../middleware/authMiddleware.js")
const { requireModuleAccess } = require("../middleware/rbacMiddleware.js")
const { RBAC_MODULES } = require("../config/rbac.js")
const { updateLatterPincode,filterPincodeForAssignTask, fetchPlaceRawDB, deleteLatterPincode,updateStateDistrictName, getStateDistrictName,searchPincode, getLatterPincode,sampleExcelFile, getStateDistrictVillageName, createPincode } = require("../controllers/pincodeControler.js")
const {getFilterState} = require("../utils/filterArea.js")
const { uploadPincodeExcel } = require("../ZDUMPING/pincodeController.js")

const requireSettings = [authMiddleware, requireModuleAccess(RBAC_MODULES.SETTINGS)];
const requireSettingsSSE = [authMiddlewareWithQueryToken, requireModuleAccess(RBAC_MODULES.SETTINGS)];

router.get("/search-pincode", searchPincode)
router.get("/fetch-pincode-rawdb", fetchPlaceRawDB)
router.get("/search-getplaces", getStateDistrictVillageName)

router.post("/create-pincode", ...requireSettings, createPincode);
router.put("/update-pincode", ...requireSettings, updateLatterPincode);
router.get("/search-pincode-setting", ...requireSettings, getLatterPincode);
router.delete("/delete-pincode-setting", ...requireSettings, deleteLatterPincode);

router.put("/update-area-name", ...requireSettings, updateStateDistrictName)
router.get("/area-list", ...requireSettings, getStateDistrictName)

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "./ZDUMPING/files");
    },
    filename: function (req, file, cb) {
        const uniqueName = Date.now() + path.extname(file.originalname);
        cb(null, uniqueName);
    },
});

const upload = multer({ storage });

router.post("/dump", ...requireSettings, upload.single("excelPincode"), (req, res) => {
    const filename = req.file.filename;
    res.status(202).json({ message: "Upload received", filename })
});
router.get("/progress/:filename", ...requireSettingsSSE, uploadPincodeExcel);
router.get("/sampleFile", ...requireSettings, sampleExcelFile);
router.get("/assign-task-pincode", ...requireSettings, filterPincodeForAssignTask);

//----------REDIS AREA FILTER USING HERE -----------------------
router.post("/filter-area",getFilterState)


module.exports = router;
const express = require("express");
const { authMiddleware } = require("../middleware/authMiddleware");
const controller = require("../controllers/geography.controller");

const router = express.Router();

router.use(authMiddleware);

router.get("/countries", controller.getCountries);
router.get("/states", controller.getStates);
router.get("/districts", controller.getDistricts);
router.get("/cities", controller.getCities);
router.get("/pincodes", controller.getPincodes);

module.exports = router;

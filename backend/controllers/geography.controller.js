const { sendSuccess } = require("../utils/apiResponse");
const geographyRepo = require("../repositories/geography.repository");

async function getCountries(req, res) {
  const data = await geographyRepo.listCountries();
  return sendSuccess(res, { message: "Countries fetched successfully", data });
}

async function getStates(req, res) {
  const data = await geographyRepo.listStatesByCountry(req.query.countryId);
  return sendSuccess(res, { message: "States fetched successfully", data });
}

async function getDistricts(req, res) {
  const data = await geographyRepo.listDistrictsByState(req.query.stateId);
  return sendSuccess(res, { message: "Districts fetched successfully", data });
}

async function getCities(req, res) {
  const data = await geographyRepo.listCitiesByDistrict(req.query.districtId);
  return sendSuccess(res, { message: "Cities fetched successfully", data });
}

async function getPincodes(req, res) {
  const data = await geographyRepo.listPincodesByCity(req.query.cityId);
  return sendSuccess(res, { message: "Pincodes fetched successfully", data });
}

module.exports = {
  getCountries,
  getStates,
  getDistricts,
  getCities,
  getPincodes,
};

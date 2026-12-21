const mongoose = require("mongoose");
const { AppError } = require("../utils/AppError");

function toObjectId(id, fieldName) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw AppError.badRequest(`Invalid ${fieldName}`);
  }
  return new mongoose.Types.ObjectId(id);
}

function getDb() {
  const db = mongoose.connection.db;
  if (!db) {
    throw AppError.internal("Database connection is not ready");
  }
  return db;
}

async function listCountries() {
  const rows = await getDb()
    .collection("countrymodels")
    .find({}, { projection: { _id: 1, country_db: 1 } })
    .sort({ country_db: 1 })
    .toArray();

  return rows.map((row) => ({ id: String(row._id), name: row.country_db }));
}

async function listStatesByCountry(countryId) {
  const oid = toObjectId(countryId, "countryId");
  const rows = await getDb()
    .collection("statemodels")
    .find({ countryId_db: oid }, { projection: { _id: 1, stateName_db: 1 } })
    .sort({ stateName_db: 1 })
    .toArray();

  return rows.map((row) => ({ id: String(row._id), name: row.stateName_db }));
}

async function listDistrictsByState(stateId) {
  const oid = toObjectId(stateId, "stateId");
  const rows = await getDb()
    .collection("districtmodels")
    .find({ stateId_db: oid }, { projection: { _id: 1, districtName_db: 1 } })
    .sort({ districtName_db: 1 })
    .toArray();

  return rows.map((row) => ({ id: String(row._id), name: row.districtName_db }));
}

async function listCitiesByDistrict(districtId) {
  const oid = toObjectId(districtId, "districtId");
  const rows = await getDb()
    .collection("citymodels")
    .find({ districtId_db: oid }, { projection: { _id: 1, cityName_db: 1 } })
    .sort({ cityName_db: 1 })
    .toArray();

  return rows.map((row) => ({ id: String(row._id), name: row.cityName_db }));
}

async function listPincodesByCity(cityId) {
  const oid = toObjectId(cityId, "cityId");
  const rows = await getDb()
    .collection("npincodemodels")
    .find({ cityId_db: oid }, { projection: { _id: 1, pincode_db: 1 } })
    .sort({ pincode_db: 1 })
    .toArray();

  return rows.map((row) => ({ id: String(row._id), name: row.pincode_db }));
}

module.exports = {
  listCountries,
  listStatesByCountry,
  listDistrictsByState,
  listCitiesByDistrict,
  listPincodesByCity,
};

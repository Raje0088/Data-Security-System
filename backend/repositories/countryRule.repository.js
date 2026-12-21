const { CountryRuleEngineModel } = require("../models/mongo/countryRuleEngine.model");

async function upsertCountryRule({ countryId, countryCode, hierarchy, isActive }) {
  return CountryRuleEngineModel.findOneAndUpdate(
    { countryId },
    {
      $set: {
        countryCode,
        hierarchy,
        isActive,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).lean();
}

async function findRuleByCountryId(countryId) {
  return CountryRuleEngineModel.findOne({ countryId, isActive: true }).lean();
}

async function findRuleByCountryCode(countryCode) {
  return CountryRuleEngineModel.findOne({
    countryCode: String(countryCode).toUpperCase().trim(),
    isActive: true,
  }).lean();
}

async function findAllRules() {
  return CountryRuleEngineModel.find().sort({ countryCode: 1 }).lean();
}

module.exports = {
  upsertCountryRule,
  findRuleByCountryId,
  findRuleByCountryCode,
  findAllRules,
};

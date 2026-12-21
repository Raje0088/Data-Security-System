const mongoose = require("mongoose");
const { REGION_LEVEL_LIST } = require("../../config/constants");

const hierarchyItemSchema = new mongoose.Schema(
  {
    level: {
      type: String,
      enum: REGION_LEVEL_LIST,
      required: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    required: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const countryRuleEngineSchema = new mongoose.Schema(
  {
    countryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "countryModel",
      required: true,
      unique: true,
    },
    countryCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
    },
    hierarchy: {
      type: [hierarchyItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "hierarchy must contain at least one level",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "countryRuleEngines",
  }
);

const CountryRuleEngineModel =
  mongoose.models.CountryRuleEngine ||
  mongoose.model("CountryRuleEngine", countryRuleEngineSchema);

module.exports = {
  CountryRuleEngineModel,
};

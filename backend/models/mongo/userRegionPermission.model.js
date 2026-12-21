const mongoose = require("mongoose");
const { REGION_LEVEL_LIST, ROLES } = require("../../config/constants");

const userRegionPermissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserModel",
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "assignProductModel",
      required: true,
      index: true,
    },
    roleType: {
      type: String,
      enum: [ROLES.ADMIN, ROLES.EXECUTIVE],
      required: true,
      lowercase: true,
      trim: true,
    },
    regionType: {
      type: String,
      enum: REGION_LEVEL_LIST,
      required: true,
      lowercase: true,
      trim: true,
    },
    regionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    // Materialized path from top level down to regionId (e.g., [countryId, stateId, districtId])
    pathIds: {
      type: [mongoose.Schema.Types.ObjectId],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "pathIds must contain at least one ObjectId",
      },
    },
    // Flexible action map (view, create, update, delete, plus future keys without DB migration)
    actions: {
      type: Map,
      of: Boolean,
      default: {},
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserModel",
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "userregionwisepermissionmodels",
  }
);

userRegionPermissionSchema.index({ userId: 1, productId: 1, regionId: 1 });
userRegionPermissionSchema.index({ productId: 1, pathIds: 1, isActive: 1 });
userRegionPermissionSchema.index({ productId: 1, regionId: 1, isActive: 1 });

const UserRegionPermissionModel =
  mongoose.models.UserRegionPermission ||
  mongoose.model("UserRegionPermission", userRegionPermissionSchema);

module.exports = {
  UserRegionPermissionModel,
};

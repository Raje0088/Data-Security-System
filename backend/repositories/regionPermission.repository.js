const mongoose = require("mongoose");
// Ensure referenced model schema is registered before .populate("productId")
require("../models/setting");
const { UserRegionPermissionModel } = require("../models/mongo/userRegionPermission.model");

const REGION_LOOKUP_CONFIG = Object.freeze({
  country: { collection: "countrymodels", nameField: "country_db" },
  state: { collection: "statemodels", nameField: "stateName_db" },
  district: { collection: "districtmodels", nameField: "districtName_db" },
  city: { collection: "citymodels", nameField: "cityName_db" },
  pincode: { collection: "npincodemodels", nameField: "pincode_db" },
});

async function createOrUpdateAssignment({
  userId,
  productId,
  roleType,
  regionType,
  regionId,
  pathIds,
  actions,
  assignedBy,
}) {
  return UserRegionPermissionModel.findOneAndUpdate(
    { userId, productId, regionId },
    {
      $set: {
        roleType,
        regionType,
        pathIds,
        actions,
        assignedBy,
        isActive: true,
      },
    },
    { new: true, upsert: true, runValidators: true }
  )
    .populate("userId", "name generateUniqueId roleType")
    .populate("productId", "assign_product_name")
    .lean();
}

async function findById(id) {
  return UserRegionPermissionModel.findById(id)
    .populate("userId", "name generateUniqueId roleType")
    .populate("productId", "assign_product_name")
    .lean();
}

async function updateById(id, updateFields) {
  const setPayload = {};
  if (updateFields.actions !== undefined) {
    setPayload.actions = updateFields.actions;
  }
  if (updateFields.isActive !== undefined) {
    setPayload.isActive = updateFields.isActive;
  }
  if (updateFields.regionType !== undefined) {
    setPayload.regionType = updateFields.regionType;
  }
  if (updateFields.regionId !== undefined) {
    setPayload.regionId = updateFields.regionId;
  }
  if (updateFields.pathIds !== undefined) {
    setPayload.pathIds = updateFields.pathIds;
  }

  return UserRegionPermissionModel.findByIdAndUpdate(
    id,
    { $set: setPayload },
    { new: true, runValidators: true }
  )
    .populate("userId", "name generateUniqueId roleType")
    .populate("productId", "assign_product_name")
    .lean();
}

async function deleteById(id) {
  return UserRegionPermissionModel.findByIdAndDelete(id).lean();
}

async function findList(filters = {}) {
  const query = {};
  if (filters.userId) query.userId = filters.userId;
  if (filters.productId) query.productId = filters.productId;
  if (filters.regionType) query.regionType = filters.regionType;
  if (filters.isActive !== undefined) query.isActive = filters.isActive;

  return UserRegionPermissionModel.find(query)
    .populate("userId", "name generateUniqueId roleType")
    .populate("productId", "assign_product_name")
    .sort({ createdAt: -1 })
    .lean();
}

/**
 * Resolves both readable region names and full hierarchy breadcrumbs
 * (e.g., "INDIA > MAHARASHTRA > KOLHAPUR > Kapshi > 416214") in batched queries
 * (at most one query per geography level across all docs).
 */
async function resolveRegionDetails(docs = []) {
  const nameMap = new Map();
  const pathMap = new Map();
  const db = mongoose.connection.db;
  if (!db || docs.length === 0) {
    return { nameMap, pathMap };
  }

  // Load active country hierarchy rules once (tiny collection)
  const rules = await db.collection("countryRuleEngines").find({}).toArray();
  const ruleByCountryId = new Map(
    rules.map((r) => [
      String(r.countryId),
      (r.hierarchy || []).slice().sort((a, b) => a.order - b.order).map((h) => h.level),
    ])
  );

  const idsByType = {};
  const addId = (regionType, id) => {
    if (!regionType || !id || !REGION_LOOKUP_CONFIG[regionType]) return;
    if (!idsByType[regionType]) idsByType[regionType] = new Map();
    idsByType[regionType].set(String(id), id);
  };

  for (const doc of docs) {
    addId(doc.regionType, doc.regionId);
    const path = Array.isArray(doc.pathIds) ? doc.pathIds : [];
    if (path.length === 0) continue;

    const levels = ruleByCountryId.get(String(path[0])) || [
      "country",
      "state",
      "district",
      "city",
      "pincode",
    ];
    path.forEach((id, idx) => {
      if (levels[idx]) addId(levels[idx], id);
    });
  }

  const nodeNames = new Map();
  await Promise.all(
    Object.entries(idsByType).map(async ([regionType, idMap]) => {
      const { collection, nameField } = REGION_LOOKUP_CONFIG[regionType];
      const rows = await db
        .collection(collection)
        .find(
          { _id: { $in: Array.from(idMap.values()) } },
          { projection: { [nameField]: 1 } }
        )
        .toArray();
      for (const row of rows) {
        const label = row[nameField] || null;
        nameMap.set(String(row._id), label);
        nodeNames.set(String(row._id), label);
      }
    })
  );

  for (const doc of docs) {
    const path = Array.isArray(doc.pathIds) ? doc.pathIds : [];
    const labels = path.map((id) => nodeNames.get(String(id))).filter(Boolean);
    if (labels.length > 0) {
      pathMap.set(String(doc._id), labels.join(" > "));
    }
  }

  return { nameMap, pathMap };
}

async function resolveRegionNames(docs = []) {
  const { nameMap } = await resolveRegionDetails(docs);
  return nameMap;
}

/**
 * Finds all active assignments for a product that overlap with the target region path:
 * 1) Parent covers child (existing.regionId in target pathIds)
 * 2) Child inside parent (existing.pathIds contains target regionId)
 */
async function findOverlappingAssignments({ productId, regionId, pathIds, excludeUserId = null }) {
  const query = {
    productId,
    isActive: true,
    $or: [
      { regionId: { $in: pathIds } },
      { pathIds: regionId },
    ],
  };

  if (excludeUserId) {
    query.userId = { $ne: excludeUserId };
  }

  return UserRegionPermissionModel.find(query)
    .populate("userId", "name generateUniqueId roleType")
    .lean();
}

/**
 * Finds active assignments for a user + product whose region covers any node in pathIds.
 */
async function findCoveringAssignmentsForUser({ userId, productId, pathIds }) {
  return UserRegionPermissionModel.find({
    userId,
    productId,
    isActive: true,
    regionId: { $in: pathIds },
  }).lean();
}

/**
 * Finds any active owners covering a region path for a product (used for popup messages).
 */
async function findOwnersCoveringPath({ productId, pathIds, excludeUserId = null }) {
  const query = {
    productId,
    isActive: true,
    regionId: { $in: pathIds },
  };
  if (excludeUserId) {
    query.userId = { $ne: excludeUserId };
  }
  return UserRegionPermissionModel.find(query)
    .populate("userId", "name generateUniqueId roleType")
    .lean();
}

module.exports = {
  createOrUpdateAssignment,
  findById,
  updateById,
  deleteById,
  findList,
  resolveRegionNames,
  resolveRegionDetails,
  findOverlappingAssignments,
  findCoveringAssignmentsForUser,
  findOwnersCoveringPath,
};

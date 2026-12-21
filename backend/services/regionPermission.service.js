const { UserModel } = require("../models/user");
const { ROLES, HTTP_STATUS, ERROR_CODES } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const {
  isValidObjectId,
  toRegionPermissionDTO,
  toCountryRuleDTO,
  mapActionsToPlainObject,
} = require("../dto/permission.dto");
const countryRuleRepo = require("../repositories/countryRule.repository");
const permissionRepo = require("../repositories/regionPermission.repository");

/**
 * Resolves either a Mongo ObjectId string or a generateUniqueId string (e.g., "SA")
 * into a lean UserModel document.
 */
async function resolveUser(identifier) {
  if (!identifier) {
    throw AppError.badRequest(MESSAGES.PERMISSION.USER_ID_MISSING);
  }

  const query = isValidObjectId(identifier)
    ? { _id: identifier }
    : { generateUniqueId: identifier };

  const user = await UserModel.findOne(query)
    .select("_id name generateUniqueId roleType")
    .lean();

  if (!user) {
    throw AppError.notFound(MESSAGES.PERMISSION.USER_NOT_FOUND);
  }

  return user;
}

function normalizeRole(roleType) {
  return String(roleType || "").toLowerCase().trim();
}

function summarizeOverlap(doc, regionNameMap = null, regionPathMap = null) {
  const permissionId = String(doc._id);
  const regionId = String(doc.regionId);
  return {
    permissionId,
    userId: doc.userId ? String(doc.userId._id || doc.userId) : null,
    userName: doc.userId?.name || "Unknown",
    userUniqueId: doc.userId?.generateUniqueId || null,
    roleType: doc.roleType,
    regionType: doc.regionType,
    regionId,
    regionName: regionNameMap ? regionNameMap.get(regionId) || null : null,
    regionPath: regionPathMap ? regionPathMap.get(permissionId) || null : null,
    actions: mapActionsToPlainObject(doc.actions),
  };
}

async function formatOverlaps(docs) {
  if (!docs || docs.length === 0) return [];
  const { nameMap, pathMap } = await permissionRepo.resolveRegionDetails(docs);
  return docs.map((doc) => summarizeOverlap(doc, nameMap, pathMap));
}

async function saveCountryRule(payload) {
  const saved = await countryRuleRepo.upsertCountryRule(payload);
  return toCountryRuleDTO(saved);
}

async function getCountryRule(identifier) {
  const doc = isValidObjectId(identifier)
    ? await countryRuleRepo.findRuleByCountryId(identifier)
    : await countryRuleRepo.findRuleByCountryCode(identifier);

  if (!doc) {
    throw AppError.notFound(MESSAGES.PERMISSION.COUNTRY_RULE_NOT_FOUND);
  }
  return toCountryRuleDTO(doc);
}

async function listCountryRules() {
  const docs = await countryRuleRepo.findAllRules();
  return docs.map(toCountryRuleDTO);
}

async function checkOverlap({ productId, regionId, pathIds, excludeUserId }) {
  let resolvedExcludeId = null;
  if (excludeUserId) {
    const excludedUser = await resolveUser(excludeUserId);
    resolvedExcludeId = excludedUser._id;
  }

  const overlappingDocs = await permissionRepo.findOverlappingAssignments({
    productId,
    regionId,
    pathIds,
    excludeUserId: resolvedExcludeId,
  });

  const overlaps = await formatOverlaps(overlappingDocs);
  return {
    hasOverlap: overlaps.length > 0,
    overlaps,
  };
}

async function assignRegionPermission(payload, actor) {
  const targetUser = await resolveUser(payload.userId);
  const targetRole = normalizeRole(targetUser.roleType);

  if (targetRole === ROLES.SUPERADMIN) {
    throw AppError.badRequest("Superadmin already has full access to all products and regions");
  }

  if (![ROLES.ADMIN, ROLES.EXECUTIVE].includes(targetRole)) {
    throw AppError.badRequest(`Unsupported user role: ${targetUser.roleType}`);
  }

  const overlappingDocs = await permissionRepo.findOverlappingAssignments({
    productId: payload.productId,
    regionId: payload.regionId,
    pathIds: payload.pathIds,
    excludeUserId: targetUser._id,
  });
  const overlaps = await formatOverlaps(overlappingDocs);

  if (overlaps.length > 0 && !payload.allowOverlap) {
    throw new AppError(
      "This region is already assigned. Confirm to share it anyway.",
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      { overlaps }
    );
  }

  let assignedBy = null;
  if (actor?.userId) {
    const actorUser = await resolveUser(actor.userId);
    assignedBy = actorUser._id;
  }

  const saved = await permissionRepo.createOrUpdateAssignment({
    userId: targetUser._id,
    productId: payload.productId,
    roleType: targetRole,
    regionType: payload.regionType,
    regionId: payload.regionId,
    pathIds: payload.pathIds,
    actions: payload.actions,
    assignedBy,
  });

  return {
    permission: toRegionPermissionDTO(saved),
    hasOverlap: overlaps.length > 0,
    overlaps,
  };
}

async function listRegionPermissions(queryFilters = {}) {
  const filters = {};

  if (queryFilters.userId) {
    const user = await resolveUser(queryFilters.userId);
    filters.userId = user._id;
  }
  if (queryFilters.productId) {
    if (!isValidObjectId(queryFilters.productId)) {
      throw AppError.badRequest("Invalid productId");
    }
    filters.productId = queryFilters.productId;
  }
  if (queryFilters.regionType) {
    filters.regionType = String(queryFilters.regionType).toLowerCase().trim();
  }
  if (queryFilters.isActive !== undefined) {
    filters.isActive = queryFilters.isActive === "true" || queryFilters.isActive === true;
  }

  const docs = await permissionRepo.findList(filters);
  const { nameMap, pathMap } = await permissionRepo.resolveRegionDetails(docs);
  return docs.map((doc) => toRegionPermissionDTO(doc, nameMap, pathMap));
}

async function updateRegionPermission(id, updateFields) {
  if (!isValidObjectId(id)) {
    throw AppError.badRequest("Invalid permission id");
  }
  const updated = await permissionRepo.updateById(id, updateFields);
  if (!updated) {
    throw AppError.notFound(MESSAGES.PERMISSION.NOT_FOUND);
  }
  const { nameMap, pathMap } = await permissionRepo.resolveRegionDetails([updated]);
  return toRegionPermissionDTO(updated, nameMap, pathMap);
}

async function deleteRegionPermission(id) {
  if (!isValidObjectId(id)) {
    throw AppError.badRequest("Invalid permission id");
  }
  const deleted = await permissionRepo.deleteById(id);
  if (!deleted) {
    throw AppError.notFound(MESSAGES.PERMISSION.NOT_FOUND);
  }
  return toRegionPermissionDTO(deleted);
}

/**
 * Checks whether the authenticated user can perform `action` on `(productId, pathIds)`.
 * Returns clear owner info when denied so the UI can show the exact popup message.
 */
async function checkRegionAccess({ productId, pathIds, action }, actor) {
  const actorRole = normalizeRole(actor?.roleType);

  if (actorRole === ROLES.SUPERADMIN) {
    return {
      allowed: true,
      bypassedAsSuperadmin: true,
      message: MESSAGES.PERMISSION.ACCESS_ALLOWED,
      assignedTo: [],
    };
  }

  const actorUser = await resolveUser(actor?.userId);
  const coveringDocs = await permissionRepo.findCoveringAssignmentsForUser({
    userId: actorUser._id,
    productId,
    pathIds,
  });

  if (coveringDocs.length > 0) {
    const hasAction = coveringDocs.some((doc) => {
      const actions = mapActionsToPlainObject(doc.actions);
      return actions[action] === true;
    });

    if (hasAction) {
      return {
        allowed: true,
        bypassedAsSuperadmin: false,
        message: MESSAGES.PERMISSION.ACCESS_ALLOWED,
        assignedTo: [],
      };
    }

    return {
      allowed: false,
      reason: "ACTION_DENIED",
      message: MESSAGES.PERMISSION.ACCESS_DENIED_ACTION(action),
      assignedTo: [],
    };
  }

  const otherOwners = await permissionRepo.findOwnersCoveringPath({
    productId,
    pathIds,
    excludeUserId: actorUser._id,
  });

  const formattedOwners = await formatOverlaps(otherOwners);
  return {
    allowed: false,
    reason: formattedOwners.length > 0 ? "ASSIGNED_TO_OTHER" : "UNASSIGNED",
    message:
      formattedOwners.length > 0
        ? `This region is assigned to ${formattedOwners.map((o) => o.userName || "another user").join(", ")}`
        : MESSAGES.PERMISSION.ACCESS_DENIED_UNASSIGNED,
    assignedTo: formattedOwners,
  };
}

async function bulkAssignRegionPermissions(payload, actor) {
  const targetUser = await resolveUser(payload.userId);
  const targetRole = normalizeRole(targetUser.roleType);

  if (targetRole === ROLES.SUPERADMIN) {
    throw AppError.badRequest("Superadmin already has full access to all products and regions");
  }

  if (![ROLES.ADMIN, ROLES.EXECUTIVE].includes(targetRole)) {
    throw AppError.badRequest(`Unsupported user role: ${targetUser.roleType}`);
  }

  // Deduplicate overlaps across all submitted items so the UI shows one warning popup
  const overlapMap = new Map();
  for (const item of payload.items) {
    const overlappingDocs = await permissionRepo.findOverlappingAssignments({
      productId: payload.productId,
      regionId: item.regionId,
      pathIds: item.pathIds,
      excludeUserId: targetUser._id,
    });
    for (const doc of overlappingDocs) {
      overlapMap.set(String(doc._id), doc);
    }
  }
  const overlaps = await formatOverlaps(Array.from(overlapMap.values()));

  if (overlaps.length > 0 && !payload.allowOverlap) {
    throw new AppError(
      "One or more selected regions are already assigned. Do you want to share them anyway?",
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      { overlaps }
    );
  }

  let assignedBy = null;
  if (actor?.userId) {
    const actorUser = await resolveUser(actor.userId);
    assignedBy = actorUser._id;
  }

  const savedDocs = await Promise.all(
    payload.items.map((item) =>
      permissionRepo.createOrUpdateAssignment({
        userId: targetUser._id,
        productId: payload.productId,
        roleType: targetRole,
        regionType: item.regionType,
        regionId: item.regionId,
        pathIds: item.pathIds,
        actions: item.actions,
        assignedBy,
      })
    )
  );

  const { nameMap, pathMap } = await permissionRepo.resolveRegionDetails(savedDocs);
  return {
    permissions: savedDocs.map((doc) => toRegionPermissionDTO(doc, nameMap, pathMap)),
    savedCount: savedDocs.length,
    hasOverlap: overlaps.length > 0,
    overlaps,
  };
}

module.exports = {
  saveCountryRule,
  getCountryRule,
  listCountryRules,
  checkOverlap,
  assignRegionPermission,
  bulkAssignRegionPermissions,
  listRegionPermissions,
  updateRegionPermission,
  deleteRegionPermission,
  checkRegionAccess,
};

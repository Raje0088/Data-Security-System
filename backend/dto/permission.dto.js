const mongoose = require("mongoose");
const { REGION_LEVEL_LIST, PERMISSION_ACTION_LIST } = require("../config/constants");
const { AppError } = require("../utils/AppError");

// Maps lowercase action keys back to their canonical camelCase form (e.g., "editinfo" -> "editInfo")
const CANONICAL_ACTION_MAP = new Map(
  PERMISSION_ACTION_LIST.map((action) => [action.toLowerCase(), action])
);

function resolveActionKey(rawKey) {
  return CANONICAL_ACTION_MAP.get(String(rawKey || "").toLowerCase().trim()) || null;
}

function isValidObjectId(value) {
  return typeof value === "string" && mongoose.Types.ObjectId.isValid(value);
}

function assertObjectId(value, fieldName) {
  if (!isValidObjectId(value)) {
    throw AppError.badRequest(`Invalid ${fieldName}`);
  }
  return value;
}

/**
 * Validates and normalizes an action map against the flexible PERMISSION_ACTIONS registry.
 * Converts any unknown action key into a 400 error so typos never save silently.
 */
function parseActions(rawActions = {}) {
  if (!rawActions || typeof rawActions !== "object" || Array.isArray(rawActions)) {
    throw AppError.badRequest("actions must be an object of boolean flags");
  }

  const normalized = {};
  for (const [key, value] of Object.entries(rawActions)) {
    const actionKey = resolveActionKey(key);
    if (!actionKey) {
      throw AppError.badRequest(
        `Unknown permission action: ${key}. Allowed: ${PERMISSION_ACTION_LIST.join(", ")}`
      );
    }
    if (typeof value !== "boolean") {
      throw AppError.badRequest(`Permission action '${key}' must be a boolean`);
    }
    normalized[actionKey] = value;
  }

  return normalized;
}

function parsePathIds(rawPathIds) {
  if (!Array.isArray(rawPathIds) || rawPathIds.length === 0) {
    throw AppError.badRequest("pathIds must be a non-empty array of ObjectIds");
  }
  return rawPathIds.map((id, idx) => assertObjectId(id, `pathIds[${idx}]`));
}

function parseAssignPermissionDTO(body = {}) {
  const userId = body.userId ? String(body.userId).trim() : "";
  if (!userId) {
    throw AppError.badRequest("userId is required");
  }

  const productId = assertObjectId(body.productId, "productId");
  const regionType = String(body.regionType || "").toLowerCase().trim();
  if (!REGION_LEVEL_LIST.includes(regionType)) {
    throw AppError.badRequest(`regionType must be one of: ${REGION_LEVEL_LIST.join(", ")}`);
  }

  const regionId = assertObjectId(body.regionId, "regionId");
  const pathIds = parsePathIds(body.pathIds);

  if (!pathIds.includes(regionId)) {
    throw AppError.badRequest("pathIds must include regionId");
  }

  const actions = parseActions(body.actions);
  const allowOverlap = Boolean(body.allowOverlap);

  return {
    userId,
    productId,
    regionType,
    regionId,
    pathIds,
    actions,
    allowOverlap,
  };
}

function parseUpdatePermissionDTO(body = {}) {
  const dto = {};

  if (body.actions !== undefined) {
    dto.actions = parseActions(body.actions);
  }
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      throw AppError.badRequest("isActive must be a boolean");
    }
    dto.isActive = body.isActive;
  }

  const hasRegionUpdate =
    body.regionType !== undefined ||
    body.regionId !== undefined ||
    body.pathIds !== undefined;

  if (hasRegionUpdate) {
    const regionType = String(body.regionType || "").toLowerCase().trim();
    if (!REGION_LEVEL_LIST.includes(regionType)) {
      throw AppError.badRequest(`regionType must be one of: ${REGION_LEVEL_LIST.join(", ")}`);
    }
    const regionId = assertObjectId(body.regionId, "regionId");
    const pathIds = parsePathIds(body.pathIds);
    if (!pathIds.includes(regionId)) {
      throw AppError.badRequest("pathIds must include regionId");
    }
    dto.regionType = regionType;
    dto.regionId = regionId;
    dto.pathIds = pathIds;
  }

  if (Object.keys(dto).length === 0) {
    throw AppError.badRequest(
      "Provide at least one field to update (actions, isActive, or regionType/regionId/pathIds)"
    );
  }

  return dto;
}

function parseOverlapCheckDTO(body = {}) {
  const productId = assertObjectId(body.productId, "productId");
  const regionId = assertObjectId(body.regionId, "regionId");
  const pathIds = parsePathIds(body.pathIds);
  const excludeUserId = body.excludeUserId ? String(body.excludeUserId).trim() : null;

  return { productId, regionId, pathIds, excludeUserId };
}

function parseAccessCheckDTO(body = {}) {
  const productId = assertObjectId(body.productId, "productId");
  const pathIds = parsePathIds(body.pathIds);
  const action = resolveActionKey(body.action || "view");

  if (!action) {
    throw AppError.badRequest(
      `Unknown permission action: ${body.action}. Allowed: ${PERMISSION_ACTION_LIST.join(", ")}`
    );
  }

  return { productId, pathIds, action };
}

function parseCountryRuleDTO(body = {}) {
  const countryId = assertObjectId(body.countryId, "countryId");
  const countryCode = String(body.countryCode || "").toUpperCase().trim();
  if (!countryCode) {
    throw AppError.badRequest("countryCode is required");
  }

  if (!Array.isArray(body.hierarchy) || body.hierarchy.length === 0) {
    throw AppError.badRequest("hierarchy must be a non-empty array");
  }

  const hierarchy = body.hierarchy.map((item, idx) => {
    const level = String(item?.level || "").toLowerCase().trim();
    if (!REGION_LEVEL_LIST.includes(level)) {
      throw AppError.badRequest(`Invalid hierarchy level at index ${idx}: ${item?.level}`);
    }
    const label = String(item?.label || "").trim();
    if (!label) {
      throw AppError.badRequest(`hierarchy[${idx}].label is required`);
    }
    return {
      level,
      label,
      required: Boolean(item.required),
      order: typeof item.order === "number" ? item.order : idx,
    };
  });

  const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
  return { countryId, countryCode, hierarchy, isActive };
}

function mapActionsToPlainObject(actions) {
  if (!actions) return {};
  if (actions instanceof Map) {
    return Object.fromEntries(actions.entries());
  }
  return { ...actions };
}

function toRegionPermissionDTO(doc, regionNameMap = null, regionPathMap = null) {
  if (!doc) return null;
  const id = String(doc._id);
  const regionId = doc.regionId ? String(doc.regionId) : null;
  return {
    id,
    userId: doc.userId ? String(doc.userId._id || doc.userId) : null,
    userName: doc.userId?.name || undefined,
    userUniqueId: doc.userId?.generateUniqueId || undefined,
    productId: doc.productId ? String(doc.productId._id || doc.productId) : null,
    productName: doc.productId?.assign_product_name || undefined,
    roleType: doc.roleType,
    regionType: doc.regionType,
    regionId,
    regionName: regionNameMap && regionId ? regionNameMap.get(regionId) || undefined : undefined,
    regionPath: regionPathMap ? regionPathMap.get(id) || undefined : undefined,
    pathIds: Array.isArray(doc.pathIds) ? doc.pathIds.map(String) : [],
    actions: mapActionsToPlainObject(doc.actions),
    assignedBy: doc.assignedBy ? String(doc.assignedBy._id || doc.assignedBy) : null,
    isActive: doc.isActive !== false,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toCountryRuleDTO(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    countryId: String(doc.countryId),
    countryCode: doc.countryCode,
    hierarchy: (doc.hierarchy || []).slice().sort((a, b) => a.order - b.order),
    isActive: doc.isActive !== false,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function parseBulkAssignPermissionDTO(body = {}) {
  const userId = body.userId ? String(body.userId).trim() : "";
  if (!userId) {
    throw AppError.badRequest("userId is required");
  }

  const productId = assertObjectId(body.productId, "productId");
  const allowOverlap = Boolean(body.allowOverlap);

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw AppError.badRequest("items must be a non-empty array");
  }

  const items = body.items.map((item, idx) => {
    const regionType = String(item?.regionType || "").toLowerCase().trim();
    if (!REGION_LEVEL_LIST.includes(regionType)) {
      throw AppError.badRequest(
        `items[${idx}].regionType must be one of: ${REGION_LEVEL_LIST.join(", ")}`
      );
    }

    const regionId = assertObjectId(item?.regionId, `items[${idx}].regionId`);
    const pathIds = parsePathIds(item?.pathIds);
    if (!pathIds.includes(regionId)) {
      throw AppError.badRequest(`items[${idx}].pathIds must include regionId`);
    }

    const actions = parseActions(item?.actions);
    return { regionType, regionId, pathIds, actions };
  });

  return { userId, productId, items, allowOverlap };
}

module.exports = {
  isValidObjectId,
  parseAssignPermissionDTO,
  parseBulkAssignPermissionDTO,
  parseUpdatePermissionDTO,
  parseOverlapCheckDTO,
  parseAccessCheckDTO,
  parseCountryRuleDTO,
  toRegionPermissionDTO,
  toCountryRuleDTO,
  mapActionsToPlainObject,
};

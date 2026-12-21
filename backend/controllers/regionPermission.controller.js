const { ROLES } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const {
  parseAssignPermissionDTO,
  parseBulkAssignPermissionDTO,
  parseUpdatePermissionDTO,
  parseOverlapCheckDTO,
  parseAccessCheckDTO,
  parseCountryRuleDTO,
} = require("../dto/permission.dto");
const permissionService = require("../services/regionPermission.service");

function requireSuperadmin(req, res, next) {
  const role = String(req.user?.roleType || "").toLowerCase().trim();
  if (role !== ROLES.SUPERADMIN) {
    return next(AppError.forbidden(MESSAGES.PERMISSION.SUPERADMIN_ONLY));
  }
  return next();
}

async function saveCountryRule(req, res) {
  const dto = parseCountryRuleDTO(req.body);
  const rule = await permissionService.saveCountryRule(dto);
  return sendSuccess(res, {
    message: MESSAGES.PERMISSION.COUNTRY_RULE_SAVED,
    data: rule,
  });
}

async function listCountryRules(req, res) {
  const rules = await permissionService.listCountryRules();
  return sendSuccess(res, {
    message: MESSAGES.PERMISSION.COUNTRY_RULE_FETCHED,
    data: rules,
  });
}

async function getCountryRule(req, res) {
  const rule = await permissionService.getCountryRule(req.params.country);
  return sendSuccess(res, {
    message: MESSAGES.PERMISSION.COUNTRY_RULE_FETCHED,
    data: rule,
  });
}

async function checkOverlap(req, res) {
  const dto = parseOverlapCheckDTO(req.body);
  const result = await permissionService.checkOverlap(dto);
  return sendSuccess(res, {
    message: MESSAGES.PERMISSION.OVERLAP_CHECKED,
    data: result,
  });
}

async function assignPermission(req, res) {
  const dto = parseAssignPermissionDTO(req.body);
  const result = await permissionService.assignRegionPermission(dto, req.user);
  return sendCreated(res, {
    message: result.hasOverlap
      ? MESSAGES.PERMISSION.ASSIGNED_WITH_OVERLAP
      : MESSAGES.PERMISSION.ASSIGNED,
    data: result,
  });
}

async function listPermissions(req, res) {
  const permissions = await permissionService.listRegionPermissions(req.query);
  return sendSuccess(res, {
    message: MESSAGES.PERMISSION.LIST_FETCHED,
    data: permissions,
    meta: { total: permissions.length },
  });
}

async function updatePermission(req, res) {
  const dto = parseUpdatePermissionDTO(req.body);
  const updated = await permissionService.updateRegionPermission(req.params.id, dto);
  return sendSuccess(res, {
    message: MESSAGES.PERMISSION.UPDATED,
    data: updated,
  });
}

async function deletePermission(req, res) {
  const deleted = await permissionService.deleteRegionPermission(req.params.id);
  return sendSuccess(res, {
    message: MESSAGES.PERMISSION.DELETED,
    data: deleted,
  });
}

async function checkAccess(req, res) {
  const dto = parseAccessCheckDTO(req.body);
  const result = await permissionService.checkRegionAccess(dto, req.user);
  return sendSuccess(res, {
    message: result.message,
    data: result,
  });
}

async function bulkAssignPermissions(req, res) {
  const dto = parseBulkAssignPermissionDTO(req.body);
  const result = await permissionService.bulkAssignRegionPermissions(dto, req.user);
  return sendCreated(res, {
    message: result.hasOverlap
      ? MESSAGES.PERMISSION.ASSIGNED_WITH_OVERLAP
      : MESSAGES.PERMISSION.ASSIGNED,
    data: result,
  });
}

module.exports = {
  requireSuperadmin,
  saveCountryRule,
  listCountryRules,
  getCountryRule,
  checkOverlap,
  assignPermission,
  bulkAssignPermissions,
  listPermissions,
  updatePermission,
  deletePermission,
  checkAccess,
};

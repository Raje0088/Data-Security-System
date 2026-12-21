/**
 * JS equivalent of permission.types.ts — provides JSDoc typedefs for autocomplete and clarity.
 *
 * @typedef {"country" | "state" | "district" | "city" | "pincode"} RegionLevel
 * @typedef {"superadmin" | "admin" | "executive"} RoleType
 *
 * @typedef {Object} HierarchyLevelRule
 * @property {RegionLevel} level - Hierarchy level identifier
 * @property {string} label - UI display label (e.g., "State" for IN, "Emirate" for AE)
 * @property {boolean} required - Whether this level is required in UI forms
 * @property {number} order - Display/traversal order (0 = top level)
 *
 * @typedef {Object} CountryRuleDTO
 * @property {string} id
 * @property {string} countryId
 * @property {string} countryCode
 * @property {HierarchyLevelRule[]} hierarchy
 * @property {boolean} isActive
 *
 * @typedef {Object} RegionPermissionDTO
 * @property {string} id
 * @property {string} userId
 * @property {string} productId 
 * @property {RoleType} roleType
 * @property {RegionLevel} regionType
 * @property {string} regionId
 * @property {string[]} pathIds
 * @property {Record<string, boolean>} actions
 * @property {string | null} assignedBy
 * @property {boolean} isActive
 * @property {Date} [createdAt]
 * @property {Date} [updatedAt]
 */

module.exports = {};

const { AppError } = require("../utils/AppError");

function toNonNegativeNumber(val, fieldName) {
  if (val === "" || val === null || val === undefined) return 0;
  const num = Number(val);
  if (Number.isNaN(num) || num < 0) {
    throw AppError.badRequest(`${fieldName} must be a number >= 0`);
  }
  return num;
}

function mapTasksToPlain(rawTasks) {
  if (!rawTasks) return {};
  if (rawTasks instanceof Map) return Object.fromEntries(rawTasks.entries());
  return { ...rawTasks };
}

function parseProductTargets(rawTargets) {
  return rawTargets.map((item, idx) => {
    const title = String(item?.title || "").trim();
    if (!title) {
      throw AppError.badRequest(`productTargets[${idx}].title is required`);
    }
    const min = toNonNegativeNumber(item.min, `productTargets[${idx}].min`);
    const max = toNonNegativeNumber(item.max, `productTargets[${idx}].max`);
    if (max > 0 && min > max) {
      throw AppError.badRequest(
        `For product '${title}', min (${min}) cannot be greater than max (${max})`
      );
    }

    const tasks = {};
    if (item.tasks && typeof item.tasks === "object" && !Array.isArray(item.tasks)) {
      for (const [taskTitle, count] of Object.entries(item.tasks)) {
        const key = String(taskTitle || "").trim();
        if (!key) continue;
        tasks[key] = toNonNegativeNumber(count, `${title}.${key}`);
      }
    }

    return { title, min, max, tasks };
  });
}

function parseSaveUserExtraTaskDTO(body = {}) {
  const assignToId = body.assignToId ? String(body.assignToId).trim() : "";
  if (!assignToId) {
    throw AppError.badRequest("assignToId is required");
  }

  if (!Array.isArray(body.productTargets)) {
    throw AppError.badRequest("productTargets must be an array");
  }

  return {
    assignToId,
    taskType: body.taskType ? String(body.taskType).trim() : "extra_task",
    productTargets: parseProductTargets(body.productTargets),
  };
}

function toUserExtraTaskDTO(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    assignToUserId: doc.assignToUserId
      ? String(doc.assignToUserId._id || doc.assignToUserId)
      : null,
    assignToCode: doc.assignToUserId?.generateUniqueId || null,
    assignToName: doc.assignToUserId?.name || null,
    assignByUserId: doc.assignByUserId
      ? String(doc.assignByUserId._id || doc.assignByUserId)
      : null,
    assignByCode: doc.assignByUserId?.generateUniqueId || null,
    assignByName: doc.assignByUserId?.name || null,
    taskType: doc.taskType || "extra_task",
    productTargets: (doc.productTargets || []).map((p) => ({
      title: p.title,
      min: p.min || 0,
      max: p.max || 0,
      tasks: mapTasksToPlain(p.tasks),
    })),
    status: doc.status ?? 1,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

module.exports = {
  parseSaveUserExtraTaskDTO,
  toUserExtraTaskDTO,
};

const {
  CLIENT_ACCOUNT_STATUS,
  CLIENT_VISIT_ACTIONS,
  RECORD_CATEGORIES,
  REMINDER_STATUS,
  SOCKET_ROOMS,
} = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const { getNextGobalCounterSequence } = require("../utils/getNextSequence");
const { getDateAndTime } = require("../utils/getLocalTimeAndDate");
const { getIO } = require("../socketio/socketInstance");
const agenda = require("../jobs/agenda");
const {
  userProgressSummary,
} = require("../controllers/userProgressSummaryController");
const {
  toClientDetailResponseDTO,
  toProfileResponseDTO,
  toReminderResponseDTO,
} = require("../dto/client.dto");
const clientRepo = require("../repositories/client.repository");

/**
 * Safely parses YYYY-MM-DD + either 24h ("15:14") or 12h ("03:14:00 PM") into a Date.
 */
function parseScheduleDateTime(dateStr, timeStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [year, month, day] = dateStr.split("-").map(Number);

  let hh = 9;
  let mm = 0;
  let ss = 0;

  if (timeStr && timeStr !== "NA" && !timeStr.includes("HH")) {
    const trimmed = String(timeStr).trim().toUpperCase();
    const match12 = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/);
    const match24 = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);

    if (match12) {
      hh = parseInt(match12[1], 10);
      mm = parseInt(match12[2], 10);
      ss = parseInt(match12[3] || "0", 10);
      const period = match12[4];
      if (period === "PM" && hh < 12) hh += 12;
      if (period === "AM" && hh === 12) hh = 0;
    } else if (match24) {
      hh = parseInt(match24[1], 10);
      mm = parseInt(match24[2], 10);
      ss = parseInt(match24[3] || "0", 10);
    }
  }

  const parsed = new Date(year, month - 1, day, hh, mm, ss);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function scheduleReminderAlert(reminder) {
  if (!reminder || !reminder.scheduledAt) return;
  try {
    if (reminder.scheduledAt > new Date()) {
      await agenda.schedule(reminder.scheduledAt, "send-reminder", {
        assignTo: reminder.assignedTo,
        message: `!Alert, Reminder for ${reminder.clientId} (${
          reminder.stage || "Follow Up"
        })`,
      });
    }
    const io = getIO();
    if (io) {
      const payload = clientRepo.buildSocketReminderPayload(reminder);
      io.to(SOCKET_ROOMS.userRoom(reminder.assignedTo)).emit(
        "userRemainder",
        payload
      );
      io.to(SOCKET_ROOMS.ADMIN).emit("adminReminder", payload);
      io.to(SOCKET_ROOMS.SUPERADMIN).emit("superadminReminder", payload);
    }
  } catch (err) {
    console.warn("Reminder notification scheduling skipped:", err.message);
  }
}

async function getClientDetail(clientId) {
  const subscriber = await clientRepo.checkSubscriberExists(clientId);
  const resolved = await clientRepo.findClientOrRawByClientId(clientId);

  if (!resolved) {
    throw AppError.notFound(MESSAGES.CLIENT.NOT_FOUND);
  }

  const [visits, activeReminder] = await Promise.all([
    resolved.source === "raw"
      ? Promise.resolve([])
      : clientRepo.findVisitsByClientId(clientId, 1),
    resolved.source === "raw"
      ? Promise.resolve(null)
      : clientRepo.findActiveReminderByClientId(clientId),
  ]);

  return toClientDetailResponseDTO({
    profile: toProfileResponseDTO(resolved.record, resolved.source),
    visits,
    activeReminder,
    isSubscriber: Boolean(subscriber),
    source: resolved.source,
  });
}

async function handleReminderLifecycle({
  dto,
  visit,
  existingPending,
}) {
  const { id, status, date, time, stage, note, createNew } = dto.reminder;
  const productLabel =
    dto.reminder.receivedProduct || dto.product?.[0]?.label || "";
  const effectiveStage =
    stage ||
    dto.stages?.map((s) => s.label).filter(Boolean).join(", ") ||
    "Follow Up";

  const targetExisting =
    (id ? await clientRepo.findReminderById(id) : null) || existingPending;

  let parentId = null;
  let resolvedReminderId = null;

  const isTargetPending =
    targetExisting && targetExisting.status === REMINDER_STATUS.PENDING;

  // 1. Close or transition existing pending reminder when an outcome status is selected
  if (
    isTargetPending &&
    [
      REMINDER_STATUS.DONE,
      REMINDER_STATUS.CANCELLED,
      REMINDER_STATUS.POSTPONED,
      REMINDER_STATUS.RESCHEDULED,
    ].includes(status)
  ) {
    const closed = await clientRepo.updateReminderStatus(
      targetExisting.id,
      status,
      {
        completedAt: new Date(),
        ...(note && !date ? { note } : {}),
      }
    );
    parentId = targetExisting.id;
    resolvedReminderId = closed.id;
  }

  // 2. Schedule a new reminder whenever a follow-up date is set
  const shouldCreate =
    Boolean(date) &&
    (createNew ||
      !targetExisting ||
      status === REMINDER_STATUS.POSTPONED ||
      status === REMINDER_STATUS.RESCHEDULED ||
      status === REMINDER_STATUS.DONE);

  if (shouldCreate) {
    if (isTargetPending && !parentId) {
      await clientRepo.updateReminderStatus(
        targetExisting.id,
        REMINDER_STATUS.RESCHEDULED,
        { completedAt: new Date() }
      );
      parentId = targetExisting.id;
    }

    const scheduledAt = parseScheduleDateTime(date, time);
    const createdReminder = await clientRepo.createReminder({
      clientId: dto.clientId,
      assignedTo: dto.assignTo || dto.userId,
      clientName: dto.clientName,
      product: productLabel,
      stage: effectiveStage,
      scheduledDate: date,
      scheduledTime: time,
      scheduledAt,
      note,
      parentReminderId: parentId,
      visitRef: visit.id,
      taskId: dto.taskId,
      category: RECORD_CATEGORIES.CLIENT,
    });

    await scheduleReminderAlert(createdReminder);
    return {
      activeReminderId: createdReminder.id,
      reminderRef: createdReminder.id,
    };
  }

  if (resolvedReminderId) {
    return { activeReminderId: null, reminderRef: resolvedReminderId };
  }

  return {
    activeReminderId: existingPending ? existingPending.id : null,
    reminderRef: existingPending ? existingPending.id : null,
  };
}

async function validatePincodeIfProvided(pincode) {
  if (!pincode) return;
  if (!/^\d{6}$/.test(pincode)) {
    throw AppError.badRequest(MESSAGES.CLIENT.PINCODE_INVALID);
  }
  const match = await clientRepo.findPincode(pincode);
  if (!match) {
    throw AppError.badRequest(MESSAGES.CLIENT.PINCODE_NOT_FOUND);
  }
}

async function saveClientWorkflow(dto, { isUpdate = false } = {}) {
  await validatePincodeIfProvided(dto.pincode);

  const nowStr = getDateAndTime();
  const [currentDate, currentTime] = nowStr.split("T");
  const followUpDate = dto.followUpDate || currentDate;
  const followUpTime = dto.followUpTime || currentTime;

  const [existingRecord, existingPending] = await Promise.all([
    clientRepo.findClientOrRawByClientId(dto.clientId),
    clientRepo.findActiveReminderByClientId(dto.clientId),
  ]);

  const isRawConversion =
    !existingRecord || existingRecord.source === "raw";
  const isFromReminder = Boolean(
    dto.reminder?.isFromReminder || existingPending
  );

  const nextVisitNo = await getNextGobalCounterSequence(
    `clientVisited_${dto.clientId}`
  );
  const action = isUpdate
    ? CLIENT_VISIT_ACTIONS.UPDATE
    : CLIENT_VISIT_ACTIONS.CREATE;

  if (isRawConversion) {
    await getNextGobalCounterSequence("rawSerialNumber");
    await clientRepo.markRawClientConverted(dto.clientId);
  }

  const meta = {
    currentDate,
    followUpDate,
    followUpTime,
    visitNo: nextVisitNo,
    action,
    isFromReminder,
    reminderRef: existingPending?.id || null,
  };

  let clientDoc = await clientRepo.upsertClientMaster(dto, meta);
  const { visit, rawHistoryDoc } = await clientRepo.createHistorySnapshot(
    dto,
    meta
  );

  const { activeReminderId, reminderRef } = await handleReminderLifecycle({
    dto: { ...dto, followUpDate, followUpTime },
    visit,
    existingPending,
  });

  if (
    String(clientDoc.activeReminderId || "") !== String(activeReminderId || "")
  ) {
    clientDoc = await clientRepo.updateClientActiveReminder(
      dto.clientId,
      activeReminderId
    );
  }

  if (
    reminderRef &&
    String(visit.reminderRef || "") !== String(reminderRef)
  ) {
    await clientRepo.updateHistoryReminderRef(visit.id, reminderRef);
    rawHistoryDoc.reminderRef = reminderRef;
  }

  try {
    await userProgressSummary(rawHistoryDoc);
  } catch (err) {
    console.warn("User progress summary update skipped:", err.message);
  }

  const [visits, activeReminder] = await Promise.all([
    clientRepo.findVisitsByClientId(dto.clientId, 1),
    clientRepo.findActiveReminderByClientId(dto.clientId),
  ]);

  return toClientDetailResponseDTO({
    profile: toProfileResponseDTO(clientDoc, "client"),
    visits,
    activeReminder,
    isSubscriber: Boolean(clientDoc.isSubscriber),
    source: "client",
  });
}

async function getVisitHistory(clientId, sort = "asc") {
  const sortDir = sort === "des" || sort === "desc" ? -1 : 1;
  return clientRepo.findVisitsByClientId(clientId, sortDir);
}

async function updateReminderOutcome(clientId, reminderId, payload = {}) {
  const existing = reminderId
    ? await clientRepo.findReminderById(reminderId)
    : await clientRepo.findActiveReminderByClientId(clientId);

  if (!existing) {
    throw AppError.notFound(MESSAGES.REMINDER.NOT_FOUND);
  }

  const nextStatus = payload.status || REMINDER_STATUS.DONE;
  const updated = await clientRepo.updateReminderStatus(existing.id, nextStatus, {
    completedAt: new Date(),
    ...(payload.note ? { note: String(payload.note).trim() } : {}),
  });

  if (
    (nextStatus === REMINDER_STATUS.POSTPONED ||
      nextStatus === REMINDER_STATUS.RESCHEDULED) &&
    payload.scheduledDate
  ) {
    const scheduledAt = parseScheduleDateTime(
      payload.scheduledDate,
      payload.scheduledTime || ""
    );
    const created = await clientRepo.createReminder({
      clientId,
      assignedTo: existing.assignedTo,
      clientName: existing.clientName,
      product: payload.product || existing.product,
      stage: payload.stage || existing.stage,
      scheduledDate: payload.scheduledDate,
      scheduledTime: payload.scheduledTime || "",
      scheduledAt,
      note: payload.note || existing.note,
      parentReminderId: existing.id,
      visitRef: existing.visitRef,
      taskId: existing.taskId,
      category: RECORD_CATEGORIES.CLIENT,
    });
    await clientRepo.updateClientActiveReminder(clientId, created.id);
    await scheduleReminderAlert(created);
    return toReminderResponseDTO(created);
  }

  await clientRepo.updateClientActiveReminder(clientId, null);
  return toReminderResponseDTO(updated);
}

async function deactivateClient(clientId) {
  const updated = await clientRepo.setAccountStatus(
    clientId,
    CLIENT_ACCOUNT_STATUS.DEACTIVATED
  );
  if (!updated) {
    throw AppError.notFound(MESSAGES.CLIENT.NOT_FOUND);
  }
  return toProfileResponseDTO(updated, "client");
}

async function verifyClient(clientId, verifiedBy) {
  const updated = await clientRepo.verifyClient(clientId, verifiedBy);
  if (!updated) {
    throw AppError.notFound(MESSAGES.CLIENT.NOT_FOUND);
  }
  return toProfileResponseDTO(updated, "client");
}

module.exports = {
  getClientDetail,
  saveClientWorkflow,
  getVisitHistory,
  updateReminderOutcome,
  deactivateClient,
  verifyClient,
};

const {
  CLIENT_ACCOUNT_STATUS,
  CLIENT_VISIT_ACTIONS,
  PAYMENT_BILLING_TYPES,
  RECORD_CATEGORIES,
  REMINDER_STATUS,
  SOCKET_ROOMS,
} = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const {
  GLOBAL_CLIENT_COUNTER_KEY,
  getNextGobalCounterSequence,
  syncCounterMinimum,
  getNextVisitSequence,
} = require("../utils/getNextSequence");
const { getDateAndTime } = require("../utils/getLocalTimeAndDate");
const { getIO } = require("../socketio/socketInstance");
const agenda = require("../jobs/agenda");
const {
  userProgressSummary,
} = require("../controllers/userProgressSummaryController");
const {
  recordPaymentEntry,
  promoteClientToSubscriber,
  findPendingPlansByClientId,
} = require("../controllers/paymentHistoryController");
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

  const [visits, activeReminder, pendingPayments] = await Promise.all([
    resolved.source === "raw"
      ? Promise.resolve([])
      : clientRepo.findVisitsByClientId(clientId, 1),
    resolved.source === "raw"
      ? Promise.resolve(null)
      : clientRepo.findActiveReminderByClientId(clientId),
    resolved.source === "raw"
      ? Promise.resolve([])
      : findPendingPlansByClientId(clientId),
  ]);

  return toClientDetailResponseDTO({
    profile: toProfileResponseDTO(resolved.record, resolved.source),
    visits,
    activeReminder,
    pendingPayments,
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

function normalizeComparableList(values = [], { lowerCase = false } = {}) {
  return (Array.isArray(values) ? values : [])
    .map((val) => {
      const str = String(val || "").trim();
      return lowerCase ? str.toLowerCase() : str;
    })
    .filter(Boolean);
}

function extractComparableBasicInfo(record = {}, { isDto = false } = {}) {
  return {
    clientName: String(record.clientName || "").trim(),
    businessNames: normalizeComparableList(record.businessNames),
    mobiles: normalizeComparableList(record.mobiles),
    emails: normalizeComparableList(record.emails, { lowerCase: true }),
    addresses: normalizeComparableList(record.addresses),
    website: String(record.website || "").trim(),
    pincode: String(record.pincode || "").trim(),
    district: String(record.district || "").trim(),
    state: String(record.state || "").trim(),
    country: String(record.country || (isDto ? "INDIA" : "") || "INDIA").trim(),
  };
}

function hasBasicInfoChanged(existingRecord, dto) {
  if (!existingRecord) return true;
  const current = extractComparableBasicInfo(existingRecord, { isDto: false });
  const incoming = extractComparableBasicInfo(dto, { isDto: true });
  return JSON.stringify(current) !== JSON.stringify(incoming);
}

async function allocateAndInsertNewClient(dto, buildMeta) {
  const MAX_ALLOC_ATTEMPTS = 5;

  for (let attempt = 1; attempt <= MAX_ALLOC_ATTEMPTS; attempt += 1) {
    const seq = await getNextGobalCounterSequence(GLOBAL_CLIENT_COUNTER_KEY);
    const allocatedClientId = `C${String(seq).padStart(7, "0")}`;
    const allocatedSerialNo = String(seq);

    const allocatedDto = {
      ...dto,
      clientId: allocatedClientId,
      serialNo: dto.serialNo || allocatedSerialNo,
    };
    const meta = buildMeta(1);

    try {
      const clientDoc = await clientRepo.insertClientMaster(allocatedDto, meta);
      return { clientDoc, allocatedDto, meta };
    } catch (err) {
      if (err?.code === 11000) {
        if (err?.keyPattern?.idempotencyKey || dto.idempotencyKey) {
          const winner = await clientRepo.findByIdempotencyKey(
            dto.idempotencyKey
          );
          if (winner) {
            return { duplicateOfIdempotency: winner };
          }
        }
        const maxSeq = await clientRepo.findMaxNumericClientSerial();
        await syncCounterMinimum(GLOBAL_CLIENT_COUNTER_KEY, maxSeq);
        continue;
      }
      throw err;
    }
  }

  throw AppError.internal("Failed to allocate unique Client ID after retries");
}

async function saveClientWorkflow(dto, { isUpdate = false, actorId = "" } = {}) {
  await validatePincodeIfProvided(dto.pincode);

  if (!isUpdate && dto.idempotencyKey) {
    const existingIdempotent = await clientRepo.findByIdempotencyKey(
      dto.idempotencyKey
    );
    if (existingIdempotent) {
      return getClientDetail(existingIdempotent.clientId);
    }
  }

  const nowStr = getDateAndTime();
  const [currentDate, currentTime] = nowStr.split("T");
  const followUpDate = dto.followUpDate || currentDate;
  const followUpTime = dto.followUpTime || currentTime;

  const existingRecord = dto.clientId
    ? await clientRepo.findClientOrRawByClientId(dto.clientId)
    : null;

  if (
    existingRecord?.record?.accountStatus ===
    CLIENT_ACCOUNT_STATUS.DEACTIVATED
  ) {
    throw AppError.badRequest(MESSAGES.CLIENT.DEACTIVATED_LOCKED);
  }

  const isBrandNewClient =
    !isUpdate && (!dto.clientId || dto.isNewEntry || !existingRecord);
  const isRawConversion = Boolean(
    existingRecord && existingRecord.source === "raw"
  );

  const existingPending =
    !isBrandNewClient && dto.clientId
      ? await clientRepo.findActiveReminderByClientId(dto.clientId)
      : null;

  const isFromReminder = Boolean(
    dto.reminder?.isFromReminder || existingPending
  );

  const effectiveActor = String(actorId || dto.userId || "").trim();
  const basicInfoChanged =
    isBrandNewClient ||
    !isUpdate ||
    isRawConversion ||
    hasBasicInfoChanged(existingRecord?.record, dto);

  // Any change to Basic Information resets verification so Admin/Superadmin must re-verify
  const resolvedVerifiedBy = basicInfoChanged
    ? ""
    : existingRecord?.record?.verifiedBy || dto.verifiedBy || "";
  const basicInfoUpdatedBy = basicInfoChanged
    ? effectiveActor || "NA"
    : existingRecord?.record?.basicInfoUpdatedBy || effectiveActor || "";
  const basicInfoUpdatedAt = basicInfoChanged
    ? new Date()
    : existingRecord?.record?.basicInfoUpdatedAt || null;

  const isExplicitDefaulter = dto.reminder?.status === "Defaulter";
  const nextIsDefaulter = isExplicitDefaulter
    ? true
    : typeof dto.isDefaulter === "boolean"
    ? dto.isDefaulter
    : Boolean(existingRecord?.record?.isDefaulter);
  const defaulterUpdatedAt =
    isExplicitDefaulter || typeof dto.isDefaulter === "boolean"
      ? new Date()
      : existingRecord?.record?.defaulterUpdatedAt || null;
  const defaulterUpdatedBy =
    isExplicitDefaulter || typeof dto.isDefaulter === "boolean"
      ? effectiveActor || "NA"
      : existingRecord?.record?.defaulterUpdatedBy || "";

  const action = isUpdate
    ? CLIENT_VISIT_ACTIONS.UPDATE
    : CLIENT_VISIT_ACTIONS.CREATE;

  const hasPaymentNow = Number(dto.amountDetails?.newAmount) > 0;
  if (hasPaymentNow && dto.amountDetails?.isRecovery) {
    dto.tracker = {
      ...dto.tracker,
      recovery_db: { completed: true },
    };
  }

  const buildMeta = (visitNo) => ({
    currentDate,
    followUpDate,
    followUpTime,
    visitNo,
    action,
    isFromReminder,
    reminderRef: existingPending?.id || null,
    resolvedVerifiedBy,
    historyVerifiedBy: "",
    basicInfoUpdatedBy,
    basicInfoUpdatedAt,
    isDefaulter: nextIsDefaulter,
    defaulterUpdatedAt,
    defaulterUpdatedBy,
  });

  let activeDto = dto;
  let clientDoc;
  let visit;
  let rawHistoryDoc;

  if (isBrandNewClient) {
    const allocation = await allocateAndInsertNewClient(dto, buildMeta);
    if (allocation.duplicateOfIdempotency) {
      return getClientDetail(allocation.duplicateOfIdempotency.clientId);
    }

    activeDto = allocation.allocatedDto;
    clientDoc = allocation.clientDoc;
    await syncCounterMinimum(`clientVisited_${activeDto.clientId}`, 1);

    try {
      const createdHistory = await clientRepo.createHistorySnapshot(
        activeDto,
        allocation.meta
      );
      visit = createdHistory.visit;
      rawHistoryDoc = createdHistory.rawHistoryDoc;
    } catch (historyErr) {
      await clientRepo.deleteClientByIdOnRollback(activeDto.clientId);
      throw historyErr;
    }
  } else {
    const maxVisit = await clientRepo.findMaxHistoryVisitForClient(
      activeDto.clientId
    );
    const nextVisitNo = await getNextVisitSequence(
      activeDto.clientId,
      maxVisit
    );

    if (isRawConversion) {
      await clientRepo.markRawClientConverted(activeDto.clientId);
    }

    const meta = buildMeta(nextVisitNo);
    clientDoc = await clientRepo.upsertClientMaster(activeDto, meta);
    const createdHistory = await clientRepo.createHistorySnapshot(
      activeDto,
      meta
    );
    visit = createdHistory.visit;
    rawHistoryDoc = createdHistory.rawHistoryDoc;
  }

  let promotedToSubscriber = Boolean(clientDoc.isSubscriber);
  const hasInstallationDone =
    activeDto.stages?.some(
      (s) =>
        s.value === "installation_db" ||
        s.label === "Installation/Hosting/Sell"
    ) && activeDto.reminder?.status === REMINDER_STATUS.DONE;

  if (hasPaymentNow) {
    const paymentProduct =
      activeDto.amountDetails.product || activeDto.product?.[0]?.label || "";
    const paymentOutcome = await recordPaymentEntry({
      clientId: activeDto.clientId,
      userId: activeDto.userId || activeDto.assignTo,
      product: paymentProduct,
      billingType:
        activeDto.amountDetails.billingType ||
        PAYMENT_BILLING_TYPES.INSTALLATION,
      isRecovery: Boolean(activeDto.amountDetails.isRecovery),
      paymentId: activeDto.amountDetails.paymentId,
      category: RECORD_CATEGORIES.CLIENT,
      visitRef: visit.id,
      amountDetails: activeDto.amountDetails,
      opticalName: activeDto.businessNames?.[0] || "",
      mobile: activeDto.mobiles?.[0] || "",
      clientName: activeDto.clientName || "",
      pincode: activeDto.pincode || "",
      quotationShare: activeDto.quotationShare || "",
      clientSerialNo: activeDto.serialNo || "",
      stageList: activeDto.stages || [],
      productList: activeDto.product || [],
    });

    rawHistoryDoc.paymentRef = paymentOutcome.transaction._id;
    rawHistoryDoc.amountDetails_db = {
      ...(rawHistoryDoc.amountDetails_db || {}),
      paymentId: paymentOutcome.transaction.paymentId_db,
      product: paymentProduct,
      billingType: paymentOutcome.transaction.billingType,
      isRecovery: Boolean(activeDto.amountDetails.isRecovery),
    };
    if (paymentOutcome.promotedToSubscriber) {
      promotedToSubscriber = true;
      clientDoc = { ...clientDoc, isSubscriber: true };
    }
  } else if (hasInstallationDone && !promotedToSubscriber) {
    await promoteClientToSubscriber(activeDto.clientId, {
      clientSerialNo: activeDto.serialNo || "",
      userId: activeDto.userId || activeDto.assignTo,
      opticalName: activeDto.businessNames?.[0] || "",
      clientName: activeDto.clientName || "",
      pincode: activeDto.pincode || "",
      mobile: activeDto.mobiles?.[0] || "",
      quotationShare: activeDto.quotationShare || "",
      stageList: activeDto.stages || [],
      productList: activeDto.product || [],
      amountDetails: activeDto.amountDetails,
    });
    promotedToSubscriber = true;
    clientDoc = { ...clientDoc, isSubscriber: true };
  }

  const { activeReminderId, reminderRef } = await handleReminderLifecycle({
    dto: { ...activeDto, followUpDate, followUpTime },
    visit,
    existingPending,
  });

  if (
    String(clientDoc.activeReminderId || "") !== String(activeReminderId || "")
  ) {
    clientDoc = await clientRepo.updateClientActiveReminder(
      activeDto.clientId,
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

  const [visits, activeReminder, pendingPayments] = await Promise.all([
    clientRepo.findVisitsByClientId(activeDto.clientId, 1),
    clientRepo.findActiveReminderByClientId(activeDto.clientId),
    findPendingPlansByClientId(activeDto.clientId),
  ]);

  // Clear Defaulter flag once all pending dues are cleared on Done or full payment
  if (
    nextIsDefaulter &&
    !isExplicitDefaulter &&
    pendingPayments.length === 0 &&
    (activeDto.reminder?.status === REMINDER_STATUS.DONE || hasPaymentNow)
  ) {
    clientDoc = await clientRepo.updateClientDefaulterStatus(
      activeDto.clientId,
      {
        isDefaulter: false,
        actorId: effectiveActor,
      }
    );
  } else if (existingRecord?.record?.isSubscriber || promotedToSubscriber) {
    await clientRepo.updateClientDefaulterStatus(activeDto.clientId, {
      isDefaulter: Boolean(clientDoc.isDefaulter),
      actorId: effectiveActor,
    });
  }

  return toClientDetailResponseDTO({
    profile: toProfileResponseDTO(clientDoc, "client"),
    visits,
    activeReminder,
    pendingPayments,
    isSubscriber: Boolean(clientDoc.isSubscriber || promotedToSubscriber),
    promotedToSubscriber,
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

async function deactivateClient(clientId, { actorId = "", reason = "" } = {}) {
  const existing = await clientRepo.findClientOrRawByClientId(clientId);
  if (!existing) {
    throw AppError.notFound(MESSAGES.CLIENT.NOT_FOUND);
  }
  if (
    existing.record.accountStatus === CLIENT_ACCOUNT_STATUS.DEACTIVATED
  ) {
    throw AppError.badRequest(MESSAGES.CLIENT.ALREADY_DEACTIVATED);
  }

  const [baseDoc, maxVisit] = await Promise.all([
    clientRepo.findBaseDocForAudit(clientId),
    clientRepo.findMaxHistoryVisitForClient(clientId),
    clientRepo.cancelPendingRemindersByClientId(clientId),
  ]);
  const nextVisitNo = await getNextVisitSequence(clientId, maxVisit);

  const updated = await clientRepo.setAccountStatus(
    clientId,
    CLIENT_ACCOUNT_STATUS.DEACTIVATED,
    { actorId, visitNo: nextVisitNo }
  );
  if (!updated) {
    throw AppError.notFound(MESSAGES.CLIENT.NOT_FOUND);
  }

  const nowStr = getDateAndTime();
  const [currentDate, currentTime] = nowStr.split("T");
  await clientRepo.createAuditHistorySnapshot({
    baseDoc,
    clientId,
    visitNo: nextVisitNo,
    action: CLIENT_VISIT_ACTIONS.DEACTIVATE,
    actorId: actorId || "NA",
    remark: reason || "Client deactivated",
    dateStr: currentDate,
    timeStr: currentTime,
    isActive: false,
  });

  return toProfileResponseDTO(
    updated,
    existing.source === "raw" ? "raw" : "client"
  );
}

async function verifyClient(clientId, verifiedBy) {
  const cleanVerifier = String(verifiedBy || "").trim();
  if (!cleanVerifier) {
    throw AppError.badRequest(MESSAGES.CLIENT.NO_VERIFIER);
  }

  const existing = await clientRepo.findClientOrRawByClientId(clientId);
  if (!existing) {
    throw AppError.notFound(MESSAGES.CLIENT.NOT_FOUND);
  }
  if (
    existing.record.accountStatus === CLIENT_ACCOUNT_STATUS.DEACTIVATED
  ) {
    throw AppError.badRequest(MESSAGES.CLIENT.DEACTIVATED_LOCKED);
  }

  const [baseDoc, maxVisit] = await Promise.all([
    clientRepo.findBaseDocForAudit(clientId),
    clientRepo.findMaxHistoryVisitForClient(clientId),
  ]);
  const nextVisitNo = await getNextVisitSequence(clientId, maxVisit);

  const updated = await clientRepo.verifyClient(
    clientId,
    cleanVerifier,
    nextVisitNo
  );
  if (!updated) {
    throw AppError.notFound(MESSAGES.CLIENT.NOT_FOUND);
  }

  const nowStr = getDateAndTime();
  const [currentDate, currentTime] = nowStr.split("T");
  await clientRepo.createAuditHistorySnapshot({
    baseDoc,
    clientId,
    visitNo: nextVisitNo,
    action: CLIENT_VISIT_ACTIONS.VERIFY,
    actorId: cleanVerifier,
    verifiedBy: cleanVerifier,
    dateStr: currentDate,
    timeStr: currentTime,
    isActive: true,
  });

  return toProfileResponseDTO(
    updated,
    existing.source === "raw" ? "raw" : "client"
  );
}

module.exports = {
  getClientDetail,
  saveClientWorkflow,
  getVisitHistory,
  updateReminderOutcome,
  deactivateClient,
  verifyClient,
};

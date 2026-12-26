const {
  CALL_TYPES,
  CLIENT_ACCOUNT_STATUS,
  CLIENT_LABELS,
  PAYMENT_BILLING_TYPES,
  RECORD_CATEGORIES,
  SHOP_TYPES,
  REMINDER_STATUS,
} = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");

const MOBILE_REGEX = /^\d{10}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Extracts up to 3 trimmed string values from AddField array [{ label, value }] or string[].
 */
function normalizeContactList(raw, fieldLabel) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw.map((item) =>
      typeof item === "string" ? item.trim() : String(item?.value || "").trim()
    );
  } else if (raw && typeof raw === "object") {
    list = Object.values(raw).map((item) =>
      typeof item === "string" ? item.trim() : String(item?.value || "").trim()
    );
  }

  // Keep up to 3 slots; strip trailing empty strings while preserving index 0 for validation
  const cleaned = list.filter((v, idx) => idx === 0 || v !== "");
  if (cleaned.length > 3) {
    throw AppError.badRequest(MESSAGES.CLIENT.MAX_ITEMS_EXCEEDED(fieldLabel));
  }
  return cleaned;
}

function normalizeQuickTags(additional = {}) {
  if (!additional || typeof additional !== "object") return [];
  return Object.entries(additional)
    .filter(([, checked]) => Boolean(checked))
    .map(([key]) => key);
}

function pickEnumValue(value, allowedValues, fallback) {
  return allowedValues.includes(value) ? value : fallback;
}

/**
 * Validates and normalizes incoming ClientPage workflow create/update payloads.
 */
function parseClientWorkflowDTO(body = {}) {
  const businessNames = normalizeContactList(
    body.businessNames ?? body.bussinessNames,
    "business name"
  );
  if (!businessNames[0]) {
    throw AppError.badRequest(MESSAGES.CLIENT.BUSINESS_NAME_REQUIRED);
  }

  const mobiles = normalizeContactList(body.mobiles ?? body.numbers, "mobile");
  if (!mobiles[0]) {
    throw AppError.badRequest(MESSAGES.CLIENT.MOBILE_REQUIRED);
  }
  for (const num of mobiles) {
    if (num && !MOBILE_REGEX.test(num)) {
      throw AppError.badRequest(MESSAGES.CLIENT.MOBILE_INVALID);
    }
  }

  const emails = normalizeContactList(body.emails, "email").map((e) =>
    e.toLowerCase()
  );
  const addresses = normalizeContactList(body.addresses, "address");

  const completion =
    body.completion && typeof body.completion === "object"
      ? body.completion
      : {};

  const reminderInput =
    body.reminder && typeof body.reminder === "object" ? body.reminder : {};

  const reminderDate = String(
    reminderInput.date ?? completion.newExpectedDate ?? body.expectedDate ?? ""
  ).trim();

  if (reminderDate && !DATE_REGEX.test(reminderDate)) {
    throw AppError.badRequest(MESSAGES.REMINDER.INVALID_DATE);
  }

  const reminderTime = String(
    reminderInput.time ?? completion.newTime ?? body.followUpTime ?? ""
  ).trim();

  const reminderStage = String(
    reminderInput.stage ?? completion.newStage ?? ""
  ).trim();

  const reminderNote = String(
    reminderInput.note ?? completion.newRemark ?? ""
  ).trim();

  const outcomeStatus = pickEnumValue(
    reminderInput.existingStatus ??
      reminderInput.status ??
      completion.status ??
      "",
    ["", ...Object.values(REMINDER_STATUS), "Defaulter", "Dispatched"],
    ""
  );

  const shouldCreateNewReminder = Boolean(
    reminderInput.createNew ??
      (reminderDate && outcomeStatus !== REMINDER_STATUS.CANCELLED)
  );

  const amount =
    body.amountDetails && typeof body.amountDetails === "object"
      ? body.amountDetails
      : {};

  const rawClientId = String(body.clientId || "").trim();
  const isDraftPlaceholder = /\(Draft\)/i.test(rawClientId);
  const isNewEntry = Boolean(body.isNewEntry) || isDraftPlaceholder;
  const cleanClientId = isDraftPlaceholder ? "" : rawClientId;
  const rawSerialNo = String(body.serialNo ?? body.clientSerialNo ?? "").trim();
  const cleanSerialNo =
    isNewEntry || rawSerialNo.endsWith("*") ? "" : rawSerialNo;

  return {
    clientId: cleanClientId,
    serialNo: cleanSerialNo,
    isNewEntry,
    idempotencyKey: String(body.idempotencyKey || "").trim(),
    userId: String(body.userId || "").trim(),
    clientName: String(body.clientName || "").trim(),
    businessNames,
    mobiles,
    emails,
    addresses,
    pincode: String(body.pincode || "").trim(),
    district: String(body.district || "").trim(),
    state: String(body.state || "").trim(),
    country: String(body.country || "INDIA").trim() || "INDIA",
    website: String(body.website || "").trim(),
    shopType: pickEnumValue(
      body.shopType,
      Object.values(SHOP_TYPES),
      SHOP_TYPES.RETAIL
    ),
    assignBy: String(body.assignBy || "NA").trim(),
    assignTo: String(body.assignTo || body.userId || "NA").trim(),
    verifiedBy: String(body.verifiedBy || "").trim(),
    callType: pickEnumValue(
      body.callType,
      Object.values(CALL_TYPES),
      CALL_TYPES.OUT_BOUND
    ),
    label: pickEnumValue(
      body.label,
      Object.values(CLIENT_LABELS),
      CLIENT_LABELS.NONE
    ),
    product: Array.isArray(body.product) ? body.product : [],
    stages: Array.isArray(body.stages ?? body.stage)
      ? body.stages ?? body.stage
      : [],
    quotationShare: String(body.quotationShare || "").trim(),
    remark: String(body.remark ?? body.remarks ?? "").trim(),
    followUpDate: String(body.followUpDate || "").trim(),
    followUpTime: String(body.followUpTime || "").trim(),
    expectedDate: String(body.expectedDate || reminderDate || "").trim(),
    isDefaulter:
      typeof body.isDefaulter === "boolean" ? body.isDefaulter : undefined,
    tracker:
      body.tracker && typeof body.tracker === "object" ? body.tracker : {},
    additional:
      body.additional && typeof body.additional === "object"
        ? body.additional
        : {},
    quickTags: normalizeQuickTags(body.additional),
    amountDetails: {
      totalAmount: Number(amount.totalAmount) || 0,
      paidAmount: Number(amount.paidAmount) || 0,
      extraCharges: Number(amount.extraCharges) || 0,
      finalCost: Number(amount.finalCost) || 0,
      newAmount: Number(amount.newAmount) || 0,
      balanceAmount: Number(amount.balanceAmount) || 0,
      gst: String(amount.gst || "").trim(),
      referenceId: String(amount.referenceId || "").trim(),
      mode: String(amount.mode || "").trim(),
      paymentId: String(amount.paymentId || "").trim(),
      product: String(amount.product || "").trim(),
      billingType: pickEnumValue(
        amount.billingType,
        Object.values(PAYMENT_BILLING_TYPES),
        PAYMENT_BILLING_TYPES.INSTALLATION
      ),
      isRecovery: Boolean(amount.isRecovery),
    },
    reminder: {
      id: reminderInput.id || null,
      isFromReminder: Boolean(body.isFromReminder || reminderInput.id),
      stage: reminderStage,
      date: reminderDate,
      time: reminderTime,
      note: reminderNote,
      status: outcomeStatus,
      createNew: shouldCreateNewReminder,
      receivedProduct: String(completion.receivedProduct || "").trim(),
    },
    taskId: body.taskId || null,
  };
}

/**
 * Formats a normalized domain profile returned by clientRepository into the API response shape.
 */
function toProfileResponseDTO(profile, source = "client") {
  if (!profile) return null;

  return {
    id: profile.id,
    clientId: profile.clientId,
    serialNo: String(profile.serialNo || ""),
    accountStatus:
      profile.accountStatus ||
      (source === "raw"
        ? CLIENT_ACCOUNT_STATUS.RAW
        : profile.isSubscriber
        ? CLIENT_ACCOUNT_STATUS.SUBSCRIBER
        : CLIENT_ACCOUNT_STATUS.ACTIVE),
    clientName: profile.clientName || "",
    businessNames: profile.businessNames || [],
    mobiles: profile.mobiles || [],
    emails: profile.emails || [],
    addresses: profile.addresses || [],
    pincode: profile.pincode || "",
    district: profile.district || "",
    state: profile.state || "",
    country: profile.country || "INDIA",
    website: profile.website || "",
    shopType: profile.shopType || SHOP_TYPES.RETAIL,
    assignBy: profile.assignBy || "NA",
    assignTo: profile.assignTo || "",
    verifiedBy: profile.verifiedBy || "",
    basicInfoUpdatedBy: profile.basicInfoUpdatedBy || "",
    basicInfoUpdatedAt: profile.basicInfoUpdatedAt || null,
    deactivatedBy: profile.deactivatedBy || "",
    deactivatedAt: profile.deactivatedAt || null,
    isDefaulter: Boolean(profile.isDefaulter),
    defaulterUpdatedAt: profile.defaulterUpdatedAt || null,
    defaulterUpdatedBy: profile.defaulterUpdatedBy || "",
    currentLabel: profile.currentLabel || "",
    isHot: profile.currentLabel === CLIENT_LABELS.HOT,
    lastCallType: profile.lastCallType || CALL_TYPES.OUT_BOUND,
    lastFollowUpDate: profile.lastFollowUpDate || profile.expectedDate || "",
    lastFollowUpTime: profile.lastFollowUpTime || "",
    expectedDate: profile.expectedDate || "",
    quotationShare: profile.quotationShare || "",
    lastRemark: profile.lastRemark || "",
    product: profile.product || [],
    stages: profile.stages || [],
    tracker: profile.tracker || {},
    additional: profile.additional || {},
    amountDetails: profile.amountDetails || {},
    completion: profile.completion || {},
    visitCount: profile.visitCount || 0,
    activeReminderId: profile.activeReminderId || null,
  };
}

/**
 * Formats a normalized visit record into the API response shape.
 */
function toVisitResponseDTO(visit) {
  return {
    id: visit.id,
    clientId: visit.clientId,
    visitNo: visit.visitNo,
    category: visit.category || RECORD_CATEGORIES.CLIENT,
    executiveId: visit.executiveId || "",
    action: visit.action || "",
    verifiedBy: visit.verifiedBy || "",
    isActive: visit.isActive !== false,
    callType: visit.callType || CALL_TYPES.OUT_BOUND,
    product: visit.product || [],
    stages: visit.stages || [],
    label: visit.label || "",
    shopType: visit.shopType || SHOP_TYPES.RETAIL,
    quotationShare: visit.quotationShare || "",
    remark: visit.remark || "",
    quickTags: normalizeQuickTags(visit.additional),
    followUpDate: visit.followUpDate || "",
    followUpTime: visit.followUpTime || "",
    expectedDate: visit.expectedDate || "",
    outcomeStatus: visit.outcomeStatus || "",
    isFromReminder: Boolean(visit.isFromReminder),
    reminderRef: visit.reminderRef || null,
    reminderStage: visit.reminderStage || "",
    reminderNote: visit.reminderNote || "",
    createdAt: visit.createdAt,
  };
}

/**
 * Formats a normalized reminder record into the API response shape.
 */
function toReminderResponseDTO(reminder) {
  if (!reminder) return null;

  return {
    id: reminder.id,
    clientId: reminder.clientId,
    clientName: reminder.clientName || "",
    category: reminder.category || RECORD_CATEGORIES.CLIENT,
    product: reminder.product || "",
    stage: reminder.stage || "",
    scheduledDate: reminder.scheduledDate || "",
    scheduledTime: reminder.scheduledTime || "",
    scheduledAt: reminder.scheduledAt || null,
    status: reminder.status || REMINDER_STATUS.PENDING,
    note: reminder.note || "",
    parentReminderId: reminder.parentReminderId || null,
    visitRef: reminder.visitRef || null,
    completedAt: reminder.completedAt || null,
    createdAt: reminder.createdAt,
  };
}

function toClientDetailResponseDTO({
  profile,
  visits = [],
  activeReminder = null,
  pendingPayments = [],
  isSubscriber = false,
  promotedToSubscriber = false,
  source = "client",
}) {
  return {
    source,
    isSubscriber,
    promotedToSubscriber,
    profile,
    activeReminder: toReminderResponseDTO(activeReminder),
    pendingPayments,
    visits: visits.map(toVisitResponseDTO),
  };
}

module.exports = {
  parseClientWorkflowDTO,
  toProfileResponseDTO,
  toVisitResponseDTO,
  toReminderResponseDTO,
  toClientDetailResponseDTO,
};

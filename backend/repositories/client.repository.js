const { clientModel } = require("../models/clientModel");
const { clientHistoryModel } = require("../models/historyModel");
const { rawDataModel } = require("../models/rawDataModel");
const { pinCodeModel } = require("../models/dumpIndiaData");
const { clientSubscriptionModel } = require("../models/clientSubscriptionModel");
const { remainderModel } = require("../models/remainderModel");
const {
  CALL_TYPES,
  CLIENT_ACCOUNT_STATUS,
  CLIENT_LABELS,
  RECORD_CATEGORIES,
  REMINDER_STATUS,
  SHOP_TYPES,
} = require("../config/constants");

/**
 * Maps raw MongoDB Client/Raw/History document columns (*_db) into clean domain properties.
 * Keeps legacy DB column names strictly isolated inside the repository boundary.
 */
function mapClientRecord(doc, source = "client") {
  if (!doc) return null;

  const accountStatus =
    doc.accountStatus ||
    (source === "raw"
      ? CLIENT_ACCOUNT_STATUS.RAW
      : doc.isActive_db === false
        ? CLIENT_ACCOUNT_STATUS.DEACTIVATED
        : doc.isSubscriber_db
          ? CLIENT_ACCOUNT_STATUS.SUBSCRIBER
          : CLIENT_ACCOUNT_STATUS.ACTIVE);

  return {
    id: doc._id,
    clientId: doc.client_id,
    serialNo: String(doc.client_serial_no_id || ""),
    accountStatus,
    isSubscriber: Boolean(doc.isSubscriber_db),
    clientName: doc.client_name_db || "",
    businessNames: [
      doc.optical_name1_db,
      doc.optical_name2_db,
      doc.optical_name3_db,
    ].filter(Boolean),
    mobiles: [doc.mobile_1_db, doc.mobile_2_db, doc.mobile_3_db].filter(Boolean),
    emails: [doc.email_1_db, doc.email_2_db, doc.email_3_db].filter(Boolean),
    addresses: [doc.address_1_db, doc.address_2_db, doc.address_3_db].filter(
      Boolean
    ),
    pincode: doc.pincode_db || "",
    district: doc.district_db || "",
    state: doc.state_db || "",
    country: doc.country_db || "INDIA",
    website: doc.website_db || "",
    shopType: doc.shopType_db || SHOP_TYPES.RETAIL,
    assignBy: doc.assignBy || "NA",
    assignTo: doc.assignTo || doc.master_data_db?.assignTo || "",
    verifiedBy: doc.verifiedBy_db || "",
    basicInfoUpdatedBy: doc.basicInfoUpdatedBy || "",
    basicInfoUpdatedAt: doc.basicInfoUpdatedAt || null,
    deactivatedBy: doc.deactivatedBy || "",
    deactivatedAt: doc.deactivatedAt || null,
    isDefaulter: Boolean(
      doc.isDefaulter || doc.completion_db?.status === "Defaulter"
    ),
    defaulterUpdatedAt: doc.defaulterUpdatedAt || null,
    defaulterUpdatedBy: doc.defaulterUpdatedBy || "",
    currentLabel: doc.label_db || "",
    isHot: doc.label_db === CLIENT_LABELS.HOT,
    lastCallType: doc.callType_db || CALL_TYPES.OUT_BOUND,
    lastFollowUpDate: doc.followup_db || doc.expectedDate_db || "",
    lastFollowUpTime: doc.time_db || "",
    expectedDate: doc.expectedDate_db || "",
    quotationShare: doc.quotationShare_db || "",
    lastRemark: doc.remarks_db || doc.remark_db || "",
    product: doc.product_db || [],
    stages: doc.stage_db || [],
    tracker: doc.tracking_db || {},
    additional: doc.additional_db || {},
    amountDetails: doc.amountDetails_db || {},
    completion: doc.completion_db || {},
    visitCount: doc.visitCount || Number(doc.client_visiting_id) || 0,
    activeReminderId: doc.activeReminderId || null,
  };
}

function mapHistoryRecord(doc) {
  if (!doc) return null;

  return {
    id: doc._id,
    clientId: doc.client_id,
    visitNo: doc.client_visiting_id,
    category: doc.category || doc.category_db || RECORD_CATEGORIES.CLIENT,
    executiveId: doc.userId_db || doc.assignTo || "",
    action: doc.action_db || "",
    verifiedBy: doc.verifiedBy_db || "",
    isActive: doc.isActive_db !== false,
    callType: doc.callType_db || CALL_TYPES.OUT_BOUND,
    product: doc.product_db || [],
    stages: doc.stage_db || [],
    label: doc.label_db || "",
    shopType: doc.shopType_db || SHOP_TYPES.RETAIL,
    quotationShare: doc.quotationShare_db || "",
    remark: doc.remarks_db || "",
    additional: doc.additional_db || {},
    followUpDate: doc.followup_db || "",
    followUpTime: doc.time_db || "",
    expectedDate: doc.expectedDate_db || "",
    outcomeStatus: doc.completion_db?.status || "",
    isFromReminder: Boolean(doc.isFromReminder ?? doc.isFromReminder_db),
    reminderRef: doc.reminderRef || null,
    reminderStage: doc.completion_db?.newStage || "",
    reminderNote: doc.completion_db?.newRemark || "",
    createdAt: doc.createdAt,
  };
}

function mapReminderRecord(doc) {
  if (!doc) return null;

  const status =
    doc.status ||
    (doc.status_db ? REMINDER_STATUS.DONE : REMINDER_STATUS.PENDING);

  return {
    id: doc._id,
    clientId: doc.client_id,
    clientName: doc.client_name_db || "",
    assignedTo: doc.userId_db || "",
    category: doc.category || doc.database_db || RECORD_CATEGORIES.CLIENT,
    product: doc.product_db || "",
    stage: doc.stage_db || "",
    scheduledDate: doc.date_db || "",
    scheduledTime: doc.time_db || "",
    scheduledAt: doc.scheduledAt || null,
    status,
    note: doc.note || "",
    parentReminderId: doc.parentReminderId || null,
    visitRef: doc.visitRef || null,
    taskId: doc.taskId_db || null,
    completedAt: doc.completedAt || null,
    createdAt: doc.createdAt,
  };
}

/**
 * Formats a clean reminder back into the payload expected by SocketListner/Remainder components.
 */
function buildSocketReminderPayload(reminder) {
  if (!reminder) return null;
  return {
    _id: reminder.id,
    client_id: reminder.clientId,
    userId_db: reminder.assignedTo,
    client_name_db: reminder.clientName,
    product_db: reminder.product,
    stage_db: reminder.stage,
    date_db: reminder.scheduledDate,
    time_db: reminder.scheduledTime,
    database_db: reminder.category,
    taskId_db: reminder.taskId,
    ...reminder,
  };
}

async function findPincode(pincode) {
  if (!pincode) return null;
  return pinCodeModel.findOne({ pincode_db: String(pincode).trim() }).lean();
}

async function checkSubscriberExists(clientId) {
  const doc = await clientSubscriptionModel
    .findOne({ client_id: clientId })
    .select("client_id client_name_db")
    .lean();
  return doc
    ? { clientId: doc.client_id, clientName: doc.client_name_db || "" }
    : null;
}

/**
 * Resolves a client record across Client master, Raw dump, or historical snapshots.
 */
async function findClientOrRawByClientId(clientId) {
  const client = await clientModel.findOne({ client_id: clientId }).lean();
  if (client) {
    return { record: mapClientRecord(client, "client"), source: "client" };
  }

  const raw = await rawDataModel.findOne({ client_id: clientId }).lean();
  if (raw) {
    return { record: mapClientRecord(raw, "raw"), source: "raw" };
  }

  const latestHistory = await clientHistoryModel
    .findOne({ client_id: clientId })
    .sort({ client_visiting_id: -1, _id: -1 })
    .lean();
  if (latestHistory) {
    return {
      record: mapClientRecord(latestHistory, "history"),
      source: "history",
    };
  }

  return null;
}

async function findVisitsByClientId(clientId, sortDir = 1) {
  const docs = await clientHistoryModel
    .find({ client_id: clientId })
    .sort({ client_visiting_id: sortDir, createdAt: sortDir })
    .lean();
  return docs.map(mapHistoryRecord);
}

async function findActiveReminderByClientId(clientId) {
  const doc = await remainderModel
    .findOne({
      client_id: clientId,
      $or: [
        { category: RECORD_CATEGORIES.CLIENT },
        { category: { $exists: false } },
      ],
      $and: [
        {
          $or: [
            { status: REMINDER_STATUS.PENDING },
            { status: { $exists: false }, status_db: false },
          ],
        },
      ],
    })
    .sort({ scheduledAt: 1, createdAt: -1 })
    .lean();
  return mapReminderRecord(doc);
}

async function findReminderById(reminderId) {
  const doc = await remainderModel.findById(reminderId).lean();
  return mapReminderRecord(doc);
}

function buildMasterColumns(dto, { currentDate, followUpDate, followUpTime }) {
  return {
    client_serial_no_id: dto.serialNo,
    client_id: dto.clientId,
    userId_db: dto.userId,
    optical_name1_db: dto.businessNames[0] || "",
    optical_name2_db: dto.businessNames[1] || "",
    optical_name3_db: dto.businessNames[2] || "",
    client_name_db: dto.clientName,
    address_1_db: dto.addresses[0] || "",
    address_2_db: dto.addresses[1] || "",
    address_3_db: dto.addresses[2] || "",
    district_db: dto.district,
    state_db: dto.state,
    pincode_db: dto.pincode,
    mobile_1_db: dto.mobiles[0] || "",
    mobile_2_db: dto.mobiles[1] || "",
    mobile_3_db: dto.mobiles[2] || "",
    email_1_db: dto.emails[0] || "",
    email_2_db: dto.emails[1] || "",
    email_3_db: dto.emails[2] || "",
    followup_db: followUpDate,
    website_db: dto.website,
    remarks_db: dto.remark,
    quotationShare_db: dto.quotationShare,
    callType_db: dto.callType,
    expectedDate_db: dto.expectedDate,
    verifiedBy_db: dto.verifiedBy,
    assignBy: dto.assignBy,
    assignTo: dto.assignTo,
    stage_db: dto.stages,
    product_db: dto.product,
    country_db: dto.country,
    time_db: followUpTime,
    date_db: currentDate,
    isActive_db: true,
    accountStatus: CLIENT_ACCOUNT_STATUS.ACTIVE,
    database_status_db: RECORD_CATEGORIES.CLIENT,
    tracking_db: dto.tracker,
    label_db: dto.label,
    shopType_db: dto.shopType,
    completion_db: {
      receivedProduct:
        dto.reminder.receivedProduct || dto.product?.[0]?.label || "",
      status: dto.reminder.status,
      newExpectedDate: dto.reminder.date,
      newTime: dto.reminder.time,
      newRemark: dto.reminder.note,
      newStage: dto.reminder.stage,
    },
    amountDetails_db: dto.amountDetails,
    additional_db: dto.additional,
  };
}

async function upsertClientMaster(dto, meta) {
  const columns = buildMasterColumns(dto, meta);
  const resolvedVerifiedBy =
    meta.resolvedVerifiedBy !== undefined
      ? meta.resolvedVerifiedBy
      : dto.verifiedBy;

  const setFields = {
    ...columns,
    verifiedBy_db: resolvedVerifiedBy,
    client_visiting_id: String(meta.visitNo),
    action_db: meta.action,
  };

  if (meta.basicInfoUpdatedBy !== undefined) {
    setFields.basicInfoUpdatedBy = meta.basicInfoUpdatedBy;
  }
  if (meta.basicInfoUpdatedAt !== undefined) {
    setFields.basicInfoUpdatedAt = meta.basicInfoUpdatedAt;
  }
  if (meta.isDefaulter !== undefined) {
    setFields.isDefaulter = Boolean(meta.isDefaulter);
    setFields.defaulterUpdatedAt = meta.defaulterUpdatedAt || null;
    setFields.defaulterUpdatedBy = meta.defaulterUpdatedBy || "";
  }

  const doc = await clientModel
    .findOneAndUpdate(
      { client_id: dto.clientId },
      {
        $set: setFields,
        $max: { visitCount: meta.visitNo },
      },
      { upsert: true, new: true, runValidators: true }
    )
    .lean();
  return mapClientRecord(doc, "client");
}

async function insertClientMaster(dto, meta) {
  const columns = buildMasterColumns(dto, meta);
  const resolvedVerifiedBy =
    meta.resolvedVerifiedBy !== undefined
      ? meta.resolvedVerifiedBy
      : dto.verifiedBy;

  const created = await clientModel.create({
    ...columns,
    ...(dto.idempotencyKey ? { idempotencyKey: dto.idempotencyKey } : {}),
    verifiedBy_db: resolvedVerifiedBy,
    basicInfoUpdatedBy: meta.basicInfoUpdatedBy || "",
    basicInfoUpdatedAt: meta.basicInfoUpdatedAt || null,
    isDefaulter: Boolean(meta.isDefaulter),
    defaulterUpdatedAt: meta.defaulterUpdatedAt || null,
    defaulterUpdatedBy: meta.defaulterUpdatedBy || "",
    client_visiting_id: String(meta.visitNo),
    visitCount: meta.visitNo,
    action_db: meta.action,
  });

  return mapClientRecord(created.toObject(), "client");
}

async function findByIdempotencyKey(idempotencyKey) {
  if (!idempotencyKey) return null;
  const doc = await clientModel
    .findOne({ idempotencyKey: String(idempotencyKey).trim() })
    .lean();
  return doc ? mapClientRecord(doc, "client") : null;
}

async function findMaxHistoryVisitForClient(clientId) {
  if (!clientId) return 0;
  const latest = await clientHistoryModel
    .findOne({ client_id: clientId })
    .sort({ client_visiting_id: -1 })
    .select("client_visiting_id")
    .lean();
  return Number(latest?.client_visiting_id) || 0;
}

function extractNumericSuffix(value) {
  if (value === undefined || value === null) return 0;
  const match = String(value).match(/(\d+)$/);
  return match ? parseInt(match[1], 10) : 0;
}

async function findMaxNumericClientSerial() {
  const [latestClient, latestRaw, latestSub] = await Promise.all([
    clientModel
      .findOne({})
      .sort({ _id: -1 })
      .select("client_id client_serial_no_id")
      .lean(),
    rawDataModel
      .findOne({})
      .sort({ _id: -1 })
      .select("client_id client_serial_no_id")
      .lean(),
    clientSubscriptionModel
      .findOne({})
      .sort({ _id: -1 })
      .select("client_id client_serial_no_id")
      .lean(),
  ]);

  const candidates = [latestClient, latestRaw, latestSub].flatMap((doc) => [
    extractNumericSuffix(doc?.client_serial_no_id),
    extractNumericSuffix(doc?.client_id),
  ]);
  return Math.max(0, ...candidates);
}

async function deleteClientByIdOnRollback(clientId) {
  if (!clientId) return;
  await clientModel.deleteOne({ client_id: clientId });
}

async function createHistorySnapshot(dto, meta) {
  const columns = buildMasterColumns(dto, meta);
  const created = await clientHistoryModel.create({
    ...columns,
    // Do not repeat verifiedBy_db on routine feedback visits; Verify creates an explicit Verify snapshot
    verifiedBy_db: meta.historyVerifiedBy ?? "",
    client_visiting_id: meta.visitNo,
    client_History_id: `H${dto.clientId}_${meta.visitNo}`,
    action_db: meta.action,
    database_status_db: RECORD_CATEGORIES.CLIENT,
    category: RECORD_CATEGORIES.CLIENT,
    taskId_db: dto.taskId,
    isFromReminder: Boolean(meta.isFromReminder),
    reminderRef: meta.reminderRef || null,
  });
  const rawHistoryDoc = created.toObject();
  return {
    visit: mapHistoryRecord(rawHistoryDoc),
    rawHistoryDoc,
  };
}

async function findBaseDocForAudit(clientId) {
  const clientDoc = await clientModel.findOne({ client_id: clientId }).lean();
  if (clientDoc) return clientDoc;
  const rawDoc = await rawDataModel.findOne({ client_id: clientId }).lean();
  if (rawDoc) return rawDoc;
  return clientHistoryModel
    .findOne({ client_id: clientId })
    .sort({ client_visiting_id: -1, _id: -1 })
    .lean();
}

async function createAuditHistorySnapshot({
  baseDoc,
  clientId,
  visitNo,
  action,
  actorId,
  verifiedBy = "",
  remark = "",
  dateStr,
  timeStr,
  isActive = true,
}) {
  const created = await clientHistoryModel.create({
    client_serial_no_id: baseDoc?.client_serial_no_id || "",
    client_id: clientId,
    userId_db: actorId || baseDoc?.userId_db || "NA",
    client_visiting_id: visitNo,
    client_History_id: `H${clientId}_${visitNo}`,
    client_name_db: baseDoc?.client_name_db || "",
    optical_name1_db: baseDoc?.optical_name1_db || baseDoc?.client_name_db || clientId,
    optical_name2_db: baseDoc?.optical_name2_db || "",
    optical_name3_db: baseDoc?.optical_name3_db || "",
    address_1_db: baseDoc?.address_1_db || "",
    address_2_db: baseDoc?.address_2_db || "",
    address_3_db: baseDoc?.address_3_db || "",
    district_db: baseDoc?.district_db || "",
    state_db: baseDoc?.state_db || "",
    pincode_db: baseDoc?.pincode_db || "",
    country_db: baseDoc?.country_db || "INDIA",
    mobile_1_db: baseDoc?.mobile_1_db || "0000000000",
    mobile_2_db: baseDoc?.mobile_2_db || "",
    mobile_3_db: baseDoc?.mobile_3_db || "",
    email_1_db: baseDoc?.email_1_db || "",
    email_2_db: baseDoc?.email_2_db || "",
    email_3_db: baseDoc?.email_3_db || "",
    assignBy: baseDoc?.assignBy || "NA",
    assignTo: baseDoc?.assignTo || actorId || "NA",
    verifiedBy_db: verifiedBy,
    action_db: action,
    remarks_db: remark,
    date_db: dateStr,
    time_db: timeStr,
    isActive_db: isActive,
    database_status_db: RECORD_CATEGORIES.CLIENT,
    category: RECORD_CATEGORIES.CLIENT,
    product_db: [],
    stage_db: [],
  });
  return mapHistoryRecord(created.toObject());
}

async function cancelPendingRemindersByClientId(clientId) {
  return remainderModel.updateMany(
    {
      client_id: clientId,
      $or: [
        { category: RECORD_CATEGORIES.CLIENT },
        { category: { $exists: false } },
      ],
      $and: [
        {
          $or: [
            { status: REMINDER_STATUS.PENDING },
            { status: { $exists: false }, status_db: false },
          ],
        },
      ],
    },
    {
      $set: {
        status: REMINDER_STATUS.CANCELLED,
        status_db: true,
        operation_db: "Cancel",
        completedAt: new Date(),
      },
    }
  );
}

async function updateClientActiveReminder(clientId, activeReminderId) {
  const doc = await clientModel
    .findOneAndUpdate(
      { client_id: clientId },
      { $set: { activeReminderId } },
      { new: true }
    )
    .lean();
  return mapClientRecord(doc, "client");
}

async function updateClientDefaulterStatus(
  clientId,
  { isDefaulter, actorId = "" }
) {
  const updateFields = {
    isDefaulter: Boolean(isDefaulter),
    defaulterUpdatedAt: new Date(),
    defaulterUpdatedBy: actorId || "",
  };
  const [updated] = await Promise.all([
    clientModel
      .findOneAndUpdate({ client_id: clientId }, { $set: updateFields }, { new: true })
      .lean(),
    clientSubscriptionModel.findOneAndUpdate(
      { client_id: clientId },
      { $set: updateFields }
    ),
  ]);
  return mapClientRecord(updated, "client");
}

async function updateHistoryReminderRef(historyId, reminderRef) {
  const doc = await clientHistoryModel
    .findByIdAndUpdate(historyId, { $set: { reminderRef } }, { new: true })
    .lean();
  return mapHistoryRecord(doc);
}

async function markRawClientConverted(clientId) {
  await rawDataModel.findOneAndUpdate(
    { client_id: clientId },
    {
      $set: {
        database_status_db: RECORD_CATEGORIES.CLIENT,
        isActive_db: false,
      },
    }
  );
}

function mapReminderStatusToOperation(status) {
  if (
    status === REMINDER_STATUS.POSTPONED ||
    status === REMINDER_STATUS.RESCHEDULED
  ) {
    return "Reschedule";
  }
  if (status === REMINDER_STATUS.DONE) return "Completed";
  if (status === REMINDER_STATUS.CANCELLED) return "Cancel";
  return "Schedule";
}

async function createReminder({
  clientId,
  assignedTo,
  clientName,
  product,
  stage,
  scheduledDate,
  scheduledTime,
  scheduledAt,
  note,
  parentReminderId = null,
  visitRef = null,
  taskId = null,
  category = RECORD_CATEGORIES.CLIENT,
}) {
  const doc = await remainderModel.create({
    client_id: clientId,
    userId_db: assignedTo,
    client_name_db: clientName,
    product_db: product,
    stage_db: stage,
    date_db: scheduledDate,
    time_db: scheduledTime,
    status_db: false,
    operation_db: "Schedule",
    database_db: category,
    taskId_db: taskId,
    category,
    status: REMINDER_STATUS.PENDING,
    scheduledAt,
    note,
    parentReminderId,
    visitRef,
  });
  return mapReminderRecord(doc.toObject());
}

async function updateReminderStatus(reminderId, status, extraFields = {}) {
  const isClosed =
    status === REMINDER_STATUS.DONE || status === REMINDER_STATUS.CANCELLED;

  const doc = await remainderModel
    .findByIdAndUpdate(
      reminderId,
      {
        $set: {
          status,
          status_db: isClosed,
          operation_db: mapReminderStatusToOperation(status),
          ...extraFields,
        },
      },
      { new: true, runValidators: true }
    )
    .lean();
  return mapReminderRecord(doc);
}

async function setAccountStatus(
  clientId,
  accountStatus,
  { actorId = "", visitNo = null } = {}
) {
  const isActive = accountStatus !== CLIENT_ACCOUNT_STATUS.DEACTIVATED;
  const statusUpdate = {
    accountStatus,
    isActive_db: isActive,
    ...(isActive
      ? { deactivatedBy: "", deactivatedAt: null }
      : {
        deactivatedBy: actorId || "",
        deactivatedAt: new Date(),
        activeReminderId: null,
      }),
    ...(visitNo !== null
      ? { client_visiting_id: String(visitNo), visitCount: visitNo }
      : {}),
  };

  const updated = await clientModel
    .findOneAndUpdate(
      { client_id: clientId },
      { $set: statusUpdate },
      { new: true }
    )
    .lean();

  const rawUpdated = await rawDataModel
    .findOneAndUpdate(
      { client_id: clientId },
      { $set: { isActive_db: isActive } },
      { new: true }
    )
    .lean();

  await clientHistoryModel.updateMany(
    { client_id: clientId, database_status_db: RECORD_CATEGORIES.CLIENT },
    { $set: { isActive_db: isActive } }
  );

  if (updated) return mapClientRecord(updated, "client");
  if (rawUpdated) return mapClientRecord(rawUpdated, "raw");
  return null;
}

async function verifyClient(clientId, verifiedBy, visitNo = null) {
  const updateSet = {
    verifiedBy_db: verifiedBy,
    ...(visitNo !== null
      ? { client_visiting_id: String(visitNo), visitCount: visitNo }
      : {}),
  };

  const updated = await clientModel
    .findOneAndUpdate(
      { client_id: clientId },
      { $set: updateSet },
      { new: true }
    )
    .lean();

  const rawUpdated = await rawDataModel
    .findOneAndUpdate(
      { client_id: clientId },
      { $set: { verifiedBy_db: verifiedBy } },
      { new: true }
    )
    .lean();

  if (updated) return mapClientRecord(updated, "client");
  if (rawUpdated) return mapClientRecord(rawUpdated, "raw");
  return null;
}

module.exports = {
  findPincode,
  checkSubscriberExists,
  findClientOrRawByClientId,
  findBaseDocForAudit,
  findVisitsByClientId,
  findActiveReminderByClientId,
  findReminderById,
  findByIdempotencyKey,
  findMaxHistoryVisitForClient,
  findMaxNumericClientSerial,
  deleteClientByIdOnRollback,
  upsertClientMaster,
  insertClientMaster,
  createHistorySnapshot,
  createAuditHistorySnapshot,
  cancelPendingRemindersByClientId,
  updateClientActiveReminder,
  updateClientDefaulterStatus,
  updateHistoryReminderRef,
  markRawClientConverted,
  createReminder,
  updateReminderStatus,
  setAccountStatus,
  verifyClient,
  buildSocketReminderPayload,
};

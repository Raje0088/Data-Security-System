const crypto = require("crypto");
const PdfPrinter = require("pdfmake");
const vfs = require("pdfmake/build/vfs_fonts.js").pdfMake.vfs;
const { paymentModel } = require("../models/paymentHistoryModel");
const { clientModel } = require("../models/clientModel");
const { clientHistoryModel } = require("../models/historyModel");
const { clientSubscriptionModel } = require("../models/clientSubscriptionModel");
const { rawDataModel } = require("../models/rawDataModel");
const {
  CLIENT_ACCOUNT_STATUS,
  PAYMENT_BILLING_TYPES,
  RECORD_CATEGORIES,
} = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const { getDateAndTime } = require("../utils/getLocalTimeAndDate");
const { getNextGobalCounterSequence } = require("../utils/getNextSequence");

/**
 * Generates a collision-free plan payment ID:
 * PAY-<CLIENT_ID>-<PRODUCT>-<INST|AMC>-<UUID8>-<TIMESTAMP>
 */
function generatePlanPaymentId(clientId, product, billingType) {
  const cleanClient = String(clientId || "CLIENT")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
  const cleanProduct = String(product || "PRODUCT")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const typeTag =
    billingType === PAYMENT_BILLING_TYPES.AMC ? "AMC" : "INST";
  const shortUuid = crypto.randomUUID().split("-")[0];
  return `PAY-${cleanClient}-${cleanProduct}-${typeTag}-${shortUuid}-${Date.now()}`;
}

function resolveBillingType(rawBillingType, stage, recoveryType) {
  const normalized = String(
    rawBillingType || recoveryType || stage || ""
  )
    .trim()
    .toLowerCase();
  if (normalized === "amc") {
    return PAYMENT_BILLING_TYPES.AMC;
  }
  return PAYMENT_BILLING_TYPES.INSTALLATION;
}

/**
 * Promotes a prospective Client into SubscriberUser idempotently when any payment is recorded.
 */
async function promoteClientToSubscriber(clientId, extraSnapshot = {}) {
  if (!clientId) return null;
  const existingSub = await clientSubscriptionModel
    .findOne({ client_id: clientId })
    .lean();

  const clientDoc = await clientModel.findOne({ client_id: clientId }).lean();
  const [currentDate, currentTime] = getDateAndTime().split("T");
  const subscriptionId = clientId.replace(/^C/i, "U");

  if (!existingSub) {
    const baseDoc = clientDoc || {};
    const upsertFields = {
      client_serial_no_id:
        extraSnapshot.clientSerialNo || baseDoc.client_serial_no_id || clientId,
      client_id: clientId,
      client_subscription_id: subscriptionId,
      userId_db: extraSnapshot.userId || baseDoc.userId_db || "",
      optical_name1_db:
        extraSnapshot.opticalName || baseDoc.optical_name1_db || "Unknown",
      optical_name2_db: baseDoc.optical_name2_db || "",
      optical_name3_db: baseDoc.optical_name3_db || "",
      client_name_db: extraSnapshot.clientName || baseDoc.client_name_db || "",
      address_1_db: baseDoc.address_1_db || "",
      address_2_db: baseDoc.address_2_db || "",
      address_3_db: baseDoc.address_3_db || "",
      district_db: baseDoc.district_db || "",
      state_db: baseDoc.state_db || "",
      pincode_db: extraSnapshot.pincode || baseDoc.pincode_db || "",
      mobile_1_db: extraSnapshot.mobile || baseDoc.mobile_1_db || "0000000000",
      mobile_2_db: baseDoc.mobile_2_db || "",
      mobile_3_db: baseDoc.mobile_3_db || "",
      email_1_db: baseDoc.email_1_db || "",
      email_2_db: baseDoc.email_2_db || "",
      email_3_db: baseDoc.email_3_db || "",
      followup_db: baseDoc.followup_db || currentDate,
      website_db: baseDoc.website_db || "",
      remarks_db: baseDoc.remarks_db || "",
      quotationShare_db:
        extraSnapshot.quotationShare || baseDoc.quotationShare_db || "",
      callType_db: baseDoc.callType_db || "Out-bound",
      expectedDate_db: baseDoc.expectedDate_db || "",
      verifiedBy_db: baseDoc.verifiedBy_db || "",
      assignBy: baseDoc.assignBy || "NA",
      assignTo: baseDoc.assignTo || extraSnapshot.userId || "NA",
      stage_db: extraSnapshot.stageList || baseDoc.stage_db || [],
      product_db: extraSnapshot.productList || baseDoc.product_db || [],
      country_db: baseDoc.country_db || "INDIA",
      time_db: baseDoc.time_db || currentTime,
      date_db: currentDate,
      action_db: "Converted to User",
      database_status_db: RECORD_CATEGORIES.USER,
      accountStatus: CLIENT_ACCOUNT_STATUS.SUBSCRIBER,
      isSubscriber_db: true,
      isActive_db: true,
      isDefaulter: Boolean(baseDoc.isDefaulter),
      defaulterUpdatedAt: baseDoc.defaulterUpdatedAt || null,
      defaulterUpdatedBy: baseDoc.defaulterUpdatedBy || "",
      label_db: baseDoc.label_db || "",
      shopType_db: baseDoc.shopType_db || "Retail",
      amountDetails_db: extraSnapshot.amountDetails || baseDoc.amountDetails_db || {},
    };

    await clientSubscriptionModel.findOneAndUpdate(
      { client_id: clientId },
      { $setOnInsert: upsertFields },
      { upsert: true, new: true }
    );
    await getNextGobalCounterSequence("rawSerialNumber");
  }

  await Promise.all([
    clientModel.findOneAndUpdate(
      { client_id: clientId },
      {
        $set: {
          isSubscriber_db: true,
          accountStatus: CLIENT_ACCOUNT_STATUS.SUBSCRIBER,
        },
      }
    ),
    rawDataModel.findOneAndUpdate(
      { client_id: clientId },
      { $set: { database_status_db: RECORD_CATEGORIES.USER, isActive_db: false } }
    ),
  ]);

  return subscriptionId;
}

/**
 * Shared single source of truth for recording one single-product payment (full, installment, or recovery).
 */
async function recordPaymentEntry({
  clientId,
  userId,
  product,
  billingType: rawBillingType,
  isRecovery = false,
  paymentId = "",
  stage = "",
  recoveryType = "",
  category = RECORD_CATEGORIES.CLIENT,
  visitRef = null,
  amountDetails = {},
  opticalName = "",
  mobile = "",
  clientName = "",
  pincode = "",
  quotationShare = "",
  clientSerialNo = "",
  stageList = [],
  productList = [],
}) {
  const cleanClientId = String(clientId || "").trim();
  const cleanProduct = String(product || "").trim();
  if (!cleanProduct) {
    throw AppError.badRequest(MESSAGES.PAYMENT.PRODUCT_REQUIRED);
  }

  const newAmount = Number(amountDetails.newAmount) || 0;
  if (newAmount <= 0) {
    throw AppError.badRequest(MESSAGES.PAYMENT.AMOUNT_REQUIRED);
  }

  const requestedIsRecovery = Boolean(isRecovery || stage === "Recovery");
  let resolvedBillingType = resolveBillingType(
    rawBillingType,
    stage,
    recoveryType
  );

  // Check subscriber status before allowing AMC plans
  const existingSubscriber = await clientSubscriptionModel
    .findOne({ client_id: cleanClientId })
    .select("client_id")
    .lean();

  let targetPaymentId = String(paymentId || amountDetails.paymentId || "").trim();
  let finalCost = Number(amountDetails.finalCost) || 0;
  let extraCharges = Number(amountDetails.extraCharges) || 0;
  let totalAmount = finalCost + extraCharges;
  let paidAmount = newAmount;
  let balanceAmount = totalAmount - paidAmount;

  if (requestedIsRecovery) {
    const planFilter = targetPaymentId
      ? { client_id: cleanClientId, paymentId_db: targetPaymentId }
      : {
          client_id: cleanClientId,
          product_db: cleanProduct,
          billingType: resolvedBillingType,
          balanceAmount_db: { $gt: 0 },
        };

    const existingPlan = await paymentModel
      .findOne(planFilter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    if (!existingPlan || Number(existingPlan.balanceAmount_db) <= 0) {
      throw AppError.notFound(MESSAGES.PAYMENT.PLAN_NOT_FOUND);
    }

    targetPaymentId =
      existingPlan.paymentId_db ||
      generatePlanPaymentId(
        cleanClientId,
        existingPlan.product_db || cleanProduct,
        existingPlan.billingType || resolvedBillingType
      );
    resolvedBillingType =
      existingPlan.billingType ||
      resolveBillingType(null, existingPlan.stage_db, existingPlan.recoveryType_db);
    finalCost = Number(existingPlan.finalCost_db) || 0;
    extraCharges = Number(existingPlan.extraCharges_db) || 0;
    totalAmount = Number(existingPlan.totalAmount_db) || finalCost + extraCharges;
    const prevPaid = Number(existingPlan.paidAmount_db) || 0;
    paidAmount = prevPaid + newAmount;
    if (paidAmount > totalAmount) {
      throw AppError.badRequest(MESSAGES.PAYMENT.EXCEEDS_TOTAL);
    }
    balanceAmount = totalAmount - paidAmount;
  } else {
    if (
      resolvedBillingType === PAYMENT_BILLING_TYPES.AMC &&
      category !== RECORD_CATEGORIES.USER &&
      !existingSubscriber
    ) {
      throw AppError.badRequest(MESSAGES.PAYMENT.AMC_USER_ONLY);
    }

    if (totalAmount <= 0) {
      throw AppError.badRequest(MESSAGES.PAYMENT.EXCEEDS_TOTAL);
    }
    if (paidAmount > totalAmount) {
      throw AppError.badRequest(MESSAGES.PAYMENT.EXCEEDS_TOTAL);
    }

    targetPaymentId = generatePlanPaymentId(
      cleanClientId,
      cleanProduct,
      resolvedBillingType
    );
  }

  const effectiveStageLabel = requestedIsRecovery
    ? "Recovery"
    : resolvedBillingType === PAYMENT_BILLING_TYPES.AMC
    ? "Amc"
    : "Installation/Hosting/Sell";

  const resolvedCategory =
    category === RECORD_CATEGORIES.USER || existingSubscriber
      ? RECORD_CATEGORIES.USER
      : RECORD_CATEGORIES.CLIENT;

  const created = await paymentModel.create({
    paymentId_db: targetPaymentId,
    userId_db: userId || "",
    client_id: cleanClientId,
    client_name_db: clientName || "",
    optical_name1_db: opticalName || "",
    mobile_1_db: mobile || "",
    pincode_db: pincode || "",
    quotationShare_db: quotationShare || "",
    product_db: cleanProduct,
    stage_db: effectiveStageLabel,
    recoveryType_db: requestedIsRecovery ? resolvedBillingType : "",
    billingType: resolvedBillingType,
    isRecovery: requestedIsRecovery,
    category: resolvedCategory,
    visitRef: visitRef || null,
    totalAmount_db: totalAmount,
    paidAmount_db: paidAmount,
    extraCharges_db: extraCharges,
    finalCost_db: finalCost,
    newAmount_db: newAmount,
    balanceAmount_db: balanceAmount,
    gst_db: String(amountDetails.gst || "").trim(),
    referenceId_db: String(amountDetails.referenceId || "").trim(),
    mode_db: String(amountDetails.mode || "").trim(),
    paymentDone_db: balanceAmount === 0,
  });

  if (visitRef) {
    await clientHistoryModel.findByIdAndUpdate(visitRef, {
      $set: { paymentRef: created._id },
    });
  }

  // Paying any amount in ClientPage (even first installment) converts Client -> SubscriberUser
  let promotedToSubscriber = Boolean(existingSubscriber);
  if (
    resolvedBillingType === PAYMENT_BILLING_TYPES.INSTALLATION &&
    !existingSubscriber
  ) {
    await promoteClientToSubscriber(cleanClientId, {
      clientSerialNo,
      userId,
      opticalName,
      clientName,
      pincode,
      mobile,
      quotationShare,
      stageList,
      productList,
      amountDetails: {
        totalAmount,
        paidAmount,
        extraCharges,
        finalCost,
        newAmount,
        balanceAmount,
        gst: String(amountDetails.gst || "").trim(),
        referenceId: String(amountDetails.referenceId || "").trim(),
        mode: String(amountDetails.mode || "").trim(),
        paymentId: targetPaymentId,
      },
    });
    promotedToSubscriber = true;
  }

  if (balanceAmount === 0) {
    const remainingPending = await findPendingPlansByClientId(cleanClientId);
    if (remainingPending.length === 0) {
      const clearDefaulterFields = {
        isDefaulter: false,
        defaulterUpdatedAt: new Date(),
        defaulterUpdatedBy: userId || "",
      };
      await Promise.all([
        clientModel.findOneAndUpdate(
          { client_id: cleanClientId, isDefaulter: true },
          { $set: clearDefaulterFields }
        ),
        clientSubscriptionModel.findOneAndUpdate(
          { client_id: cleanClientId, isDefaulter: true },
          { $set: clearDefaulterFields }
        ),
      ]);
    }
  }

  return {
    transaction: created.toObject(),
    promotedToSubscriber,
  };
}

/**
 * Queries all active incomplete payment plans for a client (grouped by plan paymentId_db).
 */
async function findPendingPlansByClientId(clientId) {
  const rows = await paymentModel.aggregate([
    { $match: { client_id: String(clientId || "").trim() } },
    { $sort: { updatedAt: -1, createdAt: -1 } },
    {
      $group: {
        _id: {
          $ifNull: [
            "$paymentId_db",
            { product: "$product_db", stage: "$stage_db" },
          ],
        },
        doc: { $first: "$$ROOT" },
      },
    },
    { $match: { "doc.balanceAmount_db": { $gt: 0 } } },
    { $sort: { "doc.updatedAt": -1 } },
  ]);

  return rows.map(({ doc }) => {
    const billingType =
      doc.billingType ||
      resolveBillingType(null, doc.stage_db, doc.recoveryType_db);
    return {
      paymentId: doc.paymentId_db || "",
      clientId: doc.client_id,
      product: doc.product_db || "",
      billingType,
      finalCost: Number(doc.finalCost_db) || 0,
      extraCharges: Number(doc.extraCharges_db) || 0,
      totalAmount: Number(doc.totalAmount_db) || 0,
      paidAmount: Number(doc.paidAmount_db) || 0,
      balanceAmount: Number(doc.balanceAmount_db) || 0,
      gst: doc.gst_db || "",
      mode: doc.mode_db || "",
      referenceId: doc.referenceId_db || "",
      updatedAt: doc.updatedAt,
    };
  });
}

const createPaymentHistory = async (req, res, next) => {
  try {
    const {
      amountDetails = {},
      opticalName = "",
      mobile = "",
      tempRecoveryType = "",
      billingType = "",
      isRecovery = false,
      paymentId = "",
      pincode = "",
      userId = "",
      clientId = "",
      clientName = "",
      quotationShare = "",
      product = "",
      stage = "",
      category = RECORD_CATEGORIES.CLIENT,
      visitRef = null,
    } = req.body;

    const { transaction, promotedToSubscriber } = await recordPaymentEntry({
      clientId,
      userId,
      product,
      billingType,
      isRecovery,
      paymentId,
      stage,
      recoveryType: tempRecoveryType,
      category,
      visitRef,
      amountDetails,
      opticalName,
      mobile,
      clientName,
      pincode,
      quotationShare,
    });

    return res.status(201).json({
      success: true,
      message: MESSAGES.PAYMENT.RECORDED,
      result: transaction,
      promotedToSubscriber,
    });
  } catch (err) {
    if (err instanceof AppError) return next(err);
    console.log("internal error in createPaymentHistory", err);
    return res.status(500).json({ message: "internal error", err: err.message });
  }
};

const getPaymentDetailByProduct = async (req, res) => {
  try {
    const { product, clientId, stage, recoveryType, paymentId, billingType } =
      req.query;

    const resolvedType = resolveBillingType(billingType, stage, recoveryType);
    const filter = paymentId
      ? { client_id: clientId, paymentId_db: paymentId }
      : {
          client_id: clientId,
          product_db: product,
          $or: [
            { billingType: resolvedType },
            { stage_db: resolvedType === "AMC" ? "Amc" : "Installation/Hosting/Sell" },
            { recoveryType_db: resolvedType },
          ],
        };

    const lastPayment = await paymentModel
      .findOne(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    if (!lastPayment) {
      return res.status(200).json({
        allowNewEntry: true,
        message: `No previous payment exists for ${product}. You can create a new entry.`,
        lastPayment: null,
      });
    }

    if (lastPayment.balanceAmount_db > 0) {
      return res.status(200).json({
        allowNewEntry: false,
        message: `Amount left to recover ${lastPayment.balanceAmount_db} Rs for ${lastPayment.product_db} (${resolvedType})`,
        lastPayment,
      });
    }

    return res.status(200).json({
      allowNewEntry: true,
      message: "Previous payment is completed. You can create a new entry.",
      lastPayment,
    });
  } catch (err) {
    console.log("internal error", err);
    return res.status(500).json({ message: "internal error", err: err.message });
  }
};

const getProductWisePaymentDetailOfClient = async (req, res) => {
  try {
    const clientId = req.params.clientId || req.query.clientId;
    const plans = await findPendingPlansByClientId(clientId);
    const message = plans
      .map(
        (plan) =>
          `${plan.product} (${plan.billingType}): ₹${plan.balanceAmount} left`
      )
      .join("\n");

    return res.status(200).json({
      success: true,
      message,
      plans,
    });
  } catch (err) {
    console.log("internal error", err);
    return res.status(500).json({ message: "internal error", err: err.message });
  }
};

const receiptPrinter = new PdfPrinter({
  Roboto: {
    normal: Buffer.from(vfs["Roboto-Regular.ttf"], "base64"),
    bold: Buffer.from(vfs["Roboto-Medium.ttf"], "base64"),
    italics: Buffer.from(vfs["Roboto-Italic.ttf"], "base64"),
    bolditalics: Buffer.from(vfs["Roboto-MediumItalic.ttf"], "base64"),
  },
});

function buildTransactionFilter(clientId, filterType) {
  const filter = { client_id: String(clientId || "").trim() };
  const normalized = String(filterType || "").trim();
  if (normalized === "Recovery") {
    filter.$or = [{ isRecovery: true }, { stage_db: "Recovery" }];
  } else if (normalized === "AMC") {
    filter.$or = [{ billingType: "AMC" }, { stage_db: "Amc" }];
  } else if (normalized === "Installation") {
    filter.$or = [
      { billingType: "Installation" },
      { stage_db: "Installation/Hosting/Sell" },
    ];
  }
  return filter;
}

const getPaymentHistory = async (req, res) => {
  try {
    const clientId = req.params.id;
    const { page, limit, billingType } = req.query;

    const filter = buildTransactionFilter(clientId, billingType);
    const [allMatching, pendingPlans] = await Promise.all([
      paymentModel.find(filter).sort({ createdAt: -1 }).lean(),
      findPendingPlansByClientId(clientId),
    ]);

    const totalCollected = allMatching.reduce(
      (sum, row) => sum + (Number(row.newAmount_db) || 0),
      0
    );
    const totalPending = pendingPlans.reduce(
      (sum, plan) => sum + (Number(plan.balanceAmount) || 0),
      0
    );

    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);
    let rows = allMatching;
    if (parsedPage > 0 && parsedLimit > 0) {
      const start = (parsedPage - 1) * parsedLimit;
      rows = allMatching.slice(start, start + parsedLimit);
    }

    return res.status(200).json({
      success: true,
      message: MESSAGES.PAYMENT.FETCHED,
      result: rows,
      totalCount: allMatching.length,
      summary: {
        transactionCount: allMatching.length,
        totalCollected,
        totalPending,
        pendingPlanCount: pendingPlans.length,
      },
    });
  } catch (err) {
    console.log("internal error", err);
    return res.status(500).json({ message: "internal error", err: err.message });
  }
};

const downloadPaymentReceiptPdf = async (req, res) => {
  try {
    const clientId = req.params.id;
    const { billingType } = req.query;
    const filter = buildTransactionFilter(clientId, billingType);

    const [transactions, pendingPlans, clientDoc] = await Promise.all([
      paymentModel.find(filter).sort({ createdAt: -1 }).lean(),
      findPendingPlansByClientId(clientId),
      clientModel
        .findOne({ client_id: clientId })
        .select("client_name_db optical_name1_db mobile_1_db")
        .lean(),
    ]);

    const firstRow = transactions[0] || {};
    const clientName =
      clientDoc?.client_name_db || firstRow.client_name_db || "N/A";
    const businessName =
      clientDoc?.optical_name1_db || firstRow.optical_name1_db || "N/A";
    const mobile = clientDoc?.mobile_1_db || firstRow.mobile_1_db || "N/A";

    const totalCollected = transactions.reduce(
      (sum, row) => sum + (Number(row.newAmount_db) || 0),
      0
    );
    const totalPending = pendingPlans.reduce(
      (sum, plan) => sum + (Number(plan.balanceAmount) || 0),
      0
    );

    const tableHeader = [
      "Sr",
      "Date & Time",
      "Product",
      "Type",
      "Final",
      "Extra",
      "Total",
      "Paid Now",
      "Total Paid",
      "Balance",
      "GST%",
      "Mode",
      "Ref ID",
      "By",
    ].map((text) => ({
      text,
      bold: true,
      fillColor: "#2a9d8f",
      color: "#ffffff",
      fontSize: 8,
    }));

    const tableRows = transactions.map((item, idx) => {
      const dateStr = item.createdAt
        ? new Date(item.createdAt).toISOString().split("T")[0]
        : "-";
      const timeStr = item.createdAt
        ? new Date(item.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "";
      const typeLabel = item.isRecovery
        ? `${item.billingType || item.recoveryType_db || "Plan"} (Recovery)`
        : item.billingType || item.stage_db || "-";

      return [
        String(idx + 1),
        `${dateStr} ${timeStr}`.trim(),
        item.product_db || "-",
        typeLabel,
        `₹${Number(item.finalCost_db) || 0}`,
        `₹${Number(item.extraCharges_db) || 0}`,
        `₹${Number(item.totalAmount_db) || 0}`,
        `₹${Number(item.newAmount_db) || 0}`,
        `₹${Number(item.paidAmount_db) || 0}`,
        `₹${Number(item.balanceAmount_db) || 0}`,
        item.gst_db || "-",
        item.mode_db || "-",
        item.referenceId_db || "-",
        item.userId_db || "-",
      ];
    });

    const docDefinition = {
      pageSize: "A4",
      pageOrientation: "landscape",
      pageMargins: [24, 28, 24, 30],
      content: [
        {
          columns: [
            {
              stack: [
                {
                  text: "PAYMENT TRANSACTION STATEMENT",
                  fontSize: 14,
                  bold: true,
                  color: "#1a1f2e",
                },
                {
                  text: `Client ID: ${clientId}  |  Name: ${clientName}  |  Business: ${businessName}  |  Mobile: ${mobile}`,
                  fontSize: 9,
                  color: "#3d4350",
                  margin: [0, 4, 0, 0],
                },
              ],
            },
            {
              stack: [
                {
                  text: `Total Collected: ₹${totalCollected.toLocaleString("en-IN")}`,
                  fontSize: 10,
                  bold: true,
                  color: "#2a9d8f",
                  alignment: "right",
                },
                {
                  text: `Pending Balance: ₹${totalPending.toLocaleString("en-IN")}`,
                  fontSize: 10,
                  bold: true,
                  color: totalPending > 0 ? "#e63946" : "#2a9d8f",
                  alignment: "right",
                  margin: [0, 2, 0, 0],
                },
              ],
            },
          ],
          margin: [0, 0, 0, 12],
        },
        transactions.length > 0
          ? {
              table: {
                headerRows: 1,
                widths: [
                  18, 68, 56, 72, 40, 36, 42, 44, 46, 44, 28, 46, 56, 40,
                ],
                body: [tableHeader, ...tableRows],
              },
              layout: {
                fillColor: (rowIndex) =>
                  rowIndex === 0 ? "#2a9d8f" : rowIndex % 2 === 0 ? "#f4f6f8" : null,
                hLineColor: () => "#e2e6ea",
                vLineColor: () => "#e2e6ea",
              },
            }
          : {
              text: "No payment transactions recorded for the selected filter.",
              fontSize: 10,
              color: "#8a93a2",
              margin: [0, 20, 0, 0],
            },
      ],
      defaultStyle: { fontSize: 8 },
      footer: (currentPage, pageCount) => ({
        text: `Generated ${new Date().toLocaleString()}   |   Page ${currentPage} of ${pageCount}`,
        alignment: "right",
        fontSize: 7,
        color: "#8a93a2",
        margin: [0, 0, 24, 0],
      }),
    };

    const pdfDoc = receiptPrinter.createPdfKitDocument(docDefinition);
    const chunks = [];
    const pdfBuffer = await new Promise((resolve, reject) => {
      pdfDoc.on("data", (chunk) => chunks.push(chunk));
      pdfDoc.on("end", () => resolve(Buffer.concat(chunks)));
      pdfDoc.on("error", reject);
      pdfDoc.end();
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="receipt-${String(clientId || "client")}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (err) {
    console.log("internal error downloading receipt pdf", err);
    return res.status(500).json({ message: "Failed to download receipt PDF" });
  }
};

module.exports = {
  generatePlanPaymentId,
  recordPaymentEntry,
  promoteClientToSubscriber,
  findPendingPlansByClientId,
  createPaymentHistory,
  getPaymentHistory,
  downloadPaymentReceiptPdf,
  getPaymentDetailByProduct,
  getProductWisePaymentDetailOfClient,
};

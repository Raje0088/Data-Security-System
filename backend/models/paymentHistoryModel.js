const mongoose = require("mongoose");
const {
  PAYMENT_BILLING_TYPES,
  RECORD_CATEGORIES,
} = require("../config/constants");

const paymentSchema = new mongoose.Schema(
  {
    paymentId_db: { type: String, index: true },
    userId_db: String,
    client_id: { type: String, index: true },
    client_name_db: { type: String, default: "" },
    optical_name1_db: { type: String, default: "" },
    mobile_1_db: { type: String, default: "" },
    quotationShare_db: { type: String, default: "" },
    stage_db: { type: String, default: "" },
    recoveryType_db: { type: String, default: "" },
    product_db: { type: String, index: true },
    pincode_db: { type: String, default: "" },
    gst_db: { type: String, default: "" },
    referenceId_db: { type: String, default: "" },
    mode_db: { type: String, default: "" },
    totalAmount_db: { type: Number, default: 0 },
    paidAmount_db: { type: Number, default: 0 },
    extraCharges_db: { type: Number, default: 0 },
    finalCost_db: { type: Number, default: 0 },
    newAmount_db: { type: Number, default: 0 },
    balanceAmount_db: { type: Number, default: 0 },
    paymentDone_db: { type: Boolean, default: false },

    // Normalized multi-product / installment / recovery tracking fields
    category: {
      type: String,
      enum: [RECORD_CATEGORIES.CLIENT, RECORD_CATEGORIES.USER],
      default: RECORD_CATEGORIES.CLIENT,
      index: true,
    },
    billingType: {
      type: String,
      enum: Object.values(PAYMENT_BILLING_TYPES),
      default: PAYMENT_BILLING_TYPES.INSTALLATION,
      index: true,
    },
    isRecovery: { type: Boolean, default: false, index: true },
    visitRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "clientHistoryModel",
      default: null,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ client_id: 1, paymentId_db: 1, updatedAt: -1 });
paymentSchema.index({ client_id: 1, product_db: 1, billingType: 1, updatedAt: -1 });

const paymentModel = mongoose.model("paymentModel", paymentSchema);

module.exports = { paymentModel };

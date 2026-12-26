const express = require("express");
const router = express.Router();
const {
  createPaymentHistory,
  getPaymentDetailByProduct,
  getPaymentHistory,
  downloadPaymentReceiptPdf,
  getProductWisePaymentDetailOfClient,
} = require("../controllers/paymentHistoryController");

router.post("/history", createPaymentHistory);
router.get("/receipt/:id/download", downloadPaymentReceiptPdf);
router.get("/receipt/:id", getPaymentHistory);
router.get("/payment-details", getPaymentDetailByProduct);
router.get("/client-payment-record", getProductWisePaymentDetailOfClient);
router.get("/pending/:clientId", getProductWisePaymentDetailOfClient);

module.exports = router;

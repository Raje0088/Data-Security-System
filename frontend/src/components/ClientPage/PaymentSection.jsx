import React from "react";
import { IoReceipt } from "react-icons/io5";
import CustomInput from "../../UI/CustomInput";
import styles from "./PaymentSection.module.css";

/**
 * Shared payment/recovery details card used by both ClientPage and UserPage.
 */
const PaymentSection = ({
  amountDetails,
  onlinePaymentMode = [],
  onAmountChange,
  onReceiptClick,
  showDefaultModeOption = true,
  readOnlyFields = {},
  newAmountValue,
}) => {
  const resolvedNewAmount =
    newAmountValue !== undefined ? newAmountValue : amountDetails.newAmount;

  return (
    <div className={styles.recovery}>
      <div className={styles.recoveryHeader}>
        <span className={styles.recoveryTitle}>Payment Details</span>
        {onReceiptClick && (
          <button
            type="button"
            className={styles.receiptBtn}
            onClick={onReceiptClick}
            title="View Payment Receipt"
          >
            <IoReceipt />
            <span>Receipt</span>
          </button>
        )}
      </div>

      <div className={styles.recoveryGrid}>
        <CustomInput
          type="number"
          label="Final Cost"
          readOnly={!!readOnlyFields.finalCost}
          value={amountDetails.finalCost}
          onChange={(e) => onAmountChange("finalCost", e.target.value)}
        />
        <CustomInput
          type="number"
          label="Extra Charges"
          readOnly={!!readOnlyFields.extraCharges}
          value={amountDetails.extraCharges}
          onChange={(e) => onAmountChange("extraCharges", e.target.value)}
        />
        <CustomInput
          type="number"
          label="Total"
          readOnly={!!readOnlyFields.totalAmount}
          value={amountDetails.totalAmount}
          onChange={(e) => onAmountChange("totalAmount", e.target.value)}
        />
        <CustomInput
          type="number"
          label="New Amount"
          readOnly={!!readOnlyFields.newAmount}
          value={resolvedNewAmount}
          onChange={(e) => onAmountChange("newAmount", e.target.value)}
        />
        <CustomInput
          type="number"
          label="Paid"
          readOnly={readOnlyFields.paidAmount ?? true}
          value={amountDetails.paidAmount}
          onChange={(e) => onAmountChange("paidAmount", e.target.value)}
        />
        <CustomInput
          type="number"
          label="Balance"
          readOnly={!!readOnlyFields.balanceAmount}
          value={amountDetails.balanceAmount}
          onChange={(e) => onAmountChange("balanceAmount", e.target.value)}
        />
        <CustomInput
          type="text"
          label="GST %"
          min={0}
          max={99}
          readOnly={!!readOnlyFields.gst}
          value={amountDetails.gst}
          onChange={(e) => onAmountChange("gst", e.target.value)}
        />
        <div className={styles.modeField}>
          <label>Mode</label>
          <select
            className={styles.modeSelect}
            value={amountDetails.mode}
            onChange={(e) => onAmountChange("mode", e.target.value)}
          >
            {showDefaultModeOption && <option value="">--Select--</option>}
            {onlinePaymentMode.map((item, idx) => (
              <option key={idx} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <CustomInput
          type="text"
          label="Reference Id"
          readOnly={!!readOnlyFields.referenceId}
          value={amountDetails.referenceId}
          onChange={(e) => onAmountChange("referenceId", e.target.value)}
        />
      </div>
    </div>
  );
};

export default PaymentSection;

import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import { IoMdClose } from "react-icons/io";
import { IoReceipt } from "react-icons/io5";
import { MdPayments } from "react-icons/md";
import styles from "./PaymentModal.module.css";

/**
 * Shared popup modal for single-product payments (One-Time, Installments, and Recovery)
 * used by both ClientPage (Installation only) and UserPage (Installation + AMC + Recovery).
 */
const PaymentModal = ({
  isOpen,
  onClose,
  onApply,
  onClear,
  allowAmc = false,
  productOptions = [],
  defaultProduct = "",
  defaultBillingType = "Installation",
  pendingPlans = [],
  initialDraft = {},
  onlinePaymentMode = [],
  onReceiptClick,
}) => {
  const modalRef = useRef(null);
  const wasOpenRef = useRef(false);

  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [product, setProduct] = useState("");
  const [billingType, setBillingType] = useState("Installation");
  const [isRecovery, setIsRecovery] = useState(false);
  const [finalCost, setFinalCost] = useState("");
  const [extraCharges, setExtraCharges] = useState("");
  const [prevPaid, setPrevPaid] = useState(0);
  const [newAmount, setNewAmount] = useState("");
  const [gst, setGst] = useState("");
  const [mode, setMode] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const applyPlanToForm = (plan) => {
    setIsRecovery(true);
    setSelectedPlanId(plan.paymentId || "");
    setProduct(plan.product || "");
    setBillingType(!allowAmc ? "Installation" : plan.billingType || "Installation");
    setFinalCost(plan.finalCost || 0);
    setExtraCharges(plan.extraCharges || 0);
    setPrevPaid(Number(plan.paidAmount) || 0);
    setNewAmount("");
    setGst(plan.gst || "");
    setMode(plan.mode || "");
    setReferenceId(plan.referenceId || "");
    setErrorMsg("");
  };

  const resetToNewPayment = () => {
    setIsRecovery(false);
    setSelectedPlanId("");
    setProduct(defaultProduct || productOptions?.[0]?.label || "");
    setBillingType(!allowAmc ? "Installation" : defaultBillingType || "Installation");
    setFinalCost("");
    setExtraCharges("");
    setPrevPaid(0);
    setNewAmount("");
    setGst("");
    setMode("");
    setReferenceId("");
    setErrorMsg("");
  };

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    const draftAmount = Number(initialDraft?.newAmount) || 0;
    const matchedPlan =
      (initialDraft?.paymentId
        ? pendingPlans.find((p) => p.paymentId === initialDraft.paymentId)
        : null) || (draftAmount === 0 ? pendingPlans[0] || null : null);

    if (draftAmount > 0) {
      const recovered = Boolean(initialDraft?.isRecovery);
      setIsRecovery(recovered);
      setSelectedPlanId(initialDraft.paymentId || "");
      setProduct(initialDraft.product || defaultProduct || "");
      setBillingType(
        !allowAmc
          ? "Installation"
          : initialDraft.billingType || defaultBillingType || "Installation"
      );
      const fc = Number(initialDraft.finalCost) || 0;
      const ec = Number(initialDraft.extraCharges) || 0;
      const paidTotal = Number(initialDraft.paidAmount) || draftAmount;
      setFinalCost(fc || "");
      setExtraCharges(ec || "");
      setPrevPaid(
        matchedPlan ? matchedPlan.paidAmount : Math.max(0, paidTotal - draftAmount)
      );
      setNewAmount(draftAmount || "");
      setGst(initialDraft.gst || "");
      setMode(initialDraft.mode || "");
      setReferenceId(initialDraft.referenceId || "");
    } else if (matchedPlan) {
      setIsRecovery(true);
      setSelectedPlanId(matchedPlan.paymentId || "");
      setProduct(matchedPlan.product || "");
      setBillingType(
        !allowAmc ? "Installation" : matchedPlan.billingType || "Installation"
      );
      setFinalCost(matchedPlan.finalCost || 0);
      setExtraCharges(matchedPlan.extraCharges || 0);
      setPrevPaid(Number(matchedPlan.paidAmount) || 0);
      setNewAmount("");
      setGst(matchedPlan.gst || "");
      setMode(matchedPlan.mode || "");
      setReferenceId(matchedPlan.referenceId || "");
    } else {
      setIsRecovery(false);
      setSelectedPlanId("");
      setProduct(defaultProduct || productOptions?.[0]?.label || "");
      setBillingType(
        !allowAmc ? "Installation" : defaultBillingType || "Installation"
      );
      setFinalCost("");
      setExtraCharges("");
      setPrevPaid(0);
      setNewAmount("");
      setGst("");
      setMode("");
      setReferenceId("");
    }
    setErrorMsg("");
  }, [
    isOpen,
    allowAmc,
    defaultBillingType,
    defaultProduct,
    initialDraft,
    pendingPlans,
    productOptions,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRecoveryToggle = (checked) => {
    setErrorMsg("");
    if (checked) {
      setIsRecovery(true);
      const matching =
        pendingPlans.find(
          (p) =>
            p.product === product &&
            (!allowAmc || p.billingType === billingType)
        ) || pendingPlans[0];
      if (matching) {
        applyPlanToForm(matching);
      }
    } else {
      resetToNewPayment();
    }
  };

  const numFinal = Math.max(0, Number(finalCost) || 0);
  const numExtra = Math.max(0, Number(extraCharges) || 0);
  const totalAmount = numFinal + numExtra;
  const numNew = Math.max(0, Number(newAmount) || 0);
  const paidAmount = prevPaid + numNew;
  const balanceAmount = totalAmount - paidAmount;
  const remainingBeforePay = Math.max(0, totalAmount - prevPaid);
  const isLockedPlan = isRecovery && Boolean(selectedPlanId);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!String(product || "").trim()) {
      setErrorMsg("Please select a product for this payment.");
      return;
    }
    if (isRecovery && !selectedPlanId && pendingPlans.length > 0) {
      setErrorMsg("Select a pending balance plan above to recover.");
      return;
    }
    if (isRecovery && pendingPlans.length === 0) {
      setErrorMsg("No incomplete balance exists to mark as Recovery.");
      return;
    }
    if (totalAmount <= 0) {
      setErrorMsg("Total cost must be greater than 0.");
      return;
    }
    if (numNew <= 0) {
      setErrorMsg("Enter a payment amount greater than 0.");
      return;
    }
    if (paidAmount > totalAmount) {
      setErrorMsg(
        `Payment exceeds remaining balance (₹${remainingBeforePay} left).`
      );
      return;
    }
    if (!mode) {
      setErrorMsg("Please select a payment mode.");
      return;
    }

    onApply({
      product: String(product).trim(),
      billingType: !allowAmc ? "Installation" : billingType,
      isRecovery,
      paymentId: isRecovery ? selectedPlanId : "",
      finalCost: numFinal,
      extraCharges: numExtra,
      totalAmount,
      paidAmount,
      newAmount: numNew,
      balanceAmount,
      gst: String(gst || "").trim(),
      mode,
      referenceId: String(referenceId || "").trim(),
    });
    onClose();
  };

  const portalRoot =
    document.getElementById("extra-request-portal") || document.body;

  return ReactDOM.createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={styles.modal} ref={modalRef}>
        <div className={styles.header}>
          <div className={styles.titleWrap}>
            <MdPayments className={styles.titleIcon} />
            <h4>Payment Details</h4>
          </div>
          <div className={styles.headerActions}>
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
            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close"
            >
              <IoMdClose />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.body}>
            {pendingPlans.length > 0 && (
              <div className={styles.pendingBox}>
                <div className={styles.pendingHeading}>
                  Pending Installments / Balances (Click to Recover)
                </div>
                <div className={styles.pendingList}>
                  {pendingPlans.map((plan) => {
                    const isSelected =
                      isRecovery && selectedPlanId === plan.paymentId;
                    return (
                      <button
                        key={plan.paymentId || `${plan.product}-${plan.billingType}`}
                        type="button"
                        className={`${styles.pendingChip} ${
                          isSelected ? styles.pendingChipActive : ""
                        }`}
                        onClick={() => applyPlanToForm(plan)}
                      >
                        <strong>{plan.product}</strong>
                        <span>({plan.billingType})</span>
                        <span className={styles.dueAmt}>
                          ₹{plan.balanceAmount} left
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={styles.planControls}>
              <div className={styles.field}>
                <label>Product *</label>
                <select
                  className={styles.control}
                  value={product}
                  disabled={isLockedPlan}
                  onChange={(e) => {
                    setProduct(e.target.value);
                    setErrorMsg("");
                  }}
                >
                  <option value="">--Select Product--</option>
                  {productOptions.map((item) => (
                    <option key={item.label} value={item.label}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label>Payment For</label>
                <select
                  className={styles.control}
                  value={!allowAmc ? "Installation" : billingType}
                  disabled={!allowAmc || isLockedPlan}
                  onChange={(e) => {
                    setBillingType(e.target.value);
                    setErrorMsg("");
                  }}
                >
                  <option value="Installation">Installation / Hosting / Sell</option>
                  {allowAmc && <option value="AMC">AMC</option>}
                </select>
              </div>

              <label className={styles.recoveryCheckLabel}>
                <input
                  type="checkbox"
                  checked={isRecovery}
                  onChange={(e) => handleRecoveryToggle(e.target.checked)}
                />
                <span>
                  <strong>Recovery Installment</strong>
                  <small>Counts Recovery only (never Installation/AMC)</small>
                </span>
              </label>
            </div>

            <div className={styles.amountGrid}>
              <div className={styles.field}>
                <label>Final Cost *</label>
                <input
                  type="number"
                  min={0}
                  className={`${styles.control} ${
                    isLockedPlan ? styles.readOnly : ""
                  }`}
                  disabled={isLockedPlan}
                  readOnly={isLockedPlan}
                  value={finalCost}
                  onChange={(e) => {
                    setFinalCost(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder="0"
                />
              </div>

              <div className={styles.field}>
                <label>Extra Charges</label>
                <input
                  type="number"
                  min={0}
                  className={`${styles.control} ${
                    isLockedPlan ? styles.readOnly : ""
                  }`}
                  disabled={isLockedPlan}
                  readOnly={isLockedPlan}
                  value={extraCharges}
                  onChange={(e) => {
                    setExtraCharges(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder="0"
                />
              </div>

              <div className={styles.field}>
                <label>Total Amount</label>
                <input
                  type="number"
                  className={`${styles.control} ${styles.readOnly}`}
                  readOnly
                  value={totalAmount}
                />
              </div>

              <div className={styles.field}>
                <label>Already Paid</label>
                <input
                  type="number"
                  className={`${styles.control} ${styles.readOnly}`}
                  readOnly
                  value={prevPaid}
                />
              </div>

              <div className={styles.field}>
                <label>
                  Pay Now *{" "}
                  {remainingBeforePay > 0 && (
                    <button
                      type="button"
                      className={styles.fillBalanceLink}
                      onClick={() => {
                        setNewAmount(remainingBeforePay);
                        setErrorMsg("");
                      }}
                    >
                      (Full: ₹{remainingBeforePay})
                    </button>
                  )}
                </label>
                <input
                  type="number"
                  min={0}
                  className={styles.control}
                  value={newAmount}
                  onChange={(e) => {
                    setNewAmount(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder="Enter amount paying now"
                />
              </div>

              <div className={styles.field}>
                <label>Balance Left</label>
                <input
                  type="number"
                  className={`${styles.control} ${styles.readOnly}`}
                  readOnly
                  value={Math.max(0, balanceAmount)}
                />
              </div>

              <div className={styles.field}>
                <label>GST %</label>
                <input
                  type="text"
                  className={styles.control}
                  value={gst}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "" || (/^\d*\.?\d*$/.test(val) && Number(val) <= 99)) {
                      setGst(val);
                    }
                  }}
                  placeholder="e.g. 18"
                />
              </div>

              <div className={styles.field}>
                <label>Mode *</label>
                <select
                  className={styles.control}
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value);
                    setErrorMsg("");
                  }}
                >
                  <option value="">--Select Mode--</option>
                  {onlinePaymentMode.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label>Reference Id</label>
                <input
                  type="text"
                  className={styles.control}
                  value={referenceId}
                  onChange={(e) => setReferenceId(e.target.value)}
                  placeholder="Transaction / UPI ref"
                />
              </div>
            </div>

            {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}
          </div>

          <div className={styles.footer}>
            <button
              type="button"
              className={styles.newPaymentBtn}
              onClick={() => {
                onClear?.();
                resetToNewPayment();
              }}
            >
              + New Payment
            </button>
            <button type="submit" className={styles.applyBtn}>
              Apply to Visit
            </button>
          </div>
        </form>
      </div>
    </div>,
    portalRoot
  );
};

export default PaymentModal;

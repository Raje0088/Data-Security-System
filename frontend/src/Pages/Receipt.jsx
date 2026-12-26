import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import axios from "axios";
import { FaArrowLeft, FaDownload, FaPrint } from "react-icons/fa6";
import { IoReceipt } from "react-icons/io5";
import { base_url } from "../config/config";
import Pagination from "../UI/Pagination";
import styles from "./Receipt.module.css";

function formatINR(value) {
  return `₹${(Number(value) || 0).toLocaleString("en-IN")}`;
}

function formatDateTime(isoValue) {
  if (!isoValue) return { date: "NA", time: "" };
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return { date: "NA", time: "" };
  return {
    date: parsed.toISOString().split("T")[0],
    time: parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  };
}

const FILTER_OPTIONS = ["All", "Installation", "AMC", "Recovery"];

const Receipt = () => {
  const receiptRef = useRef(null);
  const navigate = useNavigate();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();

  const clientId = state?.clientId || searchParams.get("clientId") || "";
  const returnTo = state?.returnTo || "";

  const [transactions, setTransactions] = useState(
    Array.isArray(state?.paymentData) ? state.paymentData : []
  );
  const [pendingPlans, setPendingPlans] = useState([]);
  const [loading, setLoading] = useState(!Array.isArray(state?.paymentData));
  const [downloading, setDownloading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (!clientId) {
      setLoading(false);
      return;
    }

    const fetchReceiptData = async () => {
      try {
        const [receiptRes, pendingRes] = await Promise.all([
          axios.get(`${base_url}/payment/receipt/${clientId}`),
          axios.get(`${base_url}/payment/pending/${clientId}`),
        ]);
        setTransactions(receiptRes.data?.result || []);
        setPendingPlans(pendingRes.data?.plans || []);
      } catch (err) {
        console.log("Error loading payment receipt:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchReceiptData();
  }, [clientId]);

  const filteredTransactions = useMemo(() => {
    if (activeFilter === "All") return transactions;
    if (activeFilter === "Recovery") {
      return transactions.filter(
        (t) => Boolean(t.isRecovery) || t.stage_db === "Recovery"
      );
    }
    if (activeFilter === "AMC") {
      return transactions.filter(
        (t) => t.billingType === "AMC" || t.stage_db === "Amc"
      );
    }
    return transactions.filter(
      (t) =>
        t.billingType === "Installation" ||
        t.stage_db === "Installation/Hosting/Sell"
    );
  }, [transactions, activeFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, pageSize]);

  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

  const totalCollected = useMemo(
    () =>
      filteredTransactions.reduce(
        (sum, t) => sum + (Number(t.newAmount_db) || 0),
        0
      ),
    [filteredTransactions]
  );

  const totalPendingBalance = useMemo(
    () =>
      pendingPlans.reduce(
        (sum, plan) => sum + (Number(plan.balanceAmount) || 0),
        0
      ),
    [pendingPlans]
  );

  const latestTxn = filteredTransactions[0];
  const headerClientName =
    state?.clientName || transactions[0]?.client_name_db || "";
  const headerBusinessName =
    state?.businessName || transactions[0]?.optical_name1_db || "";

  const handlePrint = useReactToPrint({
    contentRef: receiptRef,
    documentTitle: `Receipt-${clientId || "Client"}`,
  });

  const handleBack = () => {
    if (returnTo && clientId) {
      navigate(returnTo, {
        state: {
          id: clientId,
          from: "receipt",
        },
      });
    } else {
      navigate(-1);
    }
  };

  const handleDownloadPdf = async () => {
    if (!clientId || downloading) return;
    setDownloading(true);
    try {
      const response = await axios.get(
        `${base_url}/payment/receipt/${encodeURIComponent(clientId)}/download`,
        {
          params:
            activeFilter !== "All" ? { billingType: activeFilter } : undefined,
          responseType: "blob",
        }
      );
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `receipt-${clientId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.log("Failed to download PDF receipt:", err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Top Action & Navigation Bar */}
        <header className={styles.topBar}>
          <div className={styles.leftGroup}>
            <button
              type="button"
              className={styles.backBtn}
              onClick={handleBack}
            >
              <FaArrowLeft />
              <span>Back</span>
            </button>
            <div className={styles.titleBlock}>
              <div className={styles.titleRow}>
                <IoReceipt className={styles.titleIcon} />
                <h1>{state?.label || "Payment Transactions"}</h1>
                {clientId && (
                  <span className={styles.clientIdPill}>{clientId}</span>
                )}
              </div>
              {(headerClientName || headerBusinessName) && (
                <p className={styles.subTitle}>
                  {[headerClientName, headerBusinessName]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              )}
            </div>
          </div>

          <div className={styles.actionGroup}>
            <button
              type="button"
              className={styles.downloadBtn}
              onClick={handleDownloadPdf}
              disabled={!clientId || downloading}
            >
              <FaDownload />
              <span>{downloading ? "Downloading..." : "Download PDF"}</span>
            </button>
            <button
              type="button"
              className={styles.printBtn}
              onClick={handlePrint}
              disabled={filteredTransactions.length === 0}
            >
              <FaPrint />
              <span>Print</span>
            </button>
          </div>
        </header>

        {/* Printable Statement Container */}
        <div className={styles.printableCard} ref={receiptRef}>
          {/* KPI Summary Strip */}
          <div className={styles.summaryGrid}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Transactions</span>
              <strong className={styles.summaryValue}>
                {filteredTransactions.length}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Total Paid</span>
              <strong className={`${styles.summaryValue} ${styles.textSuccess}`}>
                {formatINR(totalCollected)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Pending Balance</span>
              <strong
                className={`${styles.summaryValue} ${
                  totalPendingBalance > 0 ? styles.textDanger : styles.textSuccess
                }`}
              >
                {formatINR(totalPendingBalance)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Latest Transaction</span>
              <strong className={styles.summaryValue}>
                {latestTxn
                  ? `${formatINR(latestTxn.newAmount_db)} (${
                      formatDateTime(latestTxn.createdAt).date
                    })`
                  : "NA"}
              </strong>
            </div>
          </div>

          {/* Pending Dues Breakdown */}
          {pendingPlans.length > 0 && (
            <div className={styles.pendingStrip}>
              <span className={styles.pendingLabel}>Pending Plans:</span>
              <div className={styles.pendingPills}>
                {pendingPlans.map((plan) => (
                  <span
                    key={plan.paymentId || `${plan.product}-${plan.billingType}`}
                    className={styles.pendingPill}
                  >
                    {plan.product} ({plan.billingType}) —{" "}
                    {formatINR(plan.balanceAmount)} left
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Filter Strip (hidden when printing) */}
          <div className={`${styles.toolbar} ${styles.noPrint}`}>
            <div className={styles.filterGroup}>
              {FILTER_OPTIONS.map((filterKey) => (
                <button
                  key={filterKey}
                  type="button"
                  className={`${styles.filterPill} ${
                    activeFilter === filterKey ? styles.filterPillActive : ""
                  }`}
                  onClick={() => setActiveFilter(filterKey)}
                >
                  {filterKey}
                </button>
              ))}
            </div>
            <span className={styles.countMeta}>
              Showing {filteredTransactions.length} record
              {filteredTransactions.length === 1 ? "" : "s"}
            </span>
          </div>

          {/* Transactions Table */}
          <div className={styles.tableWrapper}>
            {loading ? (
              <div className={styles.emptyState}>Loading transactions...</div>
            ) : paginatedTransactions.length === 0 ? (
              <div className={styles.emptyState}>
                No payment transactions found for this filter.
              </div>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Sr No</th>
                    <th>Date &amp; Time</th>
                    <th>Product</th>
                    <th>Type</th>
                    <th className={styles.numCol}>Final Cost</th>
                    <th className={styles.numCol}>Extra</th>
                    <th className={styles.numCol}>Total</th>
                    <th className={styles.numCol}>Paid Now</th>
                    <th className={styles.numCol}>Total Paid</th>
                    <th className={styles.numCol}>Balance</th>
                    <th>Status</th>
                    <th>GST %</th>
                    <th>Mode</th>
                    <th>Reference Id</th>
                    <th>By</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTransactions.map((item, idx) => {
                    const rowNo = (currentPage - 1) * pageSize + idx + 1;
                    const { date, time } = formatDateTime(
                      item.createdAt || item.updatedAt
                    );
                    const isCompleted = Number(item.balanceAmount_db) === 0;
                    const billingType =
                      item.billingType ||
                      (item.stage_db === "Amc" ? "AMC" : "Installation");

                    return (
                      <tr key={item._id || rowNo}>
                        <td>{rowNo}</td>
                        <td>
                          <div className={styles.dateCell}>
                            <span>{date}</span>
                            {time && <small>{time}</small>}
                          </div>
                        </td>
                        <td className={styles.boldCell}>
                          {item.product_db || "NA"}
                        </td>
                        <td>
                          <div className={styles.typeCell}>
                            <span className={styles.typeBadge}>
                              {billingType}
                            </span>
                            {(item.isRecovery || item.stage_db === "Recovery") && (
                              <span className={styles.recoveryBadge}>
                                Recovery
                              </span>
                            )}
                          </div>
                        </td>
                        <td className={styles.numCol}>
                          {formatINR(item.finalCost_db)}
                        </td>
                        <td className={styles.numCol}>
                          {formatINR(item.extraCharges_db)}
                        </td>
                        <td className={styles.numCol}>
                          {formatINR(item.totalAmount_db)}
                        </td>
                        <td className={`${styles.numCol} ${styles.paidNowCell}`}>
                          +{formatINR(item.newAmount_db)}
                        </td>
                        <td className={styles.numCol}>
                          {formatINR(item.paidAmount_db)}
                        </td>
                        <td
                          className={`${styles.numCol} ${
                            isCompleted ? styles.textSuccess : styles.textDanger
                          }`}
                        >
                          {formatINR(item.balanceAmount_db)}
                        </td>
                        <td>
                          <span
                            className={
                              isCompleted
                                ? styles.statusDone
                                : styles.statusPartial
                            }
                          >
                            {isCompleted ? "Completed" : "Partial"}
                          </span>
                        </td>
                        <td>{item.gst_db || "NA"}</td>
                        <td>{item.mode_db || "NA"}</td>
                        <td>{item.referenceId_db || "NA"}</td>
                        <td>{item.userId_db || "NA"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {filteredTransactions.length > 0 && (
            <div className={styles.noPrint}>
              <Pagination
                currentPage={currentPage}
                totalItems={filteredTransactions.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
                pageSizeOptions={[10, 25, 50]}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Receipt;

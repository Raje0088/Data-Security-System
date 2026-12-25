import axios from "axios";
import React, { useEffect, useState } from "react";
import { FaChevronDown, FaChevronUp, FaCircleCheck } from "react-icons/fa6";
import styles from "./History.module.css";
import { base_url } from "../../config/config";

const CALL_RESPONSE_LABELS = {
  shopClose: "Shop Close",
  invalidNumber: "Invalid Number",
  callCut: "Call Cut",
  callBusy: "Call Busy",
  softwareAlreadyUsing: "Already Using",
  notRequire: "Not Require",
  callLater: "Call Later/Busy",
  seniorWillCall: "Senior Will Call",
};

function formatCallResponses(additional = {}) {
  if (!additional || typeof additional !== "object") return [];
  return Object.entries(additional)
    .filter(([, checked]) => Boolean(checked))
    .map(([key]) => CALL_RESPONSE_LABELS[key] || key);
}

function orNA(value) {
  if (value === undefined || value === null) return "NA";
  const str = String(value).trim();
  return str !== "" ? str : "NA";
}

function formatTime(dateInput) {
  if (!dateInput) return "";
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const History = (props) => {
  const [mapClientAllHistory, setMapClientAllHistory] = useState([]);
  const [expandedRows, setExpandedRows] = useState({});

  useEffect(() => {
    setExpandedRows({});
    if (!props.onCurrentClientId) {
      setMapClientAllHistory([]);
      return;
    }

    const fetchClientHistory = async () => {
      try {
        const result = await axios.get(
          `${base_url}/history/get-client-history/${props.onCurrentClientId}`
        );

        const sortData = [...(result.data?.result || [])];
        if (props.sorts === "asc") {
          sortData.sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
          );
        } else if (props.sorts === "des") {
          sortData.sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          );
        }
        setMapClientAllHistory(sortData);
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetchClientHistory();
  }, [props.onCurrentClientId, props.onRefresh, props.sorts]);

  const toggleRowExpand = (rowKey) => {
    setExpandedRows((prev) => ({
      ...prev,
      [rowKey]: !prev[rowKey],
    }));
  };

  return (
    <div className={styles.tablecontent}>
      {mapClientAllHistory.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Visited</th>
              <th>Date &amp; Time</th>
              <th>Next Follow-up Date</th>
              <th>Next Follow-up Time</th>
              <th>Call Type</th>
              <th>Product</th>
              <th>Stage</th>
              <th>Label</th>
              <th>Call Response</th>
              <th>Action</th>
              <th>Quotation</th>
              <th>Remark</th>
              <th>Assign By</th>
              <th>Assign To</th>
              <th>Verified By</th>
            </tr>
          </thead>
          <tbody>
            {mapClientAllHistory.map((history, idx) => {
              const rowKey = history._id || idx;
              const callTime = formatTime(history.updatedAt || history.createdAt);
              const dateTimeText = orNA(
                [history.date_db, callTime].filter(Boolean).join(" ")
              );

              const nextFollowUpDate = orNA(
                history.expectedDate_db ||
                  history.completion_db?.newExpectedDate ||
                  history.followup_db
              );
              const rawNextTime =
                history.completion_db?.newTime &&
                history.completion_db.newTime !== "NA"
                  ? history.completion_db.newTime
                  : history.time_db && history.time_db !== "NA"
                  ? history.time_db
                  : "";
              const nextFollowUpTime = orNA(rawNextTime);

              const callResponses = formatCallResponses(history.additional_db);
              const isExpanded = Boolean(expandedRows[rowKey]);
              const visibleResponses = isExpanded
                ? callResponses
                : callResponses.slice(0, 1);

              const hasPaymentOnVisit = Boolean(
                Number(history.amountDetails_db?.newAmount) > 0 ||
                  history.paymentRef ||
                  history.amountDetails_db?.paymentId
              );

              const actionItems = [];
              if (hasPaymentOnVisit) {
                actionItems.push({
                  key: "payment",
                  label: "Payment",
                  icon: <FaCircleCheck className={styles.paymentTick} />,
                  className: styles.paymentTag,
                });
              }

              return (
                <tr key={rowKey}>
                  <td>{orNA(history.client_visiting_id)}</td>
                  <td>{dateTimeText}</td>
                  <td>{nextFollowUpDate}</td>
                  <td>{nextFollowUpTime}</td>
                  <td>{orNA(history.callType_db)}</td>
                  <td>
                    {orNA(
                      history.product_db?.map((prod) => prod.label).join(", ")
                    )}
                  </td>
                  <td>
                    {orNA(
                      history.stage_db?.map((stage) => stage.label).join(", ")
                    )}
                  </td>
                  <td>{orNA(history.label_db)}</td>
                  <td>
                    {callResponses.length > 0 ? (
                      <div
                        className={`${styles.responseCell} ${
                          isExpanded ? styles.responseCellExpanded : ""
                        }`}
                      >
                        <div className={styles.responseTags}>
                          {visibleResponses.map((tag) => (
                            <span key={tag} className={styles.checkboxTag}>
                              {tag}
                            </span>
                          ))}
                        </div>
                        {callResponses.length > 1 && (
                          <button
                            type="button"
                            className={styles.chevronBtn}
                            onClick={() => toggleRowExpand(rowKey)}
                            title={
                              isExpanded
                                ? "Collapse call responses"
                                : `Show all ${callResponses.length} call responses`
                            }
                            aria-expanded={isExpanded}
                          >
                            {!isExpanded && (
                              <span>+{callResponses.length - 1}</span>
                            )}
                            {isExpanded ? <FaChevronUp /> : <FaChevronDown />}
                          </button>
                        )}
                      </div>
                    ) : (
                      "NA"
                    )}
                  </td>
                  <td>
                    {actionItems.length > 0 ? (
                      <div className={styles.actionStack}>
                        {actionItems.map((item) => (
                          <span key={item.key} className={item.className}>
                            {item.icon}
                            <span>{item.label}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      "NA"
                    )}
                  </td>
                  <td>{orNA(history.quotationShare_db)}</td>
                  <td>{orNA(history.remarks_db)}</td>
                  <td>{orNA(history.assignBy)}</td>
                  <td>{orNA(history.assignTo)}</td>
                  <td>{orNA(history.verifiedBy_db)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default History;

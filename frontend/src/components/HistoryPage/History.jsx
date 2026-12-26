import axios from "axios";
import React, { useEffect, useMemo, useState } from "react";
import {
  FaArrowDown,
  FaArrowUp,
  FaBan,
  FaChevronDown,
  FaChevronUp,
  FaCircleCheck,
  FaMagnifyingGlass,
  FaShieldHalved,
  FaSort,
  FaSortDown,
  FaSortUp,
  FaTriangleExclamation,
  FaXmark,
} from "react-icons/fa6";
import styles from "./History.module.css";
import { base_url } from "../../config/config";
import Pagination from "../../UI/Pagination";

const DEFAULT_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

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

const HISTORY_COLUMNS = [
  { key: "visited", label: "Visited", sortable: true, sortType: "number" },
  { key: "dateTime", label: "Date & Time", sortable: true, sortType: "number" },
  {
    key: "nextFollowUpDate",
    label: "Next Follow-up Date",
    sortable: true,
    sortType: "number",
  },
  {
    key: "nextFollowUpTime",
    label: "Next Follow-up Time",
    sortable: true,
    sortType: "string",
  },
  { key: "callType", label: "Call Type", sortable: true, sortType: "string" },
  { key: "product", label: "Product", sortable: true, sortType: "string" },
  { key: "stage", label: "Stage", sortable: true, sortType: "string" },
  { key: "label", label: "Label", sortable: true, sortType: "string" },
  {
    key: "callResponse",
    label: "Call Response",
    sortable: true,
    sortType: "string",
  },
  { key: "action", label: "Action", sortable: true, sortType: "string" },
  { key: "quotation", label: "Quotation", sortable: true, sortType: "string" },
  { key: "remark", label: "Remark", sortable: true, sortType: "string" },
  { key: "assignBy", label: "Assign By", sortable: true, sortType: "string" },
  { key: "assignTo", label: "Assign To", sortable: true, sortType: "string" },
];

const SORT_DROPDOWN_OPTIONS = HISTORY_COLUMNS.map(({ key, label }) => ({
  key,
  label,
}));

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

function parseSortableTimestamp(value) {
  if (!value || value === "NA") return 0;
  const raw = String(value).trim();
  // Support DD/MM/YYYY and DD-MM-YYYY formats alongside ISO dates
  const dmyMatch = raw.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return new Date(`${yyyy}-${mm}-${dd}`).getTime() || 0;
  }
  const timestamp = new Date(raw).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function buildActionBadges(history, verifiedBadgeUser) {
  const actions = [];

  const hasPaymentOnVisit = Boolean(
    Number(history.amountDetails_db?.newAmount) > 0 ||
    history.paymentRef ||
    history.amountDetails_db?.paymentId
  );
  if (hasPaymentOnVisit) {
    actions.push({
      key: "payment",
      label: "Payment",
      kind: "payment",
    });
  }

  if (verifiedBadgeUser) {
    actions.push({
      key: `verify-${verifiedBadgeUser}`,
      label: `Verified by ${verifiedBadgeUser}`,
      kind: "verify",
    });
  }

  if (history.action_db === "Deactivate") {
    const actor = String(history.userId_db || "").trim();
    const label =
      actor && actor !== "NA" ? `Deactivated by ${actor}` : "Deactivated";
    actions.push({
      key: "deactivate",
      label,
      kind: "deactivate",
    });
  }

  if (history.completion_db?.status === "Defaulter") {
    actions.push({
      key: "defaulter",
      label: "Defaulter",
      kind: "defaulter",
    });
  }

  return actions;
}

function normalizeHistoryRows(rawList = []) {
  const chronological = [...rawList].sort((a, b) => {
    const visitDiff =
      (Number(a.client_visiting_id) || 0) - (Number(b.client_visiting_id) || 0);
    if (visitDiff !== 0) return visitDiff;
    return (
      parseSortableTimestamp(a.createdAt) - parseSortableTimestamp(b.createdAt)
    );
  });

  // Track last verifier chronologically so legacy records do not repeat the same "Verified by" across rows
  let lastSeenVerifier = "";

  return chronological.map((history, idx) => {
    const rowKey = history._id || idx;
    const callTime = formatTime(history.updatedAt || history.createdAt);
    const dateTimeDisplay = orNA(
      [history.date_db, callTime].filter(Boolean).join(" ")
    );

    const rawNextDate =
      history.expectedDate_db ||
      history.completion_db?.newExpectedDate ||
      history.followup_db;
    const nextFollowUpDateDisplay = orNA(rawNextDate);

    const rawNextTime =
      history.completion_db?.newTime && history.completion_db.newTime !== "NA"
        ? history.completion_db.newTime
        : history.time_db && history.time_db !== "NA"
          ? history.time_db
          : "";
    const nextFollowUpTimeDisplay = orNA(rawNextTime);

    const productJoined = history.product_db
      ?.map((prod) => prod.label)
      .join(", ");
    const stageJoined = history.stage_db?.map((stage) => stage.label).join(", ");
    const callResponses = formatCallResponses(history.additional_db);

    const rowVerifier = String(history.verifiedBy_db || "").trim();
    let verifiedBadgeUser = "";
    if (history.action_db === "Verify" && rowVerifier) {
      verifiedBadgeUser = rowVerifier;
      lastSeenVerifier = rowVerifier;
    } else if (rowVerifier) {
      if (rowVerifier !== lastSeenVerifier) {
        verifiedBadgeUser = rowVerifier;
        lastSeenVerifier = rowVerifier;
      }
    } else {
      lastSeenVerifier = "";
    }

    const actionBadges = buildActionBadges(history, verifiedBadgeUser);
    const actionText = actionBadges.map((item) => item.label).join(", ");

    const visitedDisplay = orNA(history.client_visiting_id);
    const callTypeDisplay = orNA(history.callType_db);
    const productDisplay = orNA(productJoined);
    const stageDisplay = orNA(stageJoined);
    const labelDisplay = orNA(history.label_db);
    const quotationDisplay = orNA(history.quotationShare_db);
    const remarkDisplay = orNA(history.remarks_db);
    const assignByDisplay = orNA(history.assignBy);
    const assignToDisplay = orNA(history.assignTo);
    const responseText = callResponses.join(", ");

    const searchableParts = [
      history.client_visiting_id,
      history.date_db,
      callTime,
      rawNextDate,
      rawNextTime,
      history.callType_db,
      productJoined,
      stageJoined,
      history.label_db,
      responseText,
      actionText,
      history.quotationShare_db,
      history.remarks_db,
      history.assignBy,
      history.assignTo,
    ];

    const sortValues = {
      visited: Number(history.client_visiting_id) || 0,
      dateTime:
        parseSortableTimestamp(history.createdAt || history.updatedAt) ||
        parseSortableTimestamp(history.date_db),
      nextFollowUpDate: parseSortableTimestamp(rawNextDate),
      nextFollowUpTime: rawNextTime || "",
      callType: history.callType_db || "",
      product: productJoined || "",
      stage: stageJoined || "",
      label: history.label_db || "",
      callResponse: responseText,
      action: actionText,
      quotation: history.quotationShare_db || "",
      remark: history.remarks_db || "",
      assignBy: history.assignBy || "",
      assignTo: history.assignTo || "",
    };

    return {
      rowKey,
      visitedDisplay,
      dateTimeDisplay,
      nextFollowUpDateDisplay,
      nextFollowUpTimeDisplay,
      callTypeDisplay,
      productDisplay,
      stageDisplay,
      labelDisplay,
      callResponses,
      actionBadges,
      quotationDisplay,
      remarkDisplay,
      assignByDisplay,
      assignToDisplay,
      sortValues,
      searchText: searchableParts
        .filter(
          (part) =>
            part !== undefined && part !== null && String(part).trim() !== ""
        )
        .join(" ")
        .toLowerCase(),
    };
  });
}

function renderSortIcon(columnKey, sortConfig) {
  if (sortConfig.key !== columnKey) {
    return <FaSort className={styles.sortIconMuted} />;
  }
  return sortConfig.direction === "asc" ? (
    <FaSortUp className={styles.sortIconActive} />
  ) : (
    <FaSortDown className={styles.sortIconActive} />
  );
}

function renderActionIcon(kind) {
  if (kind === "payment") {
    return <FaCircleCheck className={styles.paymentTick} />;
  }
  if (kind === "verify") {
    return <FaShieldHalved className={styles.verifyShieldIcon} />;
  }
  if (kind === "deactivate") {
    return <FaBan className={styles.deactivateBanIcon} />;
  }
  if (kind === "defaulter") {
    return <FaTriangleExclamation className={styles.defaulterWarnIcon} />;
  }
  return null;
}

function getActionBadgeClass(kind) {
  if (kind === "verify") return styles.verifyTag;
  if (kind === "deactivate") return styles.deactivateTag;
  if (kind === "defaulter") return styles.defaulterTag;
  return styles.paymentTag;
}

const History = ({ onCurrentClientId, onRefresh, sorts }) => {
  const [mapClientAllHistory, setMapClientAllHistory] = useState([]);
  const [expandedRows, setExpandedRows] = useState({});
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortConfig, setSortConfig] = useState({
    key: "dateTime",
    direction: sorts === "asc" ? "asc" : "desc",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setSortConfig((prev) => ({
      ...prev,
      direction: sorts === "asc" ? "asc" : "desc",
    }));
  }, [sorts]);

  useEffect(() => {
    setExpandedRows({});
    setSearchInput("");
    setDebouncedSearch("");
    setCurrentPage(1);

    if (!onCurrentClientId) {
      setMapClientAllHistory([]);
      return;
    }

    let isMounted = true;
    const fetchClientHistory = async () => {
      try {
        const result = await axios.get(
          `${base_url}/history/get-client-history/${onCurrentClientId}`
        );
        if (isMounted) {
          setMapClientAllHistory(result.data?.result || []);
        }
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetchClientHistory();

    return () => {
      isMounted = false;
    };
  }, [onCurrentClientId, onRefresh]);

  const normalizedRows = useMemo(
    () => normalizeHistoryRows(mapClientAllHistory),
    [mapClientAllHistory]
  );

  const filteredRows = useMemo(() => {
    if (!debouncedSearch) return normalizedRows;
    return normalizedRows.filter((row) =>
      row.searchText.includes(debouncedSearch)
    );
  }, [normalizedRows, debouncedSearch]);

  const sortedRows = useMemo(() => {
    const columnMeta = HISTORY_COLUMNS.find((col) => col.key === sortConfig.key);
    const sortType = columnMeta?.sortType || "string";
    const factor = sortConfig.direction === "asc" ? 1 : -1;

    return [...filteredRows].sort((a, b) => {
      const valA = a.sortValues[sortConfig.key];
      const valB = b.sortValues[sortConfig.key];

      if (sortType === "number") {
        const diff = (Number(valA) || 0) - (Number(valB) || 0);
        if (diff !== 0) return diff * factor;
        return (a.sortValues.visited - b.sortValues.visited) * factor;
      }

      const strA = String(valA || "").trim();
      const strB = String(valB || "").trim();
      if (!strA && !strB) return 0;
      if (!strA) return 1;
      if (!strB) return -1;
      const cmp = strA.localeCompare(strB, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      if (cmp !== 0) return cmp * factor;
      return (a.sortValues.dateTime - b.sortValues.dateTime) * factor;
    });
  }, [filteredRows, sortConfig]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, sortConfig.key, sortConfig.direction, pageSize]);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [sortedRows.length, pageSize, currentPage]);

  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return sortedRows.slice(startIdx, startIdx + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const toggleRowExpand = (rowKey) => {
    setExpandedRows((prev) => ({
      ...prev,
      [rowKey]: !prev[rowKey],
    }));
  };

  const handleSortColumn = (columnKey) => {
    setSortConfig((prev) => {
      if (prev.key === columnKey) {
        return {
          key: columnKey,
          direction: prev.direction === "asc" ? "desc" : "asc",
        };
      }
      return {
        key: columnKey,
        direction:
          columnKey === "dateTime" || columnKey === "visited" ? "desc" : "asc",
      };
    });
  };

  if (mapClientAllHistory.length === 0) {
    return <div className={styles.tablecontent} />;
  }

  return (
    <div className={styles.historyContainer}>
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <FaMagnifyingGlass className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search any field (date, product, stage, remark, verified, deactivated...)"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Filter history records"
          />
          {searchInput && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => setSearchInput("")}
              title="Clear search"
              aria-label="Clear search"
            >
              <FaXmark />
            </button>
          )}
        </div>

        <div className={styles.toolbarControls}>
          <div className={styles.sortControl}>
            <label htmlFor="historySortField" className={styles.sortLabel}>
              Sort by
            </label>
            <select
              id="historySortField"
              className={styles.sortSelect}
              value={sortConfig.key}
              onChange={(e) =>
                setSortConfig((prev) => ({ ...prev, key: e.target.value }))
              }
            >
              {SORT_DROPDOWN_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={styles.sortDirBtn}
              onClick={() =>
                setSortConfig((prev) => ({
                  ...prev,
                  direction: prev.direction === "asc" ? "desc" : "asc",
                }))
              }
              title={
                sortConfig.direction === "asc"
                  ? "Ascending order — click for descending"
                  : "Descending order — click for ascending"
              }
            >
              {sortConfig.direction === "asc" ? <FaArrowUp /> : <FaArrowDown />}
              <span>{sortConfig.direction === "asc" ? "Asc" : "Desc"}</span>
            </button>
          </div>

          <span className={styles.countBadge}>
            {sortedRows.length} / {normalizedRows.length}
          </span>
        </div>
      </div>

      {sortedRows.length === 0 ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>
            No matching history records found for &ldquo;{searchInput.trim()}
            &rdquo;.
          </p>
          <button
            type="button"
            className={styles.resetFilterBtn}
            onClick={() => setSearchInput("")}
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <>
          <div className={styles.tablecontent}>
            <table>
              <thead>
                <tr>
                  {HISTORY_COLUMNS.map((col) => (
                    <th key={col.key}>
                      <button
                        type="button"
                        className={styles.sortHeaderBtn}
                        onClick={() => handleSortColumn(col.key)}
                        title={`Sort by ${col.label}`}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key, sortConfig)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((row) => {
                  const isExpanded = Boolean(expandedRows[row.rowKey]);
                  const visibleResponses = isExpanded
                    ? row.callResponses
                    : row.callResponses.slice(0, 1);

                  return (
                    <tr key={row.rowKey}>
                      <td>{row.visitedDisplay}</td>
                      <td>{row.dateTimeDisplay}</td>
                      <td>{row.nextFollowUpDateDisplay}</td>
                      <td>{row.nextFollowUpTimeDisplay}</td>
                      <td>{row.callTypeDisplay}</td>
                      <td>{row.productDisplay}</td>
                      <td>{row.stageDisplay}</td>
                      <td>{row.labelDisplay}</td>
                      <td>
                        {row.callResponses.length > 0 ? (
                          <div
                            className={`${styles.responseCell} ${isExpanded ? styles.responseCellExpanded : ""
                              }`}
                          >
                            <div className={styles.responseTags}>
                              {visibleResponses.map((tag) => (
                                <span key={tag} className={styles.checkboxTag}>
                                  {tag}
                                </span>
                              ))}
                            </div>
                            {row.callResponses.length > 1 && (
                              <button
                                type="button"
                                className={styles.chevronBtn}
                                onClick={() => toggleRowExpand(row.rowKey)}
                                title={
                                  isExpanded
                                    ? "Collapse call responses"
                                    : `Show all ${row.callResponses.length} call responses`
                                }
                                aria-expanded={isExpanded}
                              >
                                {!isExpanded && (
                                  <span>+{row.callResponses.length - 1}</span>
                                )}
                                {isExpanded ? (
                                  <FaChevronUp />
                                ) : (
                                  <FaChevronDown />
                                )}
                              </button>
                            )}
                          </div>
                        ) : (
                          "NA"
                        )}
                      </td>
                      <td>
                        {row.actionBadges.length > 0 ? (
                          <div className={styles.actionStack}>
                            {row.actionBadges.map((item) => (
                              <span
                                key={item.key}
                                className={getActionBadgeClass(item.kind)}
                              >
                                {renderActionIcon(item.kind)}
                                <span>{item.label}</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          "NA"
                        )}
                      </td>
                      <td>{row.quotationDisplay}</td>
                      <td>{row.remarkDisplay}</td>
                      <td>{row.assignByDisplay}</td>
                      <td>{row.assignToDisplay}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalItems={sortedRows.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setCurrentPage(1);
            }}
            pageSizeOptions={[10, 25, 50]}
          />
        </>
      )}
    </div>
  );
};

export default History;

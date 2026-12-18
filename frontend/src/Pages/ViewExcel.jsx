import React, { useState, useEffect, useMemo } from "react";
import styles from "./ViewExcel.module.css";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  IoPersonOutline,
  IoCalendarOutline,
  IoSearchOutline,
  IoCloseOutline,
  IoChevronDown,
} from "react-icons/io5";
import { base_url } from "../config/config";

const INITIAL_FILTERS = {
  userId: "",
  fromDate: "",
  toDate: "",
  search: "",
};

const formatDateForFilter = (dateStr) => {
  const [yyyy, mm, dd] = dateStr.split("-");
  return `${dd}/${mm}/${yyyy}`;
};

const ViewExcel = () => {
  const navigate = useNavigate();
  const [selectedFields, setSelectedFields] = useState(INITIAL_FILTERS);
  const [allExcelData, setAllExcelData] = useState([]);

  useEffect(() => {
    const fetchExcelData = async () => {
      try {
        const result = await axios.get(
          `${base_url}/view-excel/get-viewexcel-user`
        );
        setAllExcelData(result.data.result || []);
      } catch (err) {
        console.log("internal error", err);
      }
    };

    fetchExcelData();
  }, []);

  const executiveIds = useMemo(
    () => [...new Set(allExcelData.map((item) => item.userId_db).filter(Boolean))],
    [allExcelData]
  );

  const filteredData = useMemo(() => {
    let data = allExcelData;

    if (selectedFields.userId) {
      data = data.filter((item) => item.userId_db === selectedFields.userId);
    }
    if (selectedFields.fromDate) {
      const fromDate = formatDateForFilter(selectedFields.fromDate);
      data = data.filter((item) => item.date_db >= fromDate);
    }
    if (selectedFields.toDate) {
      const toDate = formatDateForFilter(selectedFields.toDate);
      data = data.filter((item) => item.date_db <= toDate);
    }
    if (selectedFields.search.trim()) {
      const query = selectedFields.search.trim().toLowerCase();
      data = data.filter(
        (item) =>
          item.excel_title_db?.toLowerCase().includes(query) ||
          item.dumpBy_db?.toLowerCase().includes(query) ||
          item.assignTo_db?.toLowerCase().includes(query)
      );
    }

    return data;
  }, [
    allExcelData,
    selectedFields.userId,
    selectedFields.fromDate,
    selectedFields.toDate,
    selectedFields.search,
  ]);

  const finalTotal = useMemo(
    () =>
      filteredData.reduce((acc, curr) => acc + Number(curr.total_db || 0), 0),
    [filteredData]
  );

  const goToSearchClient = (item) => {
    navigate("/search-client", {
      state: {
        DumpId: item.dumpBy_db,
        DumpBy: item.userId_db,
        DumpURL: item.excelURL_db,
      },
    });
  };

  const hasActiveFilters =
    Boolean(selectedFields.userId) ||
    Boolean(selectedFields.fromDate) ||
    Boolean(selectedFields.toDate) ||
    Boolean(selectedFields.search.trim());

  const renderValueOrMuted = (value) =>
    !value || value === "NA" ? (
      <span className={styles.mutedText}>NA</span>
    ) : (
      <span className={styles.userTag}>{value}</span>
    );

  return (
    <div className={styles.main}>
      <div className={styles.header}>
        <h2>Excel Imported Data</h2>
        <div className={styles.statsGroup}>
          <span className={styles.statPill}>
            Files: <strong>{filteredData.length}</strong>
          </span>
          <span className={styles.statPill}>
            Total Records: <strong>{finalTotal.toLocaleString()}</strong>
          </span>
        </div>
      </div>

      <div className={styles.filterBar}>
        <div className={styles.filterControls}>
          <div
            className={`${styles.controlPill} ${selectedFields.userId ? styles.controlPillActive : ""
              }`}
          >
            <span className={styles.pillIcon}>
              <IoPersonOutline />
            </span>
            <span className={styles.pillLabel}>User</span>
            <select
              aria-label="Filter by user"
              className={styles.pillSelect}
              value={selectedFields.userId}
              onChange={(e) =>
                setSelectedFields((prev) => ({
                  ...prev,
                  userId: e.target.value,
                }))
              }
            >
              <option value="">All Users</option>
              {executiveIds.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
            <IoChevronDown className={styles.selectChevron} />
          </div>

          <div
            className={`${styles.controlPill} ${selectedFields.fromDate || selectedFields.toDate
                ? styles.controlPillActive
                : ""
              }`}
          >
            <span className={styles.pillIcon}>
              <IoCalendarOutline />
            </span>
            <span className={styles.pillLabel}>Date</span>
            <input
              aria-label="From date"
              type="date"
              className={styles.pillDate}
              value={selectedFields.fromDate}
              onChange={(e) =>
                setSelectedFields((prev) => ({
                  ...prev,
                  fromDate: e.target.value,
                }))
              }
            />
            <span className={styles.dateArrow}>→</span>
            <input
              aria-label="To date"
              type="date"
              className={styles.pillDate}
              value={selectedFields.toDate}
              onChange={(e) =>
                setSelectedFields((prev) => ({
                  ...prev,
                  toDate: e.target.value,
                }))
              }
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => setSelectedFields(INITIAL_FILTERS)}
            >
              <IoCloseOutline />
              Reset
            </button>
          )}
        </div>

        <div className={styles.searchPill}>
          <IoSearchOutline className={styles.pillIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search Excel name or ID..."
            value={selectedFields.search}
            onChange={(e) =>
              setSelectedFields((prev) => ({
                ...prev,
                search: e.target.value,
              }))
            }
          />
          {selectedFields.search && (
            <button
              type="button"
              className={styles.clearIconBtn}
              aria-label="Clear search"
              onClick={() =>
                setSelectedFields((prev) => ({ ...prev, search: "" }))
              }
            >
              <IoCloseOutline />
            </button>
          )}
        </div>
      </div>

      <div className={styles.tableWrapper}>
        {filteredData.length > 0 ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Sr No</th>
                <th>Upload By</th>
                <th>Date</th>
                <th>Time</th>
                <th>Assign To</th>
                <th>Assign By</th>
                <th>Excel Name</th>
                <th>Excel Id</th>
                <th className={styles.alignRight}>Total</th>
                <th className={styles.alignCenter}>View</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((item, idx) => (
                <tr key={item._id || item.dumpBy_db || idx}>
                  <td className={styles.srNo}>{idx + 1}</td>
                  <td>{renderValueOrMuted(item.userId_db)}</td>
                  <td className={styles.dateCell}>{item.date_db || "NA"}</td>
                  <td className={styles.timeCell}>{item.time_db || "NA"}</td>
                  <td>{renderValueOrMuted(item.assignTo_db)}</td>
                  <td>{renderValueOrMuted(item.assignBy_db)}</td>
                  <td className={styles.excelName}>
                    {item.excel_title_db || "NA"}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={styles.excelIdBtn}
                      onClick={() => goToSearchClient(item)}
                      title="Open Excel data"
                    >
                      {item.dumpBy_db}
                    </button>
                  </td>
                  <td className={styles.alignRight}>
                    <span className={styles.totalBadge}>
                      {Number(item.total_db || 0).toLocaleString()}
                    </span>
                  </td>
                  <td className={styles.alignCenter}>
                    <button
                      type="button"
                      className={styles.viewBtn}
                      onClick={() => goToSearchClient(item)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className={styles.emptyState}>No Excel Records Found</div>
        )}
      </div>
    </div>
  );
};

export default ViewExcel;

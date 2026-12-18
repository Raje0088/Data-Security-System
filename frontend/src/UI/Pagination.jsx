import React, { useState, useEffect, useMemo } from "react";
import styles from "./Pagination.module.css";

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) pages.push("left-ellipsis");
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push("right-ellipsis");
  pages.push(totalPages);

  return pages;
}

const Pagination = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [25, 50, 100],
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const [jumpValue, setJumpValue] = useState(String(currentPage));

  useEffect(() => {
    setJumpValue(String(currentPage));
  }, [currentPage]);

  const pageNumbers = useMemo(
    () => getPageNumbers(currentPage, totalPages),
    [currentPage, totalPages]
  );

  if (totalItems <= 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const parsed = Number.parseInt(jumpValue, 10);
    if (Number.isNaN(parsed)) {
      setJumpValue(String(currentPage));
      return;
    }
    const clamped = Math.max(1, Math.min(totalPages, parsed));
    setJumpValue(String(clamped));
    if (clamped !== currentPage) {
      onPageChange(clamped);
    }
  };

  return (
    <div className={styles.paginationBar}>
      <div className={styles.infoGroup}>
        <span className={styles.summary}>
          Showing <strong>{startItem.toLocaleString()}</strong>–
          <strong>{endItem.toLocaleString()}</strong> of{" "}
          <strong>{totalItems.toLocaleString()}</strong>
        </span>

        {onPageSizeChange && (
          <label className={styles.sizeWrap}>
            <span>Rows</span>
            <select
              className={styles.sizeSelect}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className={styles.pagesGroup}>
        <button
          type="button"
          className={styles.pageBtn}
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Prev
        </button>

        {pageNumbers.map((item) =>
          typeof item === "string" ? (
            <span key={item} className={styles.ellipsis}>
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={`${styles.pageBtn} ${
                item === currentPage ? styles.pageBtnActive : ""
              }`}
              onClick={() => onPageChange(item)}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          className={styles.pageBtn}
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
        </button>
      </div>

      <form className={styles.jumpForm} onSubmit={handleJumpSubmit}>
        <label htmlFor="pagination-jump-input" className={styles.jumpLabel}>
          Go to
        </label>
        <input
          id="pagination-jump-input"
          type="number"
          min={1}
          max={totalPages}
          className={styles.jumpInput}
          value={jumpValue}
          onChange={(e) => setJumpValue(e.target.value)}
        />
        <span className={styles.jumpLabel}>/ {totalPages}</span>
        <button type="submit" className={styles.jumpBtn}>
          Go
        </button>
      </form>
    </div>
  );
};

export default Pagination;

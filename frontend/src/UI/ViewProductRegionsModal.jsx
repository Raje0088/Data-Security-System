import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  MdClose,
  MdOutlineInventory2,
  MdOutlineLanguage,
  MdOutlineQrCode2,
  MdOutlineShield,
  MdOutlineVisibility,
  MdSearch,
} from "react-icons/md";
import { listPermissions } from "../api/permissionApi";
import styles from "./AdvancePermissionModal.module.css";

const ACTION_LABELS = [
  { key: "view", label: "View" },
  { key: "create", label: "Create" },
  { key: "editInfo", label: "Edit Info" },
  { key: "update", label: "Update" },
  { key: "delete", label: "Delete" },
];

const LEVEL_LABELS = {
  country: "Country",
  state: "State",
  district: "District",
  city: "City",
  pincode: "Pincode",
};

const PAGE_SIZE = 15;

const getProductIcon = (name = "") => {
  const lower = name.toLowerCase();
  if (lower.includes("barcode")) return <MdOutlineQrCode2 />;
  if (lower.includes("web")) return <MdOutlineLanguage />;
  if (lower.includes("opto")) return <MdOutlineVisibility />;
  return <MdOutlineInventory2 />;
};

const formatActions = (actions = {}) => {
  const enabled = ACTION_LABELS.filter((a) => Boolean(actions[a.key])).map(
    (a) => a.label
  );
  return enabled.length > 0 ? enabled.join(", ") : "None";
};

const ViewProductRegionsModal = ({ openModal, userId, userName, onClose }) => {
  const [rows, setRows] = useState([]);
  const [activeProductId, setActiveProductId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!openModal || !userId) return;
    let active = true;

    const load = async () => {
      setIsLoading(true);
      setErrorMsg("");
      setSearch("");
      setPage(1);
      try {
        const data = await listPermissions({ userId });
        if (!active) return;
        setRows(data);
        setActiveProductId(data[0]?.productId || "");
      } catch (err) {
        if (!active) return;
        setRows([]);
        setErrorMsg(
          err.response?.data?.message ||
          err.message ||
          "Failed to load assigned regions."
        );
      } finally {
        if (active) setIsLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [openModal, userId]);

  const products = useMemo(() => {
    const map = new Map();
    rows.forEach((row) => {
      const id = row.productId || "unknown";
      if (!map.has(id)) {
        map.set(id, {
          productId: id,
          productName: row.productName || "Unknown Product",
          regions: [],
        });
      }
      map.get(id).regions.push(row);
    });
    return Array.from(map.values());
  }, [rows]);

  const activeProduct = useMemo(() => {
    if (products.length === 0) return null;
    return (
      products.find((p) => p.productId === activeProductId) || products[0]
    );
  }, [products, activeProductId]);

  const filteredRegions = useMemo(() => {
    const regions = activeProduct?.regions || [];
    const q = search.trim().toLowerCase();
    if (!q) return regions;
    return regions.filter(
      (r) =>
        String(r.regionPath || r.regionName || "").toLowerCase().includes(q) ||
        String(r.regionType || "").toLowerCase().includes(q)
    );
  }, [activeProduct, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRegions.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedRegions = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRegions.slice(start, start + PAGE_SIZE);
  }, [filteredRegions, currentPage]);

  if (!openModal) return null;

  const portalRoot =
    document.getElementById("extra-request-portal") || document.body;

  return createPortal(
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.shieldBadge}>
              <MdOutlineShield />
            </span>
            <h2 className={styles.title}>Assigned Product Regions</h2>
            {userId && (
              <>
                <span className={styles.headerDivider} />
                <span className={styles.userIdPill}>
                  {userName ? `${userName} (${userId})` : userId}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            className={styles.closeIconBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            <MdClose />
          </button>
        </div>

        {/* Body */}
        <div className={styles.body}>
          {/* Left Product Sidebar */}
          <aside className={styles.sidebar}>
            <div className={styles.sidebarLabel}>PRODUCTS</div>
            <div className={styles.productList}>
              {products.length === 0 && !isLoading ? (
                <div
                  style={{
                    fontSize: "12.5px",
                    color: "#64748b",
                    padding: "8px 10px",
                  }}
                >
                  No products
                </div>
              ) : (
                products.map((prod) => {
                  const isActive = activeProduct?.productId === prod.productId;
                  const count = prod.regions.length;
                  return (
                    <button
                      key={prod.productId}
                      type="button"
                      className={`${styles.productItem} ${isActive ? styles.productItemActive : ""
                        }`}
                      onClick={() => {
                        setActiveProductId(prod.productId);
                        setSearch("");
                        setPage(1);
                      }}
                    >
                      <span className={styles.productIcon}>
                        {getProductIcon(prod.productName)}
                      </span>
                      <div className={styles.productMeta}>
                        <span className={styles.productName}>
                          {prod.productName}
                        </span>
                        <span className={styles.productSub}>
                          {count} {count === 1 ? "region" : "regions"}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Panel */}
            <main
              className={styles.mainPanel}
              style={{
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
            >
              {errorMsg && (
                <div
                  role="alert"
                  style={{
                    background: "#fef2f2",
                    color: "#b91c1c",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    marginBottom: "10px",
                  }}
                >
                  {errorMsg}
                </div>
              )}

              {isLoading ? (
                <div className={styles.emptyProducts}>
                  Loading assigned regions...
                </div>
              ) : !activeProduct ? (
                <div className={styles.emptyProducts}>
                  No regions assigned for this user yet.
                </div>
              ) : (
                  <section
                    className={styles.assignedSection}
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      minHeight: 0,
                      marginTop: 0,
                    }}
                  >
                    <div className={styles.assignedHeader}>
                      <div className={styles.assignedTitleGroup}>
                        <h4 className={styles.assignedTitle}>
                          {activeProduct.productName} regions
                        </h4>
                        <span className={styles.countBadge}>
                          {filteredRegions.length}
                        </span>
                      </div>
                      <div className={styles.regionSearchWrap}>
                        <MdSearch />
                        <input
                          type="text"
                          className={styles.regionSearchInput}
                          placeholder="Search region or level..."
                          value={search}
                          onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                          }}
                        />
                      </div>
                    </div>

                      <div
                        className={styles.tableWrap}
                        style={{
                          flex: 1,
                          maxHeight: "none",
                          minHeight: 0,
                          overflowY: "auto",
                        }}
                      >
                        {filteredRegions.length === 0 ? (
                          <div className={styles.noRegionsMsg}>
                            No assigned regions match your search.
                          </div>
                        ) : (
                          <table className={styles.regionTable}>
                            <colgroup>
                              <col style={{ width: "52%" }} />
                              <col style={{ width: "16%" }} />
                              <col style={{ width: "32%" }} />
                            </colgroup>
                            <thead>
                              <tr>
                                <th>Region</th>
                                <th>Level</th>
                                <th>Permissions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pagedRegions.map((row) => (
                                <tr key={row.id}>
                                  <td className={styles.locationCell}>
                                    {row.regionPath || row.regionName || row.regionId}
                                  </td>
                                  <td>
                                    {LEVEL_LABELS[row.regionType] || row.regionType}
                                  </td>
                                  <td>{formatActions(row.actions)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>

                      {filteredRegions.length > PAGE_SIZE && (
                        <div className={styles.tablePagination}>
                          <span>
                            Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                            {Math.min(currentPage * PAGE_SIZE, filteredRegions.length)}{" "}
                            of {filteredRegions.length}
                          </span>
                          <div className={styles.pageBtnGroup}>
                            <button
                              type="button"
                              className={styles.pageBtn}
                              disabled={currentPage <= 1}
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                            >
                              Prev
                            </button>
                            <span>
                              Page {currentPage} / {totalPages}
                            </span>
                            <button
                              type="button"
                              className={styles.pageBtn}
                              disabled={currentPage >= totalPages}
                              onClick={() =>
                                setPage((p) => Math.min(totalPages, p + 1))
                              }
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )}
                  </section>
            )}
                </main>
        </div>

            {/* Footer */}
            <div className={styles.footer}>
              <div className={styles.footerNote}>
                <span>Read-only view of all assigned product regions.</span>
              </div>
              <div className={styles.footerActions}>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={onClose}
                >
                  Close
                </button>
              </div>
            </div>
        </div>
      </div>,
      portalRoot
      );
};

      export default ViewProductRegionsModal;

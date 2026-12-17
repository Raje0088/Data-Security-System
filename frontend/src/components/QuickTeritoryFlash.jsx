import React, { useState, useContext, useEffect, useMemo } from "react";
import axios from "axios";
import {
  MdOutlineAssignmentInd,
  MdOutlineAdminPanelSettings,
  MdOutlineLocationOn,
  MdKeyboardArrowDown,
  MdKeyboardArrowRight,
} from "react-icons/md";
import styles from "./QuickTeritoryFlash.module.css";
import { AuthContext } from "../context-api/AuthContext";
import { base_url } from "../config/config";

const TASK_FIELD_MAP = {
  "New Calls": "new_calls_db",
  "New Data": "new_data_db",
  Leads: "leads_db",
  Demo: "demo_db",
  Installation: "installation_db",
  Training: "training_db",
  Target: "target_db",
  Recovery: "recovery_db",
  Support: "support_db",
  "Follow Up": "followUp_db",
};

const INITIAL_DISTRICT_PREVIEW = 8;

function buildTableFromDocs(docsObj) {
  const docs = docsObj?.result || [];
  const products = docs.map((d) => d.product_db);

  const rows = Object.entries(TASK_FIELD_MAP).map(([taskLabel, field]) => {
    const row = { task: taskLabel };

    products.forEach((product, idx) => {
      const item = docs[idx]?.[field] || {};
      row[product] = {
        selfAssign: item.selfAssign ?? 0,
        adminAssign: item.adminAssign ?? 0,
        completed: item.completed ?? 0,
      };
    });
    return row;
  });

  return { rows, products };
}

const TaskOverviewCard = ({ title, isAdmin, taskList, products }) => (
  <section className={styles.card}>
    <header className={styles.cardHeader}>
      <div className={styles.cardTitleGroup}>
        <span className={isAdmin ? styles.cardIconAdmin : styles.cardIconSelf}>
          {isAdmin ? (
            <MdOutlineAdminPanelSettings />
          ) : (
            <MdOutlineAssignmentInd />
          )}
        </span>
        <h4 className={styles.cardTitle}>{title}</h4>
      </div>

      <div className={styles.legend}>
        <span>
          <span
            className={isAdmin ? styles.legendDotAdminDone : styles.legendDotDone}
          />
          Done
        </span>
        <span>
          <span className={styles.legendDotTarget} />
          Target
        </span>
      </div>
    </header>

    {taskList.length > 0 && products.length > 0 ? (
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={`${styles.th} ${styles.taskCol}`}>Task / Product</th>
              {products.map((prod) => (
                <th className={styles.th} key={prod}>
                  {prod}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={styles.tbody}>
            {taskList.map((row) => (
              <tr key={row.task}>
                <td className={`${styles.td} ${styles.taskCol}`}>{row.task}</td>
                {products.map((prod) => {
                  const data = row[prod];
                  const targetValue = isAdmin
                    ? data?.adminAssign
                    : data?.selfAssign;

                  return (
                    <td className={styles.td} key={prod}>
                      {data ? (
                        <span className={styles.metricPill}>
                          <span
                            className={
                              isAdmin
                                ? styles.valDoneAdmin
                                : styles.valDoneSelf
                            }
                          >
                            {data.completed}
                          </span>
                          <span className={styles.valSep}>/</span>
                          <span className={styles.valTarget}>{targetValue}</span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <div className={styles.emptyState}>Goals not scheduled</div>
    )}
  </section>
);

const StateRegionRow = ({ area, defaultOpen }) => {
  const [open, setOpen] = useState(defaultOpen);
  const [showAllDistricts, setShowAllDistricts] = useState(false);
  const districts = area?.districts || [];
  const hasMore = districts.length > INITIAL_DISTRICT_PREVIEW;
  const visibleDistricts = showAllDistricts
    ? districts
    : districts.slice(0, INITIAL_DISTRICT_PREVIEW);

  return (
    <div className={styles.stateBlock}>
      <button
        type="button"
        className={styles.stateHeaderBtn}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <div className={styles.stateHeaderLeft}>
          <span className={styles.stateChevron}>
            {open ? <MdKeyboardArrowDown /> : <MdKeyboardArrowRight />}
          </span>
          <span className={styles.stateName}>{area.stateName}</span>
        </div>

        <div className={styles.stateHeaderRight}>
          <span className={styles.districtMeta}>
            {districts.length} {districts.length === 1 ? "district" : "districts"}
          </span>
          <span className={styles.stateCountBadge} title="Clients in state">
            {area.totalCnt ?? 0} clients
          </span>
        </div>
      </button>

      {open && (
        <div className={styles.districtPanel}>
          <div className={styles.districtChips}>
            {visibleDistricts.length > 0 ? (
              visibleDistricts.map((dist, idx) => (
                <span
                  key={`${dist.districtName}-${idx}`}
                  className={styles.districtChip}
                >
                  <span>{dist.districtName}</span>
                  <span className={styles.districtCount}>
                    {dist.totalDistCnt ?? 0}
                  </span>
                </span>
              ))
            ) : (
              <span className={styles.districtChip}>All Districts</span>
            )}

            {hasMore && (
              <button
                type="button"
                className={styles.toggleDistrictsBtn}
                onClick={() => setShowAllDistricts((prev) => !prev)}
              >
                {showAllDistricts
                  ? "Show less"
                  : `Show all (${districts.length})`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const groupRegionsByCountry = (regions = [], fallbackCountry) => {
  const groups = new Map();
  regions.forEach((area) => {
    const country =
      area.countryName || area.country || fallbackCountry || "India";
    if (!groups.has(country)) groups.set(country, []);
    groups.get(country).push(area);
  });
  return Array.from(groups.entries());
};

const QuickTeritoryFlash = () => {
  const { userLoginId } = useContext(AuthContext);
  const [taskList, setTaskList] = useState([]);
  const [products, setProducts] = useState([]);
  const [regionPermissions, setRegionPermissions] = useState([]);

  useEffect(() => {
    if (!userLoginId?.userId) return;

    const fetchProgress = async () => {
      try {
        const userProgressData = await axios.get(
          `${base_url}/progress/get-admintask/${userLoginId.userId}`
        );
        const { rows, products: prodList } = buildTableFromDocs(
          userProgressData.data
        );
        setTaskList(rows);
        setProducts(prodList);
      } catch {
        setTaskList([]);
        setProducts([]);
      }
    };

    const fetchRegions = async () => {
      try {
        const userRes = await axios.get(
          `${base_url}/users/search-by-user/${userLoginId.userId}`
        );
        const perms =
          userRes.data?.result?.master_data_db?.productPermissions ?? [];
        setRegionPermissions(perms);
      } catch {
        setRegionPermissions([]);
      }
    };

    fetchProgress();
    fetchRegions();
  }, [userLoginId?.userId]);

  const totalClientsAcrossRegions = useMemo(
    () =>
      regionPermissions.reduce(
        (sum, prod) =>
          sum +
          (prod.region || []).reduce(
            (s, area) => s + (Number(area.totalCnt) || 0),
            0
          ),
        0
      ),
    [regionPermissions]
  );

  return (
    <div className={styles.wrapper}>
      <div className={styles.grid}>
        <TaskOverviewCard
          title="Self Assign Task"
          isAdmin={false}
          taskList={taskList}
          products={products}
        />
        <TaskOverviewCard
          title="Admin Assign Task"
          isAdmin={true}
          taskList={taskList}
          products={products}
        />
      </div>

      <section className={styles.regionSection}>
        <header className={styles.regionHeader}>
          <div className={styles.cardTitleGroup}>
            <span className={styles.cardIconRegion}>
              <MdOutlineLocationOn />
            </span>
            <h4 className={styles.cardTitle}>Assigned Regions</h4>
          </div>

          <span className={styles.totalRegionBadge}>
            Total Clients: {totalClientsAcrossRegions}
          </span>
        </header>

        {regionPermissions.length > 0 ? (
          <div className={styles.regionGrid}>
            {regionPermissions.map((place, i) => {
              const productTotal = (place.region || []).reduce(
                (sum, area) => sum + (Number(area.totalCnt) || 0),
                0
              );

              return (
                <div
                  key={`${place.productName}-${i}`}
                  className={styles.productRegionCard}
                >
                  <div className={styles.productRegionHeader}>
                    <span className={styles.productName}>
                      {place.productName}
                    </span>
                    <span className={styles.productCountPill}>
                      {productTotal} clients
                    </span>
                  </div>

                  <div className={styles.stateList}>
                    {(place.region || []).length > 0 ? (
                      groupRegionsByCountry(
                        place.region,
                        place.countryName || place.country
                      ).map(([countryName, states]) => (
                        <div key={countryName} className={styles.countryGroup}>
                          <div className={styles.countryHeader}>
                            <span>Country: {countryName}</span>
                            <span>
                              {states.length}{" "}
                              {states.length === 1 ? "state" : "states"}
                            </span>
                          </div>
                          {states.map((area, idx) => (
                            <StateRegionRow
                              key={`${area.stateName}-${idx}`}
                              area={area}
                              defaultOpen={(place.region || []).length <= 2}
                            />
                          ))}
                        </div>
                      ))
                    ) : (
                      <div className={styles.emptyState}>
                        No regions assigned for this product
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState}>No regions assigned</div>
        )}
      </section>
    </div>
  );
};

export default QuickTeritoryFlash;

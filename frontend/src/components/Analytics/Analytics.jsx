import React, { useState, useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  IoCashOutline,
  IoWalletOutline,
  IoTrendingUpOutline,
  IoPeopleOutline,
  IoCloseOutline,
} from "react-icons/io5";
import styles from "./Analytics.module.css";
import {
  MOCK_PAYMENTS,
  MOCK_CLIENT_SUMMARY,
} from "../../mock/salesAnalyticsMock";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend
);

const INITIAL_FILTERS = {
  fromDate: "",
  toDate: "",
  product: "",
  userId: "",
};

const PALETTE = [
  "#2a9d8f",
  "#264653",
  "#f4a261",
  "#e9c46a",
  "#e76f51",
  "#457b9d",
  "#8ab17d",
];

const formatINR = (num) =>
  `₹${Number(num || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

const Analytics = () => {
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const products = useMemo(
    () => [...new Set(MOCK_PAYMENTS.map((p) => p.product_db).filter(Boolean))],
    []
  );
  const users = useMemo(
    () => [...new Set(MOCK_PAYMENTS.map((p) => p.userId_db).filter(Boolean))],
    []
  );

  const filteredPayments = useMemo(() => {
    return MOCK_PAYMENTS.filter((item) => {
      if (filters.product && item.product_db !== filters.product) return false;
      if (filters.userId && item.userId_db !== filters.userId) return false;
      if (filters.fromDate) {
        if (new Date(item.createdAt) < new Date(filters.fromDate)) return false;
      }
      if (filters.toDate) {
        const end = new Date(filters.toDate);
        end.setHours(23, 59, 59, 999);
        if (new Date(item.createdAt) > end) return false;
      }
      return true;
    });
  }, [filters]);

  const kpis = useMemo(() => {
    const totals = filteredPayments.reduce(
      (acc, cur) => ({
        totalRevenue: acc.totalRevenue + (cur.paidAmount_db || 0),
        totalBilled: acc.totalBilled + (cur.finalCost_db || 0),
        pendingBalance: acc.pendingBalance + (cur.balanceAmount_db || 0),
      }),
      { totalRevenue: 0, totalBilled: 0, pendingBalance: 0 }
    );
    const totalDeals = filteredPayments.length;
    const { totalClients, totalLeads } = MOCK_CLIENT_SUMMARY;
    const conversionRate = totalLeads
      ? Number(((totalClients / totalLeads) * 100).toFixed(1))
      : 0;

    return {
      ...totals,
      totalDeals,
      totalClients,
      conversionRate,
    };
  }, [filteredPayments]);

  const monthlyChartData = useMemo(() => {
    const map = {};
    for (const row of filteredPayments) {
      const month = row.createdAt.slice(0, 7);
      if (!map[month]) map[month] = { revenue: 0, billed: 0 };
      map[month].revenue += row.paidAmount_db || 0;
      map[month].billed += row.finalCost_db || 0;
    }
    const labels = Object.keys(map).sort();
    return {
      labels,
      datasets: [
        {
          label: "Collected Revenue",
          data: labels.map((m) => map[m].revenue),
          backgroundColor: "#2a9d8f",
          borderRadius: 6,
        },
        {
          label: "Total Billed",
          data: labels.map((m) => map[m].billed),
          backgroundColor: "#cdd3da",
          borderRadius: 6,
        },
      ],
    };
  }, [filteredPayments]);

  const productChartData = useMemo(() => {
    const map = {};
    for (const row of filteredPayments) {
      const key = row.product_db || "Other";
      map[key] = (map[key] || 0) + (row.paidAmount_db || 0);
    }
    const labels = Object.keys(map);
    return {
      labels,
      datasets: [
        {
          data: labels.map((l) => map[l]),
          backgroundColor: labels.map((_, i) => PALETTE[i % PALETTE.length]),
          borderWidth: 2,
          borderColor: "#ffffff",
        },
      ],
    };
  }, [filteredPayments]);

  const userChartData = useMemo(() => {
    const map = {};
    for (const row of filteredPayments) {
      const key = row.userId_db || "Unassigned";
      if (!map[key]) map[key] = { revenue: 0, balance: 0 };
      map[key].revenue += row.paidAmount_db || 0;
      map[key].balance += row.balanceAmount_db || 0;
    }
    const labels = Object.keys(map);
    return {
      labels,
      datasets: [
        {
          label: "Revenue",
          data: labels.map((u) => map[u].revenue),
          backgroundColor: "#2a9d8f",
          borderRadius: 6,
        },
        {
          label: "Pending Balance",
          data: labels.map((u) => map[u].balance),
          backgroundColor: "#f4a261",
          borderRadius: 6,
        },
      ],
    };
  }, [filteredPayments]);

  const modeChartData = useMemo(() => {
    const map = {};
    for (const row of filteredPayments) {
      const key = row.mode_db || "Unknown";
      map[key] = (map[key] || 0) + (row.paidAmount_db || 0);
    }
    const labels = Object.keys(map);
    return {
      labels,
      datasets: [
        {
          data: labels.map((m) => map[m]),
          backgroundColor: labels.map((_, i) => PALETTE[i % PALETTE.length]),
          borderWidth: 2,
          borderColor: "#ffffff",
        },
      ],
    };
  }, [filteredPayments]);

  const barOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
          labels: { usePointStyle: true, boxWidth: 8 },
        },
      },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, grid: { color: "#e2e6ea" } },
      },
    }),
    []
  );

  const doughnutOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: "60%",
      plugins: {
        legend: {
          position: "right",
          labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } },
        },
      },
    }),
    []
  );

  const hasFilters = Boolean(
    filters.fromDate || filters.toDate || filters.product || filters.userId
  );

  const transactions = useMemo(
    () =>
      [...filteredPayments].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      ),
    [filteredPayments]
  );

  return (
    <div className={styles.main}>
      <div className={styles.filterBar}>
        <div className={styles.filterFields}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>From</label>
            <input
              type="date"
              className={styles.control}
              value={filters.fromDate}
              onChange={(e) =>
                setFilters((p) => ({ ...p, fromDate: e.target.value }))
              }
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>To</label>
            <input
              type="date"
              className={styles.control}
              value={filters.toDate}
              onChange={(e) =>
                setFilters((p) => ({ ...p, toDate: e.target.value }))
              }
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Product</label>
            <select
              className={styles.control}
              value={filters.product}
              onChange={(e) =>
                setFilters((p) => ({ ...p, product: e.target.value }))
              }
            >
              <option value="">All Products</option>
              {products.map((prod) => (
                <option key={prod} value={prod}>
                  {prod}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Executive</label>
            <select
              className={styles.control}
              value={filters.userId}
              onChange={(e) =>
                setFilters((p) => ({ ...p, userId: e.target.value }))
              }
            >
              <option value="">All Executives</option>
              {users.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            className={styles.resetBtn}
            onClick={() => setFilters(INITIAL_FILTERS)}
          >
            <IoCloseOutline />
            Reset
          </button>
        )}
      </div>

      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Collected Revenue</span>
            <span className={styles.kpiIcon}>
              <IoCashOutline />
            </span>
          </div>
          <span className={`${styles.kpiValue} ${styles.kpiBrand}`}>
            {formatINR(kpis.totalRevenue)}
          </span>
          <span className={styles.kpiSub}>
            Billed: {formatINR(kpis.totalBilled)}
          </span>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Pending Balance</span>
            <span className={styles.kpiIcon}>
              <IoWalletOutline />
            </span>
          </div>
          <span className={`${styles.kpiValue} ${styles.kpiWarn}`}>
            {formatINR(kpis.pendingBalance)}
          </span>
          <span className={styles.kpiSub}>Outstanding receivables</span>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Sales Deals</span>
            <span className={styles.kpiIcon}>
              <IoTrendingUpOutline />
            </span>
          </div>
          <span className={styles.kpiValue}>
            {Number(kpis.totalDeals || 0).toLocaleString()}
          </span>
          <span className={styles.kpiSub}>
            Avg deal:{" "}
            {kpis.totalDeals
              ? formatINR(kpis.totalRevenue / kpis.totalDeals)
              : "₹0"}
          </span>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Active Clients</span>
            <span className={styles.kpiIcon}>
              <IoPeopleOutline />
            </span>
          </div>
          <span className={styles.kpiValue}>
            {Number(kpis.totalClients || 0).toLocaleString()}
          </span>
          <span className={styles.kpiSub}>
            {kpis.conversionRate}% conversion rate
          </span>
        </div>
      </div>

      <div className={styles.chartsGrid}>
        <section className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4 className={styles.chartTitle}>Monthly Sales Trend</h4>
            <span className={styles.chartSub}>Revenue vs Billed</span>
          </div>
          <div className={styles.chartWrap}>
            <Bar data={monthlyChartData} options={barOptions} />
          </div>
        </section>

        <section className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4 className={styles.chartTitle}>Revenue by Product</h4>
            <span className={styles.chartSub}>Product share</span>
          </div>
          <div className={styles.chartWrap}>
            <Doughnut data={productChartData} options={doughnutOptions} />
          </div>
        </section>

        <section className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4 className={styles.chartTitle}>Sales by Executive</h4>
            <span className={styles.chartSub}>Revenue &amp; Balance</span>
          </div>
          <div className={styles.chartWrap}>
            <Bar data={userChartData} options={barOptions} />
          </div>
        </section>

        <section className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4 className={styles.chartTitle}>Payment Modes</h4>
            <span className={styles.chartSub}>By collection value</span>
          </div>
          <div className={styles.chartWrap}>
            <Doughnut data={modeChartData} options={doughnutOptions} />
          </div>
        </section>
      </div>

      <section className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <h4>Recent Sales Transactions</h4>
          <span className={styles.chartSub}>
            {transactions.length} payments
          </span>
        </div>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Sr No</th>
                <th>Client ID</th>
                <th>Optical Name</th>
                <th>Product</th>
                <th>Paid Amount</th>
                <th>Balance</th>
                <th>Mode</th>
                <th>Executive</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length > 0 ? (
                transactions.map((tx, idx) => (
                  <tr key={tx._id || idx}>
                    <td>{idx + 1}</td>
                    <td className={styles.numCell}>{tx.client_id || "NA"}</td>
                    <td>{tx.optical_name1_db || "NA"}</td>
                    <td>
                      <span className={styles.pill}>
                        {tx.product_db || "NA"}
                      </span>
                    </td>
                    <td className={styles.numCell}>
                      {formatINR(tx.paidAmount_db)}
                    </td>
                    <td className={styles.numCell}>
                      {formatINR(tx.balanceAmount_db)}
                    </td>
                    <td>{tx.mode_db || "NA"}</td>
                    <td>{tx.userId_db || "NA"}</td>
                    <td>
                      {tx.createdAt
                        ? new Date(tx.createdAt).toLocaleDateString("en-IN")
                        : "NA"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} style={{ textAlign: "center", padding: "1.5rem" }}>
                    No sales transactions found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Analytics;

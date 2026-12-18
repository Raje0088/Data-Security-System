import React, { useState, useMemo, useContext } from "react";
import { useNavigate } from "react-router-dom";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";
import {
  IoBarChartOutline,
  IoPeopleOutline,
  IoCalendarOutline,
  IoDownloadOutline,
  IoCallOutline,
  IoRefreshOutline,
  IoTvOutline,
  IoDiscOutline,
  IoHeadsetOutline,
  IoFunnelOutline,
  IoTrophyOutline,
  IoWarningOutline,
  IoChevronForward,
} from "react-icons/io5";
import styles from "./UserProgress.module.css";
import { PERFORMANCE_DATA_BY_PERIOD } from "../../mock/userProgressMock";
import { AuthContext } from "../../context-api/AuthContext";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

const KPI_ICONS = {
  installations: IoDownloadOutline,
  newCalls: IoCallOutline,
  recovery: IoRefreshOutline,
  demos: IoTvOutline,
  target: IoDiscOutline,
  support: IoHeadsetOutline,
};

const ProgressReport = () => {
  const navigate = useNavigate();
  const { userLoginId } = useContext(AuthContext);
  const [period, setPeriod] = useState("this-week");
  const [selectedExec, setSelectedExec] = useState("all");

  const periodData = PERFORMANCE_DATA_BY_PERIOD[period];

  const activeExec = useMemo(
    () => periodData.executives.find((e) => e.id === selectedExec) || null,
    [periodData.executives, selectedExec]
  );

  const callsChartData = useMemo(() => {
    const actual = activeExec
      ? activeExec.callsActual
      : periodData.callsTrend.actual;
    const target = activeExec
      ? activeExec.callsTarget
      : periodData.callsTrend.target;

    return {
      labels: periodData.callsTrend.labels,
      datasets: [
        {
          label: "Actual",
          data: actual,
          borderColor: "#2a9d8f",
          backgroundColor: "rgba(42, 157, 143, 0.14)",
          fill: true,
          tension: 0.25,
          pointBackgroundColor: "#ffffff",
          pointBorderColor: "#2a9d8f",
          pointBorderWidth: 2,
          pointRadius: 4,
        },
        {
          label: "Target",
          data: target,
          borderColor: "#4f46e5",
          borderDash: [6, 5],
          backgroundColor: "transparent",
          fill: false,
          tension: 0.25,
          pointBackgroundColor: "#ffffff",
          pointBorderColor: "#4f46e5",
          pointBorderWidth: 2,
          pointRadius: 4,
        },
      ],
    };
  }, [periodData.callsTrend, activeExec]);

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
          align: "end",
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

  const rankedTop5 = useMemo(() => {
    const sorted = [...periodData.executives]
      .sort((a, b) => b.done / b.assigned - a.done / a.assigned)
      .slice(0, 5)
      .map((exec, index) => ({ ...exec, rank: index + 1 }));

    return activeExec
      ? sorted.filter((exec) => exec.id === activeExec.id)
      : sorted;
  }, [activeExec, periodData.executives]);

  const yourRank = useMemo(() => {
    const sorted = [...periodData.executives].sort(
      (a, b) => b.done / b.assigned - a.done / a.assigned
    );
    if (activeExec) {
      return sorted.findIndex((e) => e.id === activeExec.id) + 1;
    }
    const matchedIdx = sorted.findIndex(
      (e) =>
        e.name.toLowerCase() === userLoginId?.userName?.toLowerCase() ||
        e.id.toLowerCase() === userLoginId?.userId?.toLowerCase()
    );
    return matchedIdx >= 0 ? matchedIdx + 1 : 2;
  }, [activeExec, periodData.executives, userLoginId?.userName, userLoginId?.userId]);

  const handleExportCsv = () => {
    const headers = ["Metric", "Done", "Target", "Completion %"];
    const rows = periodData.kpis.map((k) => [
      k.label,
      k.done,
      k.target,
      `${Math.round((k.done / k.target) * 100)}%`,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `performance-${period}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.main}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <span className={styles.toolbarTitle}>
            <IoBarChartOutline className={styles.toolbarIcon} />
            Weekly progress
          </span>

          <div className={styles.selectPill}>
            <IoPeopleOutline className={styles.selectIcon} />
            <select
              aria-label="Filter by executive"
              className={styles.select}
              value={selectedExec}
              onChange={(e) => setSelectedExec(e.target.value)}
            >
              <option value="all">All executives</option>
              {periodData.executives.map((exec) => (
                <option key={exec.id} value={exec.id}>
                  {exec.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.selectPill}>
            <IoCalendarOutline className={styles.selectIcon} />
            <select
              aria-label="Select period"
              className={styles.select}
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="this-week">This week</option>
              <option value="last-week">Last week</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          className={styles.exportBtn}
          onClick={handleExportCsv}
        >
          <IoDownloadOutline />
          Export report
        </button>
      </div>

      <div className={styles.kpiGrid}>
        {periodData.kpis.map((kpi) => {
          const Icon = KPI_ICONS[kpi.id] || IoBarChartOutline;
          const pct = Math.min(100, Math.round((kpi.done / kpi.target) * 100));
          const isWarn = pct < 70;

          return (
            <div key={kpi.id} className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiIconBox}>
                  <Icon />
                </span>
                <span className={styles.kpiLabel}>{kpi.label}</span>
              </div>

              <div className={styles.kpiValueRow}>
                <span className={styles.kpiDone}>{kpi.done}</span>
                <span className={styles.kpiTarget}>/ {kpi.target}</span>
              </div>

              <div className={styles.kpiBarRow}>
                <div className={styles.barTrack}>
                  <div
                    className={
                      isWarn ? styles.barFillWarn : styles.barFillBrand
                    }
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span
                  className={
                    isWarn ? styles.pctBadgeWarn : styles.pctBadgeBrand
                  }
                >
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.twoColGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleGroup}>
              <IoBarChartOutline className={styles.cardIcon} />
              <h3 className={styles.cardTitle}>Calls vs target</h3>
            </div>
          </div>
          <div className={styles.chartWrap}>
            <Line data={callsChartData} options={chartOptions} />
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleGroup}>
              <IoFunnelOutline className={styles.cardIcon} />
              <h3 className={styles.cardTitle}>Lead Conversion Ratio</h3>
            </div>
          </div>

          <div className={styles.tableBox}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Task</th>
                  <th className={styles.centerCol}>Done</th>
                  <th className={styles.centerCol}>Total</th>
                  <th className={styles.centerCol}>Ratio</th>
                </tr>
              </thead>
              <tbody>
                {periodData.conversionRatio.map((row) => (
                  <tr key={row.task}>
                    <td>{row.task}</td>
                    <td className={`${styles.numCell} ${styles.centerCol}`}>
                      {row.done}
                    </td>
                    <td className={`${styles.numCell} ${styles.centerCol}`}>
                      {row.total}
                    </td>
                    <td className={styles.centerCol}>
                      <span
                        className={
                          row.ratio > 0
                            ? styles.ratioPill
                            : styles.ratioPillMuted
                        }
                      >
                        {row.ratio}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className={styles.twoColGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleGroup}>
              <IoTrophyOutline className={styles.cardIcon} />
              <h3 className={styles.cardTitle}>Top 5 Performers</h3>
            </div>
            <span className={styles.yourRankBadge}>Your Rank: #{yourRank}</span>
          </div>

          <div className={styles.tableBox}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Executive</th>
                  <th>Done</th>
                  <th>Assigned</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {rankedTop5.map((exec) => {
                  const pct = Math.round((exec.done / exec.assigned) * 100);
                  const isWarn = pct < 70;
                  return (
                    <tr key={exec.id}>
                      <td>
                        <span
                          className={
                            exec.rank === 1
                              ? styles.rankTop1
                              : styles.rankBadge
                          }
                        >
                          #{exec.rank}
                        </span>
                      </td>
                      <td>
                        <div className={styles.execCell}>
                          <span className={styles.execAvatar}>{exec.id}</span>
                          <span>{exec.name}</span>
                        </div>
                      </td>
                      <td className={styles.numCell}>{exec.done}</td>
                      <td className={styles.numCell}>{exec.assigned}</td>
                      <td>
                        <div className={styles.kpiBarRow}>
                          <div className={styles.barTrack}>
                            <div
                              className={
                                isWarn ? styles.barFillWarn : styles.barFillBrand
                              }
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span
                            className={
                              isWarn
                                ? styles.pctBadgeWarn
                                : styles.pctBadgeBrand
                            }
                          >
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleGroup}>
              <IoWarningOutline className={styles.cardIcon} />
              <h3 className={styles.cardTitle}>Needs attention</h3>
            </div>
          </div>

          <div className={styles.attentionList}>
            {periodData.attentionItems.map((item) => {
              const iconClass =
                item.severity === "danger"
                  ? styles.attIconDanger
                  : item.severity === "warning"
                  ? styles.attIconWarning
                  : styles.attIconBrand;
              const ItemIcon =
                item.severity === "danger"
                  ? IoCalendarOutline
                  : item.severity === "warning"
                  ? IoTvOutline
                  : IoRefreshOutline;

              return (
                <div
                  key={item.id}
                  className={styles.attentionRow}
                  onClick={() => navigate("/dashboard/reminder")}
                >
                  <div className={styles.attentionLeft}>
                    <span className={iconClass}>
                      <ItemIcon />
                    </span>
                    <span>{item.label}</span>
                  </div>
                  <IoChevronForward className={styles.chevron} />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

export default ProgressReport;

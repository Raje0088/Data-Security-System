import React, { useState, useMemo } from "react";
import styles from "./MasterDatabase.module.css";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  IoGlobeOutline,
  IoMapOutline,
  IoBusinessOutline,
  IoLocationOutline,
  IoChevronForward,
  IoSearchOutline,
  IoCloseOutline,
} from "react-icons/io5";
import { buildMasterGeoTree } from "./masterDatabaseMock";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

const CHART_COLORS = [
  "#2a9d8f",
  "#264653",
  "#e9c46a",
  "#f4a261",
  "#e76f51",
  "#457b9d",
  "#8ab17d",
];

const GeoColumn = ({
  title,
  iconNode,
  items,
  selectedId,
  onSelect,
  emptyMessage,
  showPincode = false,
  hasChildren = true,
}) => {
  const totalClients = useMemo(
    () => items.reduce((sum, item) => sum + (item.clientCount || 0), 0),
    [items]
  );

  const maxClients = useMemo(
    () => Math.max(1, ...items.map((item) => item.clientCount || 0)),
    [items]
  );

  return (
    <div className={styles.column}>
      <div className={styles.columnHeader}>
        <span className={styles.columnTitle}>
          {iconNode}
          {title}
        </span>
        <span className={styles.columnCount}>{items.length}</span>
      </div>

      {items.length > 0 ? (
        <div className={styles.columnList}>
          {items.map((item) => {
            const isActive = item.id === selectedId;
            const sharePct = totalClients
              ? Math.round(((item.clientCount || 0) / totalClients) * 100)
              : 0;
            const barWidth = `${Math.max(
              6,
              Math.round(((item.clientCount || 0) / maxClients) * 100)
            )}%`;

            return (
              <button
                key={item.id}
                type="button"
                className={`${styles.nodeCard} ${
                  isActive ? styles.nodeCardActive : ""
                }`}
                onClick={() => onSelect(item)}
              >
                <div className={styles.nodeTop}>
                  <span className={styles.nodeName}>{item.name}</span>
                  {showPincode && item.pincode ? (
                    <span className={styles.pincodeTag}>{item.pincode}</span>
                  ) : (
                    hasChildren && (
                      <IoChevronForward className={styles.nodeArrow} />
                    )
                  )}
                </div>

                <div className={styles.nodeMetrics}>
                  <div className={styles.metricGroup}>
                    <span className={styles.metricClient}>
                      {item.clientCount.toLocaleString()} C
                    </span>
                    <span className={styles.metricUser}>
                      {item.userCount.toLocaleString()} U
                    </span>
                  </div>
                  <span className={styles.sharePct}>{sharePct}%</span>
                </div>

                <div className={styles.miniBarTrack}>
                  <div
                    className={styles.miniBarFill}
                    style={{ width: barWidth }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className={styles.columnEmpty}>{emptyMessage}</div>
      )}
    </div>
  );
};

const MasterDatabase = () => {
  const countries = useMemo(() => buildMasterGeoTree(), []);

  const [selectedCountryId, setSelectedCountryId] = useState(
    countries[0]?.id || null
  );
  const [selectedStateId, setSelectedStateId] = useState(
    countries[0]?.states?.[0]?.id || null
  );
  const [selectedDistrictId, setSelectedDistrictId] = useState(
    countries[0]?.states?.[0]?.districts?.[0]?.id || null
  );
  const [selectedCityId, setSelectedCityId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const globalTotals = useMemo(
    () =>
      countries.reduce(
        (acc, c) => ({
          clients: acc.clients + c.clientCount,
          users: acc.users + c.userCount,
        }),
        { clients: 0, users: 0 }
      ),
    [countries]
  );

  const selectedCountry = useMemo(
    () => countries.find((c) => c.id === selectedCountryId) || null,
    [countries, selectedCountryId]
  );

  const states = useMemo(
    () => selectedCountry?.states || [],
    [selectedCountry]
  );
  const selectedState = useMemo(
    () => states.find((s) => s.id === selectedStateId) || null,
    [states, selectedStateId]
  );

  const districts = useMemo(
    () => selectedState?.districts || [],
    [selectedState]
  );
  const selectedDistrict = useMemo(
    () => districts.find((d) => d.id === selectedDistrictId) || null,
    [districts, selectedDistrictId]
  );

  const cities = useMemo(
    () => selectedDistrict?.cities || [],
    [selectedDistrict]
  );
  const selectedCity = useMemo(
    () => cities.find((city) => city.id === selectedCityId) || null,
    [cities, selectedCityId]
  );

  const filterBySearch = (list) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.pincode?.toLowerCase().includes(q)
    );
  };

  const handleSelectCountry = (country) => {
    setSelectedCountryId(country.id);
    setSelectedStateId(null);
    setSelectedDistrictId(null);
    setSelectedCityId(null);
  };

  const handleSelectState = (state) => {
    setSelectedStateId(state.id);
    setSelectedDistrictId(null);
    setSelectedCityId(null);
  };

  const handleSelectDistrict = (district) => {
    setSelectedDistrictId(district.id);
    setSelectedCityId(null);
  };

  const chartContext = useMemo(() => {
    if (selectedDistrict) {
      return {
        label: `Cities & Pincodes in ${selectedDistrict.name}`,
        items: cities.map((c) => ({
          ...c,
          displayName: `${c.name} (${c.pincode})`,
        })),
      };
    }
    if (selectedState) {
      return {
        label: `Districts in ${selectedState.name}`,
        items: districts.map((d) => ({ ...d, displayName: d.name })),
      };
    }
    if (selectedCountry) {
      return {
        label: `States in ${selectedCountry.name}`,
        items: states.map((s) => ({ ...s, displayName: s.name })),
      };
    }
    return {
      label: "All Countries",
      items: countries.map((c) => ({ ...c, displayName: c.name })),
    };
  }, [
    selectedDistrict,
    selectedState,
    selectedCountry,
    cities,
    districts,
    states,
    countries,
  ]);

  const activeFocusNode =
    selectedCity || selectedDistrict || selectedState || selectedCountry;

  const focusClients = activeFocusNode
    ? activeFocusNode.clientCount
    : globalTotals.clients;
  const focusUsers = activeFocusNode
    ? activeFocusNode.userCount
    : globalTotals.users;

  const globalSharePct = globalTotals.clients
    ? ((focusClients / globalTotals.clients) * 100).toFixed(1)
    : "0.0";

  const clientsPerUser = focusUsers
    ? (focusClients / focusUsers).toFixed(1)
    : "0.0";

  const topLocation = useMemo(() => {
    if (chartContext.items.length === 0) return null;
    return [...chartContext.items].sort(
      (a, b) => b.clientCount - a.clientCount
    )[0];
  }, [chartContext.items]);

  const barData = useMemo(
    () => ({
      labels: chartContext.items.map((i) => i.displayName),
      datasets: [
        {
          label: "Clients",
          data: chartContext.items.map((i) => i.clientCount),
          backgroundColor: "#2a9d8f",
          borderRadius: 6,
        },
        {
          label: "Users",
          data: chartContext.items.map((i) => i.userCount),
          backgroundColor: "#f4a261",
          borderRadius: 6,
        },
      ],
    }),
    [chartContext.items]
  );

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

  const doughnutData = useMemo(
    () => ({
      labels: chartContext.items.map((i) => i.displayName),
      datasets: [
        {
          data: chartContext.items.map((i) => i.clientCount),
          backgroundColor: chartContext.items.map(
            (_, idx) => CHART_COLORS[idx % CHART_COLORS.length]
          ),
          borderWidth: 2,
          borderColor: "#ffffff",
        },
      ],
    }),
    [chartContext.items]
  );

  const doughnutOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: {
          position: "right",
          labels: {
            usePointStyle: true,
            boxWidth: 8,
            padding: 10,
            font: { size: 11 },
          },
        },
      },
    }),
    []
  );

  return (
    <div className={styles.main}>
      <div className={styles.topBar}>
        <div className={styles.titleBlock}>
          <div className={styles.breadcrumb}>
            <button
              type="button"
              className={styles.crumbBtn}
              onClick={() => {
                setSelectedCountryId(null);
                setSelectedStateId(null);
                setSelectedDistrictId(null);
                setSelectedCityId(null);
              }}
            >
              All Countries
            </button>
            {selectedCountry && (
              <>
                <span>/</span>
                <button
                  type="button"
                  className={styles.crumbBtn}
                  onClick={() => handleSelectCountry(selectedCountry)}
                >
                  {selectedCountry.name}
                </button>
              </>
            )}
            {selectedState && (
              <>
                <span>/</span>
                <button
                  type="button"
                  className={styles.crumbBtn}
                  onClick={() => handleSelectState(selectedState)}
                >
                  {selectedState.name}
                </button>
              </>
            )}
            {selectedDistrict && (
              <>
                <span>/</span>
                <button
                  type="button"
                  className={styles.crumbBtn}
                  onClick={() => handleSelectDistrict(selectedDistrict)}
                >
                  {selectedDistrict.name}
                </button>
              </>
            )}
            {selectedCity && (
              <>
                <span>/</span>
                <span className={styles.crumbCurrent}>
                  {selectedCity.name} ({selectedCity.pincode})
                </span>
              </>
            )}
          </div>
          <span className={styles.mockBadge}>Mock Data</span>
        </div>

        <div className={styles.searchBox}>
          <IoSearchOutline className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Filter location or pincode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className={styles.clearBtn}
              aria-label="Clear filter"
              onClick={() => setSearchQuery("")}
            >
              <IoCloseOutline />
            </button>
          )}
        </div>
      </div>

      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Total Clients</span>
          <span className={`${styles.kpiValue} ${styles.kpiAccent}`}>
            {focusClients.toLocaleString()}
          </span>
          <span className={styles.kpiSub}>
            {globalSharePct}% of global clients
          </span>
        </div>

        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Total Users</span>
          <span className={styles.kpiValue}>{focusUsers.toLocaleString()}</span>
          <span className={styles.kpiSub}>
            {clientsPerUser} clients per user
          </span>
        </div>

        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Top Location</span>
          <span className={styles.kpiValue}>
            {topLocation ? topLocation.name : "—"}
          </span>
          <span className={styles.kpiSub}>
            {topLocation
              ? `${topLocation.clientCount.toLocaleString()} clients • ${topLocation.userCount} users`
              : "No data"}
          </span>
        </div>

        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Active Scope</span>
          <span className={styles.kpiValue}>
            {activeFocusNode ? activeFocusNode.name : "Global"}
          </span>
          <span className={styles.kpiSub}>
            {chartContext.items.length} sub-regions shown
          </span>
        </div>
      </div>

      <div className={styles.treeCanvas}>
        <GeoColumn
          title="Country"
          iconNode={<IoGlobeOutline className={styles.columnIcon} />}
          items={filterBySearch(countries)}
          selectedId={selectedCountryId}
          onSelect={handleSelectCountry}
          emptyMessage="No matching countries"
        />

        <GeoColumn
          title="States"
          iconNode={<IoMapOutline className={styles.columnIcon} />}
          items={filterBySearch(states)}
          selectedId={selectedStateId}
          onSelect={handleSelectState}
          emptyMessage="Select a country to view states"
        />

        <GeoColumn
          title="Districts"
          iconNode={<IoBusinessOutline className={styles.columnIcon} />}
          items={filterBySearch(districts)}
          selectedId={selectedDistrictId}
          onSelect={handleSelectDistrict}
          emptyMessage="Select a state to view districts"
        />

        <GeoColumn
          title="Cities / Pincodes"
          iconNode={<IoLocationOutline className={styles.columnIcon} />}
          items={filterBySearch(cities)}
          selectedId={selectedCityId}
          onSelect={(city) => setSelectedCityId(city.id)}
          emptyMessage="Select a district to view cities & pincodes"
          showPincode
          hasChildren={false}
        />
      </div>

      <div className={styles.analyticsGrid}>
        <section className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4 className={styles.chartTitle}>
              Clients vs Users — {chartContext.label}
            </h4>
            <span className={styles.chartSubtitle}>
              Click any column card above to drill down
            </span>
          </div>
          <div className={styles.chartCanvasWrap}>
            <Bar data={barData} options={barOptions} />
          </div>
        </section>

        <section className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h4 className={styles.chartTitle}>Client Share</h4>
            <span className={styles.chartSubtitle}>{chartContext.label}</span>
          </div>
          <div className={styles.chartCanvasWrap}>
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
        </section>
      </div>
    </div>
  );
};

export default MasterDatabase;

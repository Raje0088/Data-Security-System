import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import {
  MdAdd,
  MdClose,
  MdOutlineDelete,
  MdOutlineEdit,
  MdOutlineInfo,
  MdOutlineInventory2,
  MdOutlineLanguage,
  MdOutlineLocationOn,
  MdOutlineQrCode2,
  MdOutlineShield,
  MdOutlineVerifiedUser,
  MdOutlineVisibility,
  MdSearch,
} from "react-icons/md";
import { base_url } from "../config/config";
import styles from "./AdvancePermissionModal.module.css";

const ACCESS_LEVELS = ["Country", "State", "District", "City", "PIN code"];
const COUNTRIES = ["India"];

const makeRuleId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const getProductIcon = (name = "") => {
  const lower = name.toLowerCase();
  if (lower.includes("barcode")) return <MdOutlineQrCode2 />;
  if (lower.includes("web")) return <MdOutlineLanguage />;
  if (lower.includes("opto")) return <MdOutlineVisibility />;
  return <MdOutlineInventory2 />;
};

const parseRegionsToRules = (regionArr = []) => {
  if (!Array.isArray(regionArr) || regionArr.length === 0) return [];
  const rules = [];

  regionArr.forEach((stateObj) => {
    const stateName = stateObj?.stateName;
    const countryName = stateObj?.countryName || "India";
    if (!stateName) return;

    const districts = Array.isArray(stateObj.districts)
      ? stateObj.districts
      : [];

    if (districts.length === 0) {
      rules.push({
        id: makeRuleId(),
        level: "State",
        country: countryName,
        state: stateName,
        district: "",
        city: "",
        pincodes: [],
      });
      return;
    }

    districts.forEach((distObj) => {
      const districtName = distObj?.districtName || "";
      const cityName = distObj?.cityName || "";
      const pincodes = Array.isArray(distObj?.pincodes)
        ? distObj.pincodes.map((p) => String(p.code ?? p)).filter(Boolean)
        : [];

      if (pincodes.length > 0) {
        rules.push({
          id: makeRuleId(),
          level: "PIN code",
          country: countryName,
          state: stateName,
          district: districtName,
          city: cityName || districtName,
          pincodes,
        });
      } else if (cityName) {
        rules.push({
          id: makeRuleId(),
          level: "City",
          country: countryName,
          state: stateName,
          district: districtName,
          city: cityName,
          pincodes: [],
        });
      } else if (districtName) {
        rules.push({
          id: makeRuleId(),
          level: "District",
          country: countryName,
          state: stateName,
          district: districtName,
          city: "",
          pincodes: [],
        });
      }
    });
  });

  return rules;
};

const compileRulesToRegions = (rules = [], stateList = []) => {
  const stateMap = new Map();

  const ensureState = (stateName, countryName) => {
    if (!stateMap.has(stateName)) {
      stateMap.set(stateName, {
        stateName,
        countryName,
        districts: [],
      });
    }
    return stateMap.get(stateName);
  };

  rules.forEach((rule) => {
    if (rule.level === "Country") {
      const targetStates = stateList.length > 0 ? stateList : ["All States"];
      targetStates.forEach((st) => ensureState(st, rule.country));
      return;
    }

    if (!rule.state) return;
    const stateEntry = ensureState(rule.state, rule.country);

    if (rule.level === "State") return;

    const districtKey = rule.district || rule.city;
    if (!districtKey) return;

    let distEntry = stateEntry.districts.find(
      (d) => d.districtName === districtKey
    );
    if (!distEntry) {
      distEntry = {
        districtName: districtKey,
        ...(rule.city ? { cityName: rule.city } : {}),
        pincodes: [],
      };
      stateEntry.districts.push(distEntry);
    }

    if (rule.level === "PIN code" && rule.pincodes.length > 0) {
      rule.pincodes.forEach((code) => {
        if (!distEntry.pincodes.some((p) => String(p.code) === String(code))) {
          distEntry.pincodes.push({ code, clientIds: [] });
        }
      });
    }
  });

  return Array.from(stateMap.values());
};

const formatBreadcrumb = (rule) => {
  const parts = [rule.country];
  if (rule.state && rule.level !== "Country") parts.push(rule.state);
  if (
    rule.district &&
    (rule.level === "District" ||
      rule.level === "City" ||
      rule.level === "PIN code")
  ) {
    parts.push(rule.district);
  }
  if (
    rule.city &&
    rule.city !== rule.district &&
    (rule.level === "City" || rule.level === "PIN code")
  ) {
    parts.push(rule.city);
  }
  return parts.join(" > ");
};

const formatCoverage = (rule) => {
  if (rule.level === "Country") return "Entire country";
  if (rule.level === "State") return "Entire state";
  if (rule.level === "District") return "Entire district";
  if (rule.level === "City") return "Entire city";
  const count = rule.pincodes.length;
  return `${count} PIN ${count === 1 ? "code" : "codes"}`;
};

const AdvancePermissionModal = ({
  openModal,
  selectAssignProduct = [],
  onClose,
  onSetPermissionData,
  onGetProductWisePermission,
  userId,
}) => {
  const [activeProductIdx, setActiveProductIdx] = useState(0);
  const [productPermissions, setProductPermissions] = useState([]);

  // Master geo lists from API
  const [stateList, setStateList] = useState([]);
  const [districtList, setDistrictList] = useState([]);
  const [pincodeList, setPincodeList] = useState([]);

  // Add/Edit region builder state
  const [accessLevel, setAccessLevel] = useState("PIN code");
  const [country, setCountry] = useState("India");
  const [selectedState, setSelectedState] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedPincodes, setSelectedPincodes] = useState([]);
  const [pincodeSearch, setPincodeSearch] = useState("");
  const [showPinDropdown, setShowPinDropdown] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [regionSearch, setRegionSearch] = useState("");
  const [regionPage, setRegionPage] = useState(1);

  // Hydrate product permissions whenever modal opens or products/existing permissions change
  useEffect(() => {
    if (!openModal) return;

    const hydrated = selectAssignProduct.map((item) => {
      const existing = onGetProductWisePermission?.find(
        (p) => p.productId === item.value
      );

      if (existing) {
        return {
          productId: existing.productId,
          productName: existing.productName || item.label,
          permission: {
            update_P: !!existing.permission?.update_P,
            delete_P: !!existing.permission?.delete_P,
            edit_P: !!existing.permission?.edit_P,
            view_P: !!existing.permission?.view_P,
          },
          rules: parseRegionsToRules(existing.region),
        };
      }

      return {
        productId: item.value,
        productName: item.label,
        permission: {
          update_P: false,
          delete_P: false,
          edit_P: false,
          view_P: false,
        },
        rules: [],
      };
    });

    setProductPermissions(hydrated);
    setActiveProductIdx(0);
    setEditingRuleId(null);
    setRegionSearch("");
    setRegionPage(1);
  }, [openModal, selectAssignProduct, onGetProductWisePermission]);

  // Fetch initial state list when modal opens
  useEffect(() => {
    if (!openModal) return;
    let active = true;

    const fetchStates = async () => {
      try {
        const res = await axios.post(`${base_url}/pincode/filter-area`, {
          stateArray: [],
          districtArray: [],
        });
        if (!active) return;
        const states = res.data?.stateList || [];
        setStateList(states);
        if (states.length > 0) {
          setSelectedState((prev) => prev || states[0]);
        }
      } catch (err) {
        console.log("State fetch error:", err);
      }
    };

    fetchStates();
    return () => {
      active = false;
    };
  }, [openModal]);

  // Fetch districts when selectedState changes
  useEffect(() => {
    if (!openModal || !selectedState) {
      setDistrictList([]);
      return;
    }
    let active = true;

    const fetchDistricts = async () => {
      try {
        const res = await axios.post(`${base_url}/pincode/filter-area`, {
          stateArray: [selectedState],
          districtArray: [],
        });
        if (!active) return;
        const districts = res.data?.districtList || [];
        setDistrictList(districts);
      } catch (err) {
        console.log("District fetch error:", err);
      }
    };

    fetchDistricts();
    return () => {
      active = false;
    };
  }, [openModal, selectedState]);

  // Fetch pincodes when selectedDistrict changes
  useEffect(() => {
    if (!openModal || !selectedState || !selectedDistrict) {
      setPincodeList([]);
      return;
    }
    let active = true;

    const fetchPincodes = async () => {
      try {
        const res = await axios.post(`${base_url}/pincode/filter-area`, {
          stateArray: [selectedState],
          districtArray: [selectedDistrict],
        });
        if (!active) return;
        setPincodeList(res.data?.pincodeList || []);
      } catch (err) {
        console.log("Pincode fetch error:", err);
      }
    };

    fetchPincodes();
    return () => {
      active = false;
    };
  }, [openModal, selectedState, selectedDistrict]);

  const cityOptions = useMemo(() => {
    const cities = new Set();
    pincodeList.forEach((p) => {
      const c = p.cityName || p.city || p.taluka;
      if (c) cities.add(c);
    });
    if (cities.size === 0 && selectedDistrict) {
      cities.add(selectedDistrict);
    }
    return Array.from(cities);
  }, [pincodeList, selectedDistrict]);

  const availablePincodes = useMemo(() => {
    const query = pincodeSearch.trim().toLowerCase();
    const unique = Array.from(
      new Set(pincodeList.map((p) => String(p.pincode)).filter(Boolean))
    );
    return unique.filter((code) => !query || code.toLowerCase().includes(query));
  }, [pincodeList, pincodeSearch]);

  const safeIdx =
    activeProductIdx < productPermissions.length ? activeProductIdx : 0;
  const activeProduct = productPermissions[safeIdx];

  const filteredRules = useMemo(() => {
    const rules = activeProduct?.rules || [];
    const q = regionSearch.trim().toLowerCase();
    if (!q) return rules;
    return rules.filter(
      (r) =>
        formatBreadcrumb(r).toLowerCase().includes(q) ||
        r.level.toLowerCase().includes(q) ||
        r.pincodes.some((p) => p.toLowerCase().includes(q))
    );
  }, [activeProduct, regionSearch]);

  const PAGE_SIZE = 25;
  const totalRegionPages = Math.max(
    1,
    Math.ceil(filteredRules.length / PAGE_SIZE)
  );
  const currentRegionPage = Math.min(regionPage, totalRegionPages);
  const pagedRules = useMemo(() => {
    const start = (currentRegionPage - 1) * PAGE_SIZE;
    return filteredRules.slice(start, start + PAGE_SIZE);
  }, [filteredRules, currentRegionPage]);

  if (!openModal) return null;

  const handleTogglePerm = (permKey) => {
    setProductPermissions((prev) =>
      prev.map((prod, idx) =>
        idx === safeIdx
          ? {
              ...prod,
              permission: {
                ...prod.permission,
                [permKey]: !prod.permission[permKey],
              },
            }
          : prod
      )
    );
  };

  const resetBuilder = () => {
    setSelectedPincodes([]);
    setPincodeSearch("");
    setEditingRuleId(null);
    setShowPinDropdown(false);
  };

  const handleStateChange = (nextState) => {
    setSelectedState(nextState);
    setSelectedDistrict("");
    setSelectedCity("");
    setSelectedPincodes([]);
  };

  const handleDistrictChange = (nextDistrict) => {
    setSelectedDistrict(nextDistrict);
    setSelectedCity(nextDistrict);
    setSelectedPincodes([]);
  };

  const handleAddPincode = (code) => {
    const trimmed = String(code).trim();
    if (!trimmed) return;
    setSelectedPincodes((prev) =>
      prev.includes(trimmed) ? prev : [...prev, trimmed]
    );
    setPincodeSearch("");
  };

  const handleRemovePincode = (code) => {
    setSelectedPincodes((prev) => prev.filter((p) => p !== code));
  };

  const canAddRegion = (() => {
    if (!activeProduct) return false;
    if (accessLevel === "Country") return Boolean(country);
    if (accessLevel === "State") return Boolean(selectedState);
    if (accessLevel === "District")
      return Boolean(selectedState && selectedDistrict);
    if (accessLevel === "City")
      return Boolean(selectedState && selectedDistrict && selectedCity);
    if (accessLevel === "PIN code") {
      return Boolean(
        selectedState && selectedDistrict && selectedPincodes.length > 0
      );
    }
    return false;
  })();

  const handleAddOrUpdateRegion = () => {
    if (!canAddRegion) return;

    const newRule = {
      id: editingRuleId || makeRuleId(),
      level: accessLevel,
      country,
      state: accessLevel === "Country" ? "" : selectedState,
      district:
        accessLevel === "District" ||
        accessLevel === "City" ||
        accessLevel === "PIN code"
          ? selectedDistrict
          : "",
      city:
        accessLevel === "City" || accessLevel === "PIN code"
          ? selectedCity || selectedDistrict
          : "",
      pincodes: accessLevel === "PIN code" ? [...selectedPincodes] : [],
    };

    setProductPermissions((prev) =>
      prev.map((prod, idx) => {
        if (idx !== safeIdx) return prod;
        const nextRules = editingRuleId
          ? prod.rules.map((r) => (r.id === editingRuleId ? newRule : r))
          : [...prod.rules, newRule];
        return { ...prod, rules: nextRules };
      })
    );

    resetBuilder();
  };

  const handleEditRule = (rule) => {
    setEditingRuleId(rule.id);
    setAccessLevel(rule.level);
    setCountry(rule.country || "India");
    setSelectedState(rule.state || "");
    setSelectedDistrict(rule.district || "");
    setSelectedCity(rule.city || rule.district || "");
    setSelectedPincodes(rule.pincodes || []);
  };

  const handleDeleteRule = (ruleId) => {
    setProductPermissions((prev) =>
      prev.map((prod, idx) =>
        idx === safeIdx
          ? { ...prod, rules: prod.rules.filter((r) => r.id !== ruleId) }
          : prod
      )
    );
    if (editingRuleId === ruleId) resetBuilder();
  };

  const handleSaveData = () => {
    const serialized = productPermissions.map((prod) => ({
      productId: prod.productId,
      productName: prod.productName,
      permission: prod.permission,
      region: compileRulesToRegions(prod.rules, stateList),
    }));
    onSetPermissionData(serialized);
    onClose();
  };

  const helperText = (() => {
    if (accessLevel === "Country") {
      return `Entire ${country} coverage will be granted.`;
    }
    if (accessLevel === "State") {
      return selectedState
        ? `All districts and PIN codes in ${selectedState} will be added.`
        : "Select a state to assign state-wide access.";
    }
    if (accessLevel === "District") {
      return selectedDistrict
        ? `Entire ${selectedDistrict} district coverage will be added.`
        : "Select a state and district to assign district-wide access.";
    }
    if (accessLevel === "City") {
      return selectedCity
        ? `All PIN codes in ${selectedCity} city will be added.`
        : "Select a city to assign city-wide access.";
    }
    const count = selectedPincodes.length;
    if (count === 0) {
      return "Search and select one or more PIN codes to add.";
    }
    return `Only ${count === 1 ? "this 1 PIN code" : `these ${count} PIN codes`} in ${selectedCity || selectedDistrict || "selected area"} will be added.`;
  })();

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
            <h2 className={styles.title}>Advanced Permissions</h2>
            {userId && (
              <>
                <span className={styles.headerDivider} />
                <span className={styles.userIdPill}>User ID: {userId}</span>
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
              {productPermissions.map((prod, idx) => {
                const count = prod.rules.length;
                const isActive = idx === safeIdx;
                return (
                  <button
                    key={prod.productId || prod.productName}
                    type="button"
                    className={`${styles.productItem} ${
                      isActive ? styles.productItemActive : ""
                    }`}
                    onClick={() => {
                      setActiveProductIdx(idx);
                      setRegionSearch("");
                      setRegionPage(1);
                      resetBuilder();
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
                        {count === 0
                          ? "No access"
                          : `${count} ${count === 1 ? "region" : "regions"}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Configuration Panel */}
          <main className={styles.mainPanel}>
            {!activeProduct ? (
              <div className={styles.emptyProducts}>
                Please select at least one product in the Assign Product field
                to configure advanced permissions.
              </div>
            ) : (
              <>
                <h3 className={styles.panelHeading}>
                  {activeProduct.productName} permissions
                </h3>

                {/* Action Checkboxes */}
                <div className={styles.permRow}>
                  <label className={styles.permCheckLabel}>
                    <input
                      type="checkbox"
                      checked={!!activeProduct.permission.view_P}
                      onChange={() => handleTogglePerm("view_P")}
                    />
                    View
                  </label>
                  <label className={styles.permCheckLabel}>
                    <input
                      type="checkbox"
                      checked={!!activeProduct.permission.edit_P}
                      onChange={() => handleTogglePerm("edit_P")}
                    />
                    Edit
                  </label>
                  <label className={styles.permCheckLabel}>
                    <input
                      type="checkbox"
                      checked={!!activeProduct.permission.update_P}
                      onChange={() => handleTogglePerm("update_P")}
                    />
                    Update
                  </label>
                </div>

                {/* Add Region Card */}
                <section className={styles.addRegionCard}>
                  <div className={styles.cardTitleRow}>
                    <div className={styles.cardTitleLeft}>
                      <span className={styles.pinIconBadge}>
                        <MdOutlineLocationOn />
                      </span>
                      <span>
                        {editingRuleId ? "Edit region" : "Add region"}
                      </span>
                    </div>
                    {editingRuleId && (
                      <span className={styles.editingBadge}>Editing row</span>
                    )}
                  </div>

                  {/* Access Level Pills */}
                  <div className={styles.accessLevelRow}>
                    <span className={styles.accessLevelLabel}>
                      Access level
                    </span>
                    <div className={styles.segmentedGroup}>
                      {ACCESS_LEVELS.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          className={`${styles.segmentBtn} ${
                            accessLevel === lvl ? styles.segmentBtnActive : ""
                          }`}
                          onClick={() => setAccessLevel(lvl)}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cascading Geography Dropdowns */}
                  <div className={styles.geoGrid}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel}>Country</label>
                      <select
                        className={styles.selectInput}
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    {accessLevel !== "Country" && (
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>State</label>
                        <select
                          className={styles.selectInput}
                          value={selectedState}
                          onChange={(e) => handleStateChange(e.target.value)}
                        >
                          <option value="">Select state</option>
                          {stateList.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {(accessLevel === "District" ||
                      accessLevel === "City" ||
                      accessLevel === "PIN code") && (
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>District</label>
                        <select
                          className={styles.selectInput}
                          value={selectedDistrict}
                          onChange={(e) => handleDistrictChange(e.target.value)}
                          disabled={!selectedState}
                        >
                          <option value="">Select district</option>
                          {districtList.map((dist) => (
                            <option key={dist} value={dist}>
                              {dist}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {(accessLevel === "City" || accessLevel === "PIN code") && (
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>City</label>
                        <select
                          className={styles.selectInput}
                          value={selectedCity}
                          onChange={(e) => setSelectedCity(e.target.value)}
                          disabled={!selectedDistrict}
                        >
                          <option value="">Select city</option>
                          {cityOptions.map((city) => (
                            <option key={city} value={city}>
                              {city}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* PIN Code Multi-select Chips */}
                  {accessLevel === "PIN code" && (
                    <div className={styles.pincodeRow}>
                      <label className={styles.fieldLabel}>PIN codes</label>
                      <div className={styles.pincodeControls}>
                        <div className={styles.pincodeInputWrap}>
                          <div className={styles.pincodeBox}>
                            {selectedPincodes.map((code) => (
                              <span key={code} className={styles.pinChip}>
                                {code}
                                <button
                                  type="button"
                                  className={styles.pinChipRemove}
                                  onClick={() => handleRemovePincode(code)}
                                  aria-label={`Remove ${code}`}
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                            <div className={styles.pinSearchWrap}>
                              <MdSearch className={styles.pinSearchIcon} />
                              <input
                                type="text"
                                className={styles.pinSearchInput}
                                placeholder="Search PIN codes"
                                value={pincodeSearch}
                                onFocus={() => setShowPinDropdown(true)}
                                onBlur={() =>
                                  setTimeout(() => setShowPinDropdown(false), 160)
                                }
                                onChange={(e) => {
                                  setPincodeSearch(e.target.value);
                                  setShowPinDropdown(true);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && pincodeSearch.trim()) {
                                    e.preventDefault();
                                    handleAddPincode(pincodeSearch);
                                  }
                                }}
                              />
                            </div>
                          </div>

                          {showPinDropdown && availablePincodes.length > 0 && (
                            <div className={styles.pinDropdown}>
                              {availablePincodes.slice(0, 40).map((code) => {
                                const isPicked = selectedPincodes.includes(code);
                                return (
                                  <button
                                    key={code}
                                    type="button"
                                    className={`${styles.pinOption} ${
                                      isPicked ? styles.pinOptionSelected : ""
                                    }`}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      if (isPicked) {
                                        handleRemovePincode(code);
                                      } else {
                                        handleAddPincode(code);
                                      }
                                    }}
                                  >
                                    <span>{code}</span>
                                    <span>{isPicked ? "Added" : "+ Add"}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          className={styles.addRegionBtn}
                          disabled={!canAddRegion}
                          onClick={handleAddOrUpdateRegion}
                        >
                          <MdAdd />
                          {editingRuleId ? "Update region" : "Add region"}
                        </button>
                        {editingRuleId && (
                          <button
                            type="button"
                            className={styles.cancelEditBtn}
                            onClick={resetBuilder}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className={styles.cardFooterRow}>
                    <div className={styles.helperInfo}>
                      <MdOutlineInfo />
                      <span>{helperText}</span>
                    </div>
                    {accessLevel !== "PIN code" && (
                      <div className={styles.cardActions}>
                        {editingRuleId && (
                          <button
                            type="button"
                            className={styles.cancelEditBtn}
                            onClick={resetBuilder}
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          className={styles.addRegionBtn}
                          disabled={!canAddRegion}
                          onClick={handleAddOrUpdateRegion}
                        >
                          <MdAdd />
                          {editingRuleId ? "Update region" : "Add region"}
                        </button>
                      </div>
                    )}
                  </div>
                </section>

                {/* Assigned Regions Table */}
                <section className={styles.assignedSection}>
                  <div className={styles.assignedHeader}>
                    <div className={styles.assignedTitleGroup}>
                      <h4 className={styles.assignedTitle}>Assigned regions</h4>
                      <span className={styles.countBadge}>
                        {activeProduct.rules.length}
                      </span>
                    </div>
                    {activeProduct.rules.length > 5 && (
                      <div className={styles.regionSearchWrap}>
                        <MdSearch />
                        <input
                          type="text"
                          className={styles.regionSearchInput}
                          placeholder="Search assigned regions..."
                          value={regionSearch}
                          onChange={(e) => {
                            setRegionSearch(e.target.value);
                            setRegionPage(1);
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className={styles.tableWrap}>
                    {filteredRules.length === 0 ? (
                      <div className={styles.noRegionsMsg}>
                        {activeProduct.rules.length === 0
                          ? `No regions assigned for ${activeProduct.productName} yet.`
                          : "No assigned regions match your search."}
                      </div>
                    ) : (
                      <table className={styles.regionTable}>
                        <colgroup>
                          <col style={{ width: "48%" }} />
                          <col style={{ width: "16%" }} />
                          <col style={{ width: "20%" }} />
                          <col style={{ width: "16%" }} />
                        </colgroup>
                        <thead>
                          <tr>
                            <th>Location</th>
                            <th>Access level</th>
                            <th>Coverage</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pagedRules.map((rule) => (
                            <tr key={rule.id}>
                              <td className={styles.locationCell}>
                                {formatBreadcrumb(rule)}
                              </td>
                              <td>{rule.level}</td>
                              <td>{formatCoverage(rule)}</td>
                              <td>
                                <div className={styles.actionGroup}>
                                  <button
                                    type="button"
                                    className={styles.iconActionBtn}
                                    title="Edit region"
                                    onClick={() => handleEditRule(rule)}
                                  >
                                    <MdOutlineEdit />
                                  </button>
                                  <button
                                    type="button"
                                    className={`${styles.iconActionBtn} ${styles.iconDeleteBtn}`}
                                    title="Remove region"
                                    onClick={() => handleDeleteRule(rule.id)}
                                  >
                                    <MdOutlineDelete />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {filteredRules.length > PAGE_SIZE && (
                    <div className={styles.tablePagination}>
                      <span>
                        Showing {(currentRegionPage - 1) * PAGE_SIZE + 1}–
                        {Math.min(
                          currentRegionPage * PAGE_SIZE,
                          filteredRules.length
                        )}{" "}
                        of {filteredRules.length}
                      </span>
                      <div className={styles.pageBtnGroup}>
                        <button
                          type="button"
                          className={styles.pageBtn}
                          disabled={currentRegionPage <= 1}
                          onClick={() =>
                            setRegionPage((p) => Math.max(1, p - 1))
                          }
                        >
                          Prev
                        </button>
                        <span>
                          Page {currentRegionPage} / {totalRegionPages}
                        </span>
                        <button
                          type="button"
                          className={styles.pageBtn}
                          disabled={currentRegionPage >= totalRegionPages}
                          onClick={() =>
                            setRegionPage((p) =>
                              Math.min(totalRegionPages, p + 1)
                            )
                          }
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              </>
            )}
          </main>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <div className={styles.footerNote}>
            <MdOutlineVerifiedUser className={styles.footerNoteIcon} />
            <span>Unassigned regions have no access.</span>
          </div>
          <div className={styles.footerActions}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={handleSaveData}
            >
              Save permissions
            </button>
          </div>
        </div>
      </div>
    </div>,
    portalRoot
  );
};

export default AdvancePermissionModal;

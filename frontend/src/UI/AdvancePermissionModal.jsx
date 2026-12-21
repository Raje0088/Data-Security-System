import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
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
import {
  bulkAssignPermissions,
  deletePermission,
  getCities,
  getCountries,
  getCountryRules,
  getDistricts,
  getPincodes,
  getStates,
  listPermissions,
  updatePermission,
} from "../api/permissionApi";
import styles from "./AdvancePermissionModal.module.css";

const DEFAULT_ACTIONS = {
  view: false,
  create: false,
  editInfo: false,
  update: false,
  delete: false,
};

const ACTION_FIELDS = [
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

const makeDraftId = () =>
  `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const getProductIcon = (name = "") => {
  const lower = name.toLowerCase();
  if (lower.includes("barcode")) return <MdOutlineQrCode2 />;
  if (lower.includes("web")) return <MdOutlineLanguage />;
  if (lower.includes("opto")) return <MdOutlineVisibility />;
  return <MdOutlineInventory2 />;
};

const formatActionsSummary = (actions = {}) => {
  const enabled = ACTION_FIELDS.filter((f) => Boolean(actions[f.key])).map(
    (f) => f.label
  );
  return enabled.length > 0 ? enabled.join(", ") : "None";
};

const AdvancePermissionModal = ({
  openModal,
  selectAssignProduct = [],
  onClose,
  onSetPermissionData,
  userId,
}) => {
  const [activeProductIdx, setActiveProductIdx] = useState(0);
  const [productPermissions, setProductPermissions] = useState([]);

  // Country rule engine & normalized geo options ({ id, name }[])
  const [countryRules, setCountryRules] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [cities, setCities] = useState([]);
  const [pincodes, setPincodes] = useState([]);

  // Add/Edit builder state
  const [selectedCountryId, setSelectedCountryId] = useState("");
  const [accessLevel, setAccessLevel] = useState("pincode");
  const [selectedStateId, setSelectedStateId] = useState("");
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [selectedCityId, setSelectedCityId] = useState("");
  // Multi-select items for the active target level (state, district, city, or pincode)
  const [selectedTargetItems, setSelectedTargetItems] = useState([]);
  const [targetSearch, setTargetSearch] = useState("");
  const [showTargetDropdown, setShowTargetDropdown] = useState(false);

  // Edit single saved/draft row (reuses top checkboxes + region picker)
  const [editingRuleId, setEditingRuleId] = useState(null);

  // Table search/pagination + status
  const [regionSearch, setRegionSearch] = useState("");
  const [regionPage, setRegionPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  // Overlap warning modal state
  const [overlapPrompt, setOverlapPrompt] = useState(null);
  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Active country hierarchy from countryRuleEngines
  const activeRule = useMemo(
    () => countryRules.find((r) => r.countryId === selectedCountryId) || null,
    [countryRules, selectedCountryId]
  );

  const hierarchyLevels = useMemo(() => {
    if (!activeRule?.hierarchy?.length) {
      return Object.keys(LEVEL_LABELS).map((level, order) => ({
        level,
        label: LEVEL_LABELS[level],
        order,
      }));
    }
    return [...activeRule.hierarchy].sort((a, b) => a.order - b.order);
  }, [activeRule]);

  const levelOrder = useMemo(
    () => hierarchyLevels.map((h) => h.level),
    [hierarchyLevels]
  );

  const levelLabelMap = useMemo(() => {
    const map = { ...LEVEL_LABELS };
    hierarchyLevels.forEach((h) => {
      map[h.level] = h.label;
    });
    return map;
  }, [hierarchyLevels]);

  const isLevelVisible = (level) => {
    const targetIdx = levelOrder.indexOf(accessLevel);
    const currentIdx = levelOrder.indexOf(level);
    return currentIdx !== -1 && targetIdx >= currentIdx;
  };

  // Keep accessLevel valid when switching countries (e.g., IN -> AE skips district/city)
  useEffect(() => {
    if (!levelOrder.includes(accessLevel) && levelOrder.length > 0) {
      setAccessLevel(levelOrder[levelOrder.length - 1]);
    }
  }, [levelOrder, accessLevel]);

  // Hydrate countries, rules, and existing saved permissions on modal open
  useEffect(() => {
    if (!openModal) return;
    let active = true;

    const hydrate = async () => {
      setIsLoading(true);
      setErrorMsg("");
      setStatusMsg("");
      setOverlapPrompt(null);
      setDeleteTarget(null);

      // Immediately show selected products in the sidebar even while APIs load (or if an API fails)
      const initialProducts = selectAssignProduct.map((item) => ({
        productId: item.value,
        productName: item.label,
        defaultActions: { ...DEFAULT_ACTIONS, view: true },
        rules: [],
      }));
      setProductPermissions(initialProducts);
      setActiveProductIdx(0);
      setEditingRuleId(null);
      setRegionSearch("");
      setRegionPage(1);

      try {
        const [rulesData, countriesData] = await Promise.all([
          getCountryRules(),
          getCountries(),
        ]);

        // Load existing saved permissions safely — if the user isn't saved in DB yet (404),
        // treat existing permissions as empty so selected products & geo dropdowns still load.
        let existingPerms = [];
        if (userId) {
          try {
            existingPerms = await listPermissions({ userId });
          } catch (permErr) {
            if (permErr.response?.status !== 404) {
              throw permErr;
            }
          }
        }

        if (!active) return;

        setCountryRules(rulesData);
        setCountries(countriesData);

        const defaultCountry =
          countriesData.find((c) => c.name?.toUpperCase() === "INDIA") ||
          countriesData[0];
        if (defaultCountry) {
          setSelectedCountryId((prev) => prev || defaultCountry.id);
        }

        const hydratedProducts = selectAssignProduct.map((item) => {
          const prodRows = existingPerms.filter(
            (p) => p.productId === item.value
          );
          const mappedRules = prodRows.map((row) => ({
            id: row.id,
            isDraft: false,
            regionType: row.regionType,
            regionId: row.regionId,
            regionName: row.regionPath || row.regionName || row.regionId,
            pathIds: row.pathIds || [],
            actions: { ...DEFAULT_ACTIONS, ...(row.actions || {}) },
          }));

          const defaultActions =
            mappedRules.length > 0
              ? { ...mappedRules[0].actions }
              : { ...DEFAULT_ACTIONS, view: true };

          return {
            productId: item.value,
            productName: item.label,
            defaultActions,
            rules: mappedRules,
          };
        });

        setProductPermissions(hydratedProducts);
      } catch (err) {
        if (!active) return;
        setErrorMsg(
          err.response?.data?.message ||
            err.message ||
            "Failed to load permission settings."
        );
      } finally {
        if (active) setIsLoading(false);
      }
    };

    hydrate();
    return () => {
      active = false;
    };
  }, [openModal, selectAssignProduct, userId]);

  // Cascading geo fetches
  useEffect(() => {
    if (!openModal || !selectedCountryId) {
      setStates([]);
      return;
    }
    let active = true;
    getStates(selectedCountryId)
      .then((data) => {
        if (active) setStates(data);
      })
      .catch(() => {
        if (active) setStates([]);
      });
    return () => {
      active = false;
    };
  }, [openModal, selectedCountryId]);

  useEffect(() => {
    if (!openModal || !selectedStateId) {
      setDistricts([]);
      return;
    }
    let active = true;
    getDistricts(selectedStateId)
      .then((data) => {
        if (active) setDistricts(data);
      })
      .catch(() => {
        if (active) setDistricts([]);
      });
    return () => {
      active = false;
    };
  }, [openModal, selectedStateId]);

  useEffect(() => {
    if (!openModal || !selectedDistrictId) {
      setCities([]);
      return;
    }
    let active = true;
    getCities(selectedDistrictId)
      .then((data) => {
        if (active) setCities(data);
      })
      .catch(() => {
        if (active) setCities([]);
      });
    return () => {
      active = false;
    };
  }, [openModal, selectedDistrictId]);

  useEffect(() => {
    if (!openModal || !selectedCityId) {
      setPincodes([]);
      return;
    }
    let active = true;
    getPincodes(selectedCityId)
      .then((data) => {
        if (active) setPincodes(data);
      })
      .catch(() => {
        if (active) setPincodes([]);
      });
    return () => {
      active = false;
    };
  }, [openModal, selectedCityId]);

  const targetConfig = useMemo(() => {
    if (accessLevel === "state") {
      return {
        items: states,
        enabled: Boolean(selectedCountryId),
        label: levelLabelMap.state,
        disabledPlaceholder: "Select country first",
      };
    }
    if (accessLevel === "district") {
      return {
        items: districts,
        enabled: Boolean(selectedStateId),
        label: levelLabelMap.district,
        disabledPlaceholder: `Select ${levelLabelMap.state} first`,
      };
    }
    if (accessLevel === "city") {
      return {
        items: cities,
        enabled: Boolean(selectedDistrictId),
        label: levelLabelMap.city,
        disabledPlaceholder: `Select ${levelLabelMap.district} first`,
      };
    }
    if (accessLevel === "pincode") {
      return {
        items: pincodes,
        enabled: Boolean(selectedCityId),
        label: levelLabelMap.pincode,
        disabledPlaceholder: "Select parent location first",
      };
    }
    return null;
  }, [
    accessLevel,
    states,
    districts,
    cities,
    pincodes,
    selectedCountryId,
    selectedStateId,
    selectedDistrictId,
    selectedCityId,
    levelLabelMap,
  ]);

  const availableTargetOptions = useMemo(() => {
    if (!targetConfig) return [];
    const query = targetSearch.trim().toLowerCase();
    return targetConfig.items.filter(
      (item) => !query || String(item.name).toLowerCase().includes(query)
    );
  }, [targetConfig, targetSearch]);

  const safeIdx =
    activeProductIdx < productPermissions.length ? activeProductIdx : 0;
  const activeProduct = productPermissions[safeIdx];

  const editingRule = useMemo(
    () => activeProduct?.rules?.find((r) => r.id === editingRuleId) || null,
    [activeProduct, editingRuleId]
  );

  const filteredRules = useMemo(() => {
    const rules = activeProduct?.rules || [];
    const q = regionSearch.trim().toLowerCase();
    if (!q) return rules;
    return rules.filter(
      (r) =>
        String(r.regionName || "").toLowerCase().includes(q) ||
        String(r.regionType || "").toLowerCase().includes(q)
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

  const findName = (list, id) => list.find((x) => x.id === id)?.name || "";

  const resetBuilder = () => {
    setSelectedTargetItems([]);
    setTargetSearch("");
    setEditingRuleId(null);
    setShowTargetDropdown(false);
  };

  const handleAccessLevelChange = (nextLevel) => {
    setAccessLevel(nextLevel);
    setSelectedTargetItems([]);
    setTargetSearch("");
    setShowTargetDropdown(false);
  };

  const handleCountryChange = (nextCountryId) => {
    setSelectedCountryId(nextCountryId);
    setSelectedStateId("");
    setSelectedDistrictId("");
    setSelectedCityId("");
    setSelectedTargetItems([]);
  };

  const handleStateChange = (nextStateId) => {
    setSelectedStateId(nextStateId);
    setSelectedDistrictId("");
    setSelectedCityId("");
    setSelectedTargetItems([]);
  };

  const handleDistrictChange = (nextDistrictId) => {
    setSelectedDistrictId(nextDistrictId);
    setSelectedCityId("");
    setSelectedTargetItems([]);
  };

  const handleCityChange = (nextCityId) => {
    setSelectedCityId(nextCityId);
    setSelectedTargetItems([]);
  };

  const handleTogglePerm = (permKey) => {
    setProductPermissions((prev) =>
      prev.map((prod, idx) =>
        idx === safeIdx
          ? {
              ...prod,
              defaultActions: {
                ...prod.defaultActions,
                [permKey]: !prod.defaultActions[permKey],
              },
            }
          : prod
      )
    );
  };

  const handleToggleTargetItem = (item) => {
    setSelectedTargetItems((prev) => {
      const exists = prev.some((x) => x.id === item.id);
      return exists ? prev.filter((x) => x.id !== item.id) : [...prev, item];
    });
    setTargetSearch("");
  };

  const buildPathIds = (targetLevel, targetItemId = null) => {
    const path = [];
    for (const lvl of levelOrder) {
      if (lvl === targetLevel && targetItemId) {
        path.push(targetItemId);
        break;
      }
      if (lvl === "country" && selectedCountryId) path.push(selectedCountryId);
      if (lvl === "state" && selectedStateId) path.push(selectedStateId);
      if (lvl === "district" && selectedDistrictId) path.push(selectedDistrictId);
      if (lvl === "city" && selectedCityId) path.push(selectedCityId);
      if (lvl === targetLevel) break;
    }
    return path;
  };

  const canAddRegion = (() => {
    if (!activeProduct || !selectedCountryId) return false;
    if (accessLevel === "country") return true;
    return selectedTargetItems.length > 0;
  })();

  const handleAddRegion = async () => {
    if (!activeProduct) return;
    setErrorMsg("");
    setStatusMsg("");

    // If editing an existing saved/draft row, update its region AND actions
    if (editingRuleId) {
      const targetRule = activeProduct.rules.find((r) => r.id === editingRuleId);
      if (!targetRule) {
        resetBuilder();
        return;
      }

      const actionsCopy = { ...activeProduct.defaultActions };
      const targetItem =
        accessLevel === "country"
          ? { id: selectedCountryId, name: findName(countries, selectedCountryId) }
          : selectedTargetItems[0];

      // Any additional selected items beyond the first are staged as new draft rows
      const extraDraftItems =
        accessLevel !== "country" && selectedTargetItems.length > 1
          ? selectedTargetItems.slice(1).map((item) => ({
              id: makeDraftId(),
              isDraft: true,
              regionType: accessLevel,
              regionId: item.id,
              regionName: item.name || item.id,
              pathIds: buildPathIds(accessLevel, item.id),
              actions: actionsCopy,
            }))
          : [];

      const nextRegionType = targetItem ? accessLevel : targetRule.regionType;
      const nextRegionId = targetItem ? targetItem.id : targetRule.regionId;
      const nextPathIds = targetItem
        ? buildPathIds(accessLevel, accessLevel === "country" ? null : targetItem.id)
        : targetRule.pathIds;
      const nextRegionName = targetItem
        ? targetItem.name || targetItem.id
        : targetRule.regionName;

      if (!targetRule.isDraft) {
        try {
          setIsSaving(true);
          const updated = await updatePermission(targetRule.id, {
            regionType: nextRegionType,
            regionId: nextRegionId,
            pathIds: nextPathIds,
            actions: actionsCopy,
          });
          setProductPermissions((prev) =>
            prev.map((prod, idx) => {
              if (idx !== safeIdx) return prod;
              const updatedRules = prod.rules.map((r) =>
                r.id === targetRule.id
                  ? {
                      ...r,
                      regionType: updated.regionType,
                      regionId: updated.regionId,
                      regionName: updated.regionPath || updated.regionName || nextRegionName,
                      pathIds: updated.pathIds,
                      actions: { ...DEFAULT_ACTIONS, ...updated.actions },
                    }
                  : r
              );
              const existingIds = new Set(updatedRules.map((r) => r.regionId));
              const uniqueExtras = extraDraftItems.filter(
                (d) => !existingIds.has(d.regionId)
              );
              return { ...prod, rules: [...updatedRules, ...uniqueExtras] };
            })
          );
          setStatusMsg(
            extraDraftItems.length > 0
              ? `Updated ${updated.regionName || nextRegionName} and added ${extraDraftItems.length} draft region(s).`
              : `Updated ${updated.regionName || nextRegionName}.`
          );
        } catch (err) {
          setErrorMsg(
            err.response?.data?.message || "Failed to update permission."
          );
          return;
        } finally {
          setIsSaving(false);
        }
      } else {
        setProductPermissions((prev) =>
          prev.map((prod, idx) => {
            if (idx !== safeIdx) return prod;
            const updatedRules = prod.rules.map((r) =>
              r.id === targetRule.id
                ? {
                    ...r,
                    regionType: nextRegionType,
                    regionId: nextRegionId,
                    regionName: nextRegionName,
                    pathIds: nextPathIds,
                    actions: actionsCopy,
                  }
                : r
            );
            const existingIds = new Set(updatedRules.map((r) => r.regionId));
            const uniqueExtras = extraDraftItems.filter(
              (d) => !existingIds.has(d.regionId)
            );
            return { ...prod, rules: [...updatedRules, ...uniqueExtras] };
          })
        );
        setStatusMsg(
          extraDraftItems.length > 0
            ? `Updated draft ${nextRegionName} and added ${extraDraftItems.length} draft region(s).`
            : `Updated draft ${nextRegionName}.`
        );
      }

      resetBuilder();
      return;
    }

    if (!canAddRegion) return;

    const actionsCopy = { ...activeProduct.defaultActions };
    let newDrafts = [];

    if (accessLevel === "country") {
      newDrafts = [
        {
          id: makeDraftId(),
          isDraft: true,
          regionType: "country",
          regionId: selectedCountryId,
          regionName: findName(countries, selectedCountryId) || selectedCountryId,
          pathIds: buildPathIds("country"),
          actions: actionsCopy,
        },
      ];
    } else {
      const parentLabel =
        accessLevel === "pincode"
          ? findName(cities, selectedCityId) || findName(states, selectedStateId)
          : accessLevel === "city"
          ? findName(districts, selectedDistrictId)
          : accessLevel === "district"
          ? findName(states, selectedStateId)
          : "";

      newDrafts = selectedTargetItems.map((item) => ({
        id: makeDraftId(),
        isDraft: true,
        regionType: accessLevel,
        regionId: item.id,
        regionName: parentLabel ? `${item.name} (${parentLabel})` : item.name,
        pathIds: buildPathIds(accessLevel, item.id),
        actions: actionsCopy,
      }));
    }

    setProductPermissions((prev) =>
      prev.map((prod, idx) => {
        if (idx !== safeIdx) return prod;
        const existingRegionIds = new Set(prod.rules.map((r) => r.regionId));
        const uniqueDrafts = newDrafts.filter(
          (d) => !existingRegionIds.has(d.regionId)
        );
        return { ...prod, rules: [...prod.rules, ...uniqueDrafts] };
      })
    );

    resetBuilder();
  };

  const handleEditRuleActions = (rule) => {
    setErrorMsg("");
    setStatusMsg("");
    setEditingRuleId(rule.id);

    // Sync top checkboxes with the row being edited
    setProductPermissions((prev) =>
      prev.map((prod, idx) =>
        idx === safeIdx
          ? { ...prod, defaultActions: { ...DEFAULT_ACTIONS, ...rule.actions } }
          : prod
      )
    );

    // Pre-fill region dropdowns from the row's pathIds
    const path = Array.isArray(rule.pathIds) ? rule.pathIds : [];
    const ruleCountryId = path[0] || selectedCountryId;
    const ruleCountryEntry = countryRules.find((r) => r.countryId === ruleCountryId);
    const levels = ruleCountryEntry?.hierarchy?.length
      ? [...ruleCountryEntry.hierarchy].sort((a, b) => a.order - b.order).map((h) => h.level)
      : levelOrder;

    setSelectedCountryId(ruleCountryId || "");
    setAccessLevel(rule.regionType || levels[levels.length - 1]);

    const levelIdMap = {};
    levels.forEach((lvl, i) => {
      if (path[i]) levelIdMap[lvl] = path[i];
    });

    setSelectedStateId(rule.regionType !== "state" ? levelIdMap.state || "" : "");
    setSelectedDistrictId(
      rule.regionType !== "district" ? levelIdMap.district || "" : ""
    );
    setSelectedCityId(rule.regionType !== "city" ? levelIdMap.city || "" : "");

    if (rule.regionType !== "country" && rule.regionId) {
      setSelectedTargetItems([
        { id: rule.regionId, name: rule.regionName || rule.regionId },
      ]);
    } else {
      setSelectedTargetItems([]);
    }
  };

  const handleDeleteRule = (rule) => {
    setErrorMsg("");
    setStatusMsg("");
    setDeleteTarget(rule);
  };

  const confirmDeleteRule = async () => {
    const rule = deleteTarget;
    if (!rule) return;

    setErrorMsg("");
    setStatusMsg("");

    if (!rule.isDraft) {
      try {
        setIsSaving(true);
        await deletePermission(rule.id);
      } catch (err) {
        setErrorMsg(
          err.response?.data?.message || "Failed to delete permission."
        );
        setDeleteTarget(null);
        return;
      } finally {
        setIsSaving(false);
      }
    }

    setProductPermissions((prev) =>
      prev.map((prod, idx) =>
        idx === safeIdx
          ? { ...prod, rules: prod.rules.filter((r) => r.id !== rule.id) }
          : prod
      )
    );
    if (editingRuleId === rule.id) resetBuilder();
    setStatusMsg(
      rule.isDraft
        ? `Removed draft ${rule.regionName}.`
        : `Deleted ${rule.regionName}.`
    );
    setDeleteTarget(null);
  };

  const executeBulkSave = async (allowOverlap = false) => {
    setIsSaving(true);
    setErrorMsg("");
    setStatusMsg("");

    // New user creation (no userId yet): pass draft rules back to parent
    if (!userId) {
      const draftsByProduct = productPermissions.map((prod) => ({
        productId: prod.productId,
        productName: prod.productName,
        actions: prod.defaultActions,
        items: prod.rules.map((r) => ({
          regionType: r.regionType,
          regionId: r.regionId,
          pathIds: r.pathIds,
          actions: r.actions,
        })),
      }));
      onSetPermissionData?.(draftsByProduct);
      setIsSaving(false);
      onClose();
      return;
    }

    const productsWithDrafts = productPermissions.filter((prod) =>
      prod.rules.some((r) => r.isDraft)
    );

    if (productsWithDrafts.length === 0) {
      setIsSaving(false);
      onClose();
      return;
    }

    try {
      const savedByProduct = {};
      for (const prod of productsWithDrafts) {
        const draftItems = prod.rules
          .filter((r) => r.isDraft)
          .map((r) => ({
            regionType: r.regionType,
            regionId: r.regionId,
            pathIds: r.pathIds,
            actions: r.actions,
          }));

        const data = await bulkAssignPermissions({
          userId,
          productId: prod.productId,
          items: draftItems,
          allowOverlap,
        });
        savedByProduct[prod.productId] = data?.permissions || [];
      }

      setOverlapPrompt(null);
      setStatusMsg("Region permissions saved successfully.");
      onSetPermissionData?.(savedByProduct);
      onClose();
    } catch (err) {
      if (err.response?.status === 409) {
        const overlaps = err.response?.data?.error?.details?.overlaps || [];
        setOverlapPrompt({
          message:
            err.response?.data?.message ||
            "Some regions overlap with existing assignment(s).",
          overlaps,
        });
        return;
      }
      setErrorMsg(
        err.response?.data?.message || "Failed to save region permissions."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const totalDraftCount = productPermissions.reduce(
    (sum, prod) => sum + prod.rules.filter((r) => r.isDraft).length,
    0
  );

  const helperText = editingRuleId
    ? "Change the region or top checkboxes, then click 'Update region'."
    : `Staged regions use the checked actions above. Click 'Save permissions' to persist${
        totalDraftCount > 0 ? ` (${totalDraftCount} unsaved)` : ""
      }.`;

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
              <div className={styles.emptyProducts}>Loading permissions...</div>
            ) : !activeProduct ? (
              <div className={styles.emptyProducts}>
                Please select at least one product in the Assign Product field
                to configure advanced permissions.
              </div>
            ) : (
              <>
                <h3 className={styles.panelHeading}>
                  {activeProduct.productName} permissions
                </h3>

                {statusMsg && (
                  <div
                    style={{
                      background: "#ecfdf5",
                      color: "#047857",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "13px",
                      marginBottom: "10px",
                    }}
                  >
                    {statusMsg}
                  </div>
                )}

                {/* Action Checkboxes */}
                <div className={styles.permRow}>
                  {ACTION_FIELDS.map(({ key, label }) => (
                    <label key={key} className={styles.permCheckLabel}>
                      <input
                        type="checkbox"
                        checked={Boolean(activeProduct.defaultActions[key])}
                        onChange={() => handleTogglePerm(key)}
                      />
                      {label}
                    </label>
                  ))}
                </div>

                {/* Add Region Card */}
                <section className={styles.addRegionCard}>
                  <div className={styles.cardTitleRow}>
                    <div className={styles.cardTitleLeft}>
                      <span className={styles.pinIconBadge}>
                        <MdOutlineLocationOn />
                      </span>
                      <span>
                        {editingRule
                          ? `Edit region — ${editingRule.regionName} (${
                              levelLabelMap[editingRule.regionType] ||
                              editingRule.regionType
                            })`
                          : "Add region"}
                      </span>
                    </div>
                    {editingRuleId && (
                      <span className={styles.editingBadge}>Editing row</span>
                    )}
                  </div>

                  {/* Access Level Pills (driven by countryRuleEngines) */}
                  <>
                      <div className={styles.accessLevelRow}>
                        <span className={styles.accessLevelLabel}>
                          Access level
                        </span>
                        <div className={styles.segmentedGroup}>
                          {hierarchyLevels.map(({ level, label }) => (
                            <button
                              key={level}
                              type="button"
                              className={`${styles.segmentBtn} ${
                                accessLevel === level
                                  ? styles.segmentBtnActive
                                  : ""
                              }`}
                              onClick={() => handleAccessLevelChange(level)}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Cascading Parent Geography Dropdowns (single-select) */}
                      <div className={styles.geoGrid}>
                        <div className={styles.fieldGroup}>
                          <label className={styles.fieldLabel}>
                            {levelLabelMap.country}
                          </label>
                          <select
                            className={styles.selectInput}
                            value={selectedCountryId}
                            onChange={(e) => handleCountryChange(e.target.value)}
                          >
                            <option value="">Select country</option>
                            {countries.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {isLevelVisible("state") && accessLevel !== "state" && (
                          <div className={styles.fieldGroup}>
                            <label className={styles.fieldLabel}>
                              {levelLabelMap.state}
                            </label>
                            <select
                              className={styles.selectInput}
                              value={selectedStateId}
                              onChange={(e) => handleStateChange(e.target.value)}
                              disabled={!selectedCountryId}
                            >
                              <option value="">Select {levelLabelMap.state}</option>
                              {states.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {isLevelVisible("district") &&
                          accessLevel !== "district" && (
                            <div className={styles.fieldGroup}>
                              <label className={styles.fieldLabel}>
                                {levelLabelMap.district}
                              </label>
                              <select
                                className={styles.selectInput}
                                value={selectedDistrictId}
                                onChange={(e) =>
                                  handleDistrictChange(e.target.value)
                                }
                                disabled={!selectedStateId}
                              >
                                <option value="">
                                  Select {levelLabelMap.district}
                                </option>
                                {districts.map((dist) => (
                                  <option key={dist.id} value={dist.id}>
                                    {dist.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                        {isLevelVisible("city") && accessLevel !== "city" && (
                          <div className={styles.fieldGroup}>
                            <label className={styles.fieldLabel}>
                              {levelLabelMap.city}
                            </label>
                            <select
                              className={styles.selectInput}
                              value={selectedCityId}
                              onChange={(e) => handleCityChange(e.target.value)}
                              disabled={!selectedDistrictId}
                            >
                              <option value="">
                                Select {levelLabelMap.city}
                              </option>
                              {cities.map((city) => (
                                <option key={city.id} value={city.id}>
                                  {city.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {/* Multi-select Target Picker (State / District / City / Pincode) */}
                      {targetConfig && (
                        <div className={styles.pincodeRow}>
                          <label className={styles.fieldLabel}>
                            {targetConfig.label} (multi-select)
                          </label>
                          <div className={styles.pincodeControls}>
                            <div className={styles.pincodeInputWrap}>
                              <div className={styles.pincodeBox}>
                                {selectedTargetItems.map((item) => (
                                  <span key={item.id} className={styles.pinChip}>
                                    {item.name}
                                    <button
                                      type="button"
                                      className={styles.pinChipRemove}
                                      onClick={() => handleToggleTargetItem(item)}
                                      aria-label={`Remove ${item.name}`}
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
                                    placeholder={
                                      targetConfig.enabled
                                        ? `Search ${targetConfig.label.toLowerCase()}s`
                                        : targetConfig.disabledPlaceholder
                                    }
                                    disabled={!targetConfig.enabled}
                                    value={targetSearch}
                                    onFocus={() => setShowTargetDropdown(true)}
                                    onBlur={() =>
                                      setTimeout(
                                        () => setShowTargetDropdown(false),
                                        160
                                      )
                                    }
                                    onChange={(e) => {
                                      setTargetSearch(e.target.value);
                                      setShowTargetDropdown(true);
                                    }}
                                  />
                                </div>
                              </div>

                              {showTargetDropdown &&
                                availableTargetOptions.length > 0 && (
                                  <div className={styles.pinDropdown}>
                                    {availableTargetOptions
                                      .slice(0, 50)
                                      .map((item) => {
                                        const isPicked =
                                          selectedTargetItems.some(
                                            (x) => x.id === item.id
                                          );
                                        return (
                                          <button
                                            key={item.id}
                                            type="button"
                                            className={`${styles.pinOption} ${
                                              isPicked
                                                ? styles.pinOptionSelected
                                                : ""
                                            }`}
                                            onMouseDown={(e) => {
                                              e.preventDefault();
                                              handleToggleTargetItem(item);
                                            }}
                                          >
                                            <span>{item.name}</span>
                                            <span>
                                              {isPicked ? "Added" : "+ Add"}
                                            </span>
                                          </button>
                                        );
                                      })}
                                  </div>
                                )}
                            </div>

                            {!editingRuleId && (
                              <button
                                type="button"
                                className={styles.addRegionBtn}
                                disabled={!canAddRegion || isSaving}
                                onClick={handleAddRegion}
                              >
                                <MdAdd />
                                Add{" "}
                                {selectedTargetItems.length > 1
                                  ? `${selectedTargetItems.length} regions`
                                  : "region"}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                  </>

                  <div className={styles.cardFooterRow}>
                    <div className={styles.helperInfo}>
                      <MdOutlineInfo />
                      <span>{helperText}</span>
                    </div>
                    {(accessLevel === "country" || editingRuleId) && (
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
                          disabled={(!editingRuleId && !canAddRegion) || isSaving}
                          onClick={handleAddRegion}
                        >
                          {editingRuleId ? <MdOutlineEdit /> : <MdAdd />}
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
                          <col style={{ width: "36%" }} />
                          <col style={{ width: "16%" }} />
                          <col style={{ width: "32%" }} />
                          <col style={{ width: "16%" }} />
                        </colgroup>
                        <thead>
                          <tr>
                            <th>Region</th>
                            <th>Level</th>
                            <th>Permissions</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pagedRules.map((rule) => (
                            <tr key={rule.id}>
                              <td className={styles.locationCell}>
                                {rule.regionName}{" "}
                                {rule.isDraft && (
                                  <span
                                    style={{
                                      fontSize: "11px",
                                      color: "#d97706",
                                      marginLeft: "4px",
                                    }}
                                  >
                                    (draft)
                                  </span>
                                )}
                              </td>
                              <td>
                                {levelLabelMap[rule.regionType] ||
                                  rule.regionType}
                              </td>
                              <td>{formatActionsSummary(rule.actions)}</td>
                              <td>
                                <div className={styles.actionGroup}>
                                  <button
                                    type="button"
                                    className={styles.iconActionBtn}
                                    title="Edit actions"
                                    onClick={() => handleEditRuleActions(rule)}
                                  >
                                    <MdOutlineEdit />
                                  </button>
                                  <button
                                    type="button"
                                    className={`${styles.iconActionBtn} ${styles.iconDeleteBtn}`}
                                    title="Remove region"
                                    disabled={isSaving}
                                    onClick={() => handleDeleteRule(rule)}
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

        {/* Overlap Confirmation Popup */}
        {overlapPrompt && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(15, 23, 42, 0.5)",
              backdropFilter: "blur(2px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 20,
              padding: "20px",
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: "14px",
                maxWidth: "640px",
                width: "100%",
                boxShadow: "0 20px 50px rgba(15, 23, 42, 0.25)",
                border: "1px solid #e2e8f0",
                overflow: "hidden",
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  padding: "20px 24px 14px",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <span
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "#fef3c7",
                    color: "#d97706",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    flexShrink: 0,
                  }}
                >
                  <MdOutlineInfo />
                </span>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <h4
                      style={{
                        margin: 0,
                        fontSize: "16px",
                        fontWeight: 600,
                        color: "#0f172a",
                      }}
                    >
                      Region Already Assigned
                    </h4>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#b45309",
                        background: "#fef3c7",
                        padding: "2px 8px",
                        borderRadius: "999px",
                      }}
                    >
                      {overlapPrompt.overlaps.length}{" "}
                      {overlapPrompt.overlaps.length === 1
                        ? "conflict"
                        : "conflicts"}
                    </span>
                  </div>
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: "13px",
                      color: "#475569",
                      lineHeight: 1.45,
                    }}
                  >
                    {overlapPrompt.message}
                  </p>
                </div>
              </div>

              {/* Conflict Cards List */}
              <div
                style={{
                  padding: "16px 24px",
                  maxHeight: "280px",
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  background: "#f8fafc",
                }}
              >
                {overlapPrompt.overlaps.map((ov) => (
                  <div
                    key={ov.permissionId}
                    style={{
                      background: "#fff",
                      border: "1px solid #e2e8f0",
                      borderLeft: "3px solid #f59e0b",
                      borderRadius: "8px",
                      padding: "10px 14px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        flexWrap: "wrap",
                        marginBottom: "4px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          flexWrap: "wrap",
                        }}
                      >
                        <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>
                          {ov.userName}
                        </strong>
                        <span
                          style={{
                            fontSize: "11px",
                            color: "#475569",
                            background: "#f1f5f9",
                            padding: "2px 7px",
                            borderRadius: "6px",
                            textTransform: "capitalize",
                          }}
                        >
                          {ov.userUniqueId} · {ov.roleType}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#0f766e",
                          background: "#ccfbf1",
                          padding: "2px 8px",
                          borderRadius: "999px",
                          textTransform: "capitalize",
                        }}
                      >
                        {levelLabelMap[ov.regionType] || ov.regionType}
                      </span>
                    </div>
                    {(ov.regionPath || ov.regionName) && (
                      <div
                        style={{
                          fontSize: "12.5px",
                          color: "#334155",
                          wordBreak: "break-word",
                        }}
                      >
                        {ov.regionPath || ov.regionName}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  padding: "14px 24px",
                  borderTop: "1px solid #f1f5f9",
                  background: "#fff",
                }}
              >
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setOverlapPrompt(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  disabled={isSaving}
                  onClick={() => executeBulkSave(true)}
                >
                  {isSaving ? "Assigning..." : "Assign Anyway"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Popup */}
        {deleteTarget && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(15, 23, 42, 0.5)",
              backdropFilter: "blur(2px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 25,
              padding: "20px",
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: "14px",
                maxWidth: "520px",
                width: "100%",
                boxShadow: "0 20px 50px rgba(15, 23, 42, 0.25)",
                border: "1px solid #e2e8f0",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  padding: "20px 24px 16px",
                }}
              >
                <span
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "#fee2e2",
                    color: "#dc2626",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    flexShrink: 0,
                  }}
                >
                  <MdOutlineDelete />
                </span>
                <div style={{ flex: 1 }}>
                  <h4
                    style={{
                      margin: 0,
                      fontSize: "16px",
                      fontWeight: 600,
                      color: "#0f172a",
                    }}
                  >
                    Remove Region Permission
                  </h4>
                  <p
                    style={{
                      margin: "6px 0 12px",
                      fontSize: "13px",
                      color: "#475569",
                      lineHeight: 1.45,
                    }}
                  >
                    {deleteTarget.isDraft
                      ? "Remove this unsaved draft region from the list?"
                      : "This will permanently remove this region permission from the database."}
                  </p>
                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderLeft: "3px solid #ef4444",
                      borderRadius: "8px",
                      padding: "10px 14px",
                    }}
                  >
                    <span
                      style={{
                        display: "inline-block",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#0f766e",
                        background: "#ccfbf1",
                        padding: "2px 8px",
                        borderRadius: "999px",
                        marginBottom: "6px",
                        textTransform: "capitalize",
                      }}
                    >
                      {levelLabelMap[deleteTarget.regionType] ||
                        deleteTarget.regionType}
                    </span>
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 500,
                        color: "#0f172a",
                        wordBreak: "break-word",
                      }}
                    >
                      {deleteTarget.regionName}
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  padding: "14px 24px",
                  borderTop: "1px solid #f1f5f9",
                  background: "#fff",
                }}
              >
                <button
                  type="button"
                  className={styles.btnSecondary}
                  disabled={isSaving}
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={confirmDeleteRule}
                  style={{
                    background: "#dc2626",
                    color: "#fff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "8px 16px",
                    fontSize: "13.5px",
                    fontWeight: 600,
                    cursor: isSaving ? "not-allowed" : "pointer",
                    opacity: isSaving ? 0.7 : 1,
                  }}
                >
                  {isSaving ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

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
              disabled={isSaving}
              onClick={() => executeBulkSave(false)}
            >
              {isSaving ? "Saving..." : "Save permissions"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    portalRoot
  );
};

export default AdvancePermissionModal;

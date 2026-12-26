import React, { useEffect, useState, useContext, useMemo } from "react";
import styles from "./UserCreation.module.css";
import {
  IoPersonAddOutline,
  IoSearchOutline,
  IoLockClosedOutline,
  IoEyeOutline,
  IoEyeOffOutline,
  IoTrashOutline,
  IoCreateOutline,
  IoDocumentTextOutline,
  IoPeopleOutline,
  IoMailOutline,
  IoCallOutline,
  IoCloseOutline,
  IoOpenOutline,
  IoRefreshOutline,
  IoArrowForwardOutline,
} from "react-icons/io5";
import CustomSelect from "../CustomSelect";
import UserAssignTask from "../UserAssignTask";
import { AuthContext } from "../../context-api/AuthContext";
import MessagePortal from "../../UI/MessagePortal";
import AdvancePermissionModal from "../../UI/AdvancePermissionModal";
import ViewProductRegionsModal from "../../UI/ViewProductRegionsModal";
import {
  checkUserIdExistsApi,
  createUserApi,
  deactivateUserApi,
  getUserByIdApi,
  listActiveUsersApi,
  updateUserApi,
} from "../../api/userApi";
import apiClient from "../../api/apiClient";

const UserCreation = () => {
  const [uniqueUserIdGenerator, setUniqueUserIdGenerator] = useState("");
  const [openAdvancePerm, setOpenAdvancePerm] = useState(false);
  const [viewRegionsUser, setViewRegionsUser] = useState(null);

  const [formData, setFormData] = useState({
    uniqueUserId: "",
    name: "",
    email: "",
    roleName: "",
    division: [],
    mobile: "",
    assignProduct: [],
    create_P: false,
    update_P: false,
    delete_P: false,
    edit_P: false,
    view_P: false,
    uploadFile_P: false,
    download_P: false,
    userIdText: "",
    passwordText: "",
    confirmPasswordText: "",
    searchField: "",
  });
  const [roleNameOptions, setRoleNameOption] = useState([]);
  const [selectRolename, setSelectRolename] = useState(null); //
  const { userLoginId } = useContext(AuthContext);
  const [msg, setMsg] = useState(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const showMessage = (text, type = "info") => setMsg({ text, type });

  const isCurrentSuperadmin =
    String(userLoginId?.roleType || "").toLowerCase() === "superadmin";
  const canManageUsers =
    isCurrentSuperadmin || Boolean(userLoginId?.permission?.create_P);
  const canDeactivateUsers =
    isCurrentSuperadmin || Boolean(userLoginId?.permission?.delete_P);
  const [refresh, setRefresh] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [divsionOptions, setDivsionOptions] = useState([]);
  const [assignProductOptions, setAssignProductOptions] = useState([]);
  const [userDataList, setUserDataList] = useState([]);
  const [divisionIdxs, setDivisionIdxs] = useState([]); //this used for division ids for assignproduct
  const [searchByUserId, setSearchByUserId] = useState("");
  const [selectedDivisions, setSelectedDivisions] = useState([]);
  const [selectedAssignProducts, setSelectedAssignProducts] = useState([]);
  const [isModifing, setIsModifing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [userIdStatus, setUserIdStatus] = useState(null);

  const [showFormPopUp, setShowFormPopUp] = useState(false);
  const [permissionFormData, setPermissionFormData] = useState([]);

  //USING DEBOUNCING FOR USERID EXIST OR NOT
  useEffect(() => {
    if (!formData.userIdText) return setUserIdStatus(null);
    const fetchUserIdExist = async () => {
      try {
        const exists = await checkUserIdExistsApi(
          formData.userIdText,
          uniqueUserIdGenerator
        );
        setUserIdStatus(exists);
      } catch (err) {
        console.log("internal error", err);
      }
    };
    const debounce = setTimeout(() => {
      fetchUserIdExist();
    }, 400);

    return () => {
      clearTimeout(debounce);
    };
  }, [formData.userIdText]);

  //DIRECTLY FETCHING UNIQUE ID FOR NEW USER WHEN ROLENAME SELECTED
  useEffect(() => {
    if (!selectRolename) return;
    if (userLoginId?.userId)
      console.log("id", userLoginId?.userId, selectRolename);
    const fetch = async () => {
      const result = await apiClient.post("/utils/send-user-id", {
        roleName: selectRolename[0]?.label,
        createdBy: userLoginId?.userId,
      });
      console.log("result id", result.data.result);
      setFormData((prev) => ({ ...prev, uniqueUserId: result.data?.result }));
      setUniqueUserIdGenerator(result.data?.result);
    };
    if (isModifing === false) {
      fetch();
    }
  }, [selectRolename]);

  //FETCHING ROLENAME INITIALLY ON PAGE LOAD
  useEffect(() => {
    const fetchRoleOption = async () => {
      const res = await apiClient.get("/setting/rolename-data");
      const option = (res.data?.result || []).map((item) => ({
        label: item.rolename_name,
        value: item._id,
      }));
      setRoleNameOption(option);
      console.log("RoleNameOption", option);
    };
    fetchRoleOption();
  }, []);

  //DIVISIONOPTION FETCHING
  useEffect(() => {
    const fetchDivisionOption = async () => {
      const res = await apiClient.get("/setting/division-data");
      const option = (res.data?.result || []).map((item) => ({
        label: item.division_name,
        value: item._id,
      }));
      setDivsionOptions(option);
      // console.log("divisionOption", option);
    };
    fetchDivisionOption();
  }, []);

  //FETCHING ALL CREATED USER FROM DB
  useEffect(() => {
    const fetchAllUser = async () => {
      try {
        const users = await listActiveUsersApi();
        setUserDataList(users);
      } catch (err) {
        console.log("Error search", err);
      }
    };
    fetchAllUser();
  }, [refresh]);

  useEffect(() => {
    const fetchAssignProduct = async () => {
      try {
        // console.log("ram ram");
        const allAssignProducts = [];

        for (const divisionId of divisionIdxs) {
          const res = await apiClient.get(
            `/setting/assignproduct-data/${divisionId}`
          );
          const data = res.data;

          if (Array.isArray(data?.result)) {
            const formatted = data.result.map((item) => ({
              label: item.assign_product_name,
              value: item._id,
              divisionId: divisionId,
            }));
            allAssignProducts.push(...formatted);
          }
        }
        setAssignProductOptions(allAssignProducts);
        // console.log("assign product loaded", allAssignProducts);
      } catch (err) {
        console.error("Error fetching assign products:", err);
      }
    };
    if (divisionIdxs.length > 0) {
      fetchAssignProduct();
    } else {
      setAssignProductOptions([]); // clear if no divisions selected
    }
    // console.log("divisionIdxs:", divisionIdxs);
  }, [divisionIdxs]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    // console.log(name, value,e.target.name);
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleChangeRoleNameSelectOption = (selectedOptions) => {
    console.log("rolename", selectedOptions);
    console.log("rolename label", selectedOptions[0].label);
    setSelectRolename(selectedOptions);
    setFormData((prev) => ({
      ...prev,
      roleName: selectedOptions[0].label,
    }));
  };

  const handleChangeDivisionSelectOption = (selectedOptions) => {
    const idx = selectedOptions.map((option) => option.value);
    console.log("division id", idx, selectedOptions);
    setSelectedDivisions(selectedOptions);
    setFormData((prev) => ({
      ...prev,
      division: selectedOptions.map((option) => ({
        label: option.label,
        value: option.value,
      })),
    }));
    setDivisionIdxs(idx);
  };

  const handleChangeAssignProduct = (selectedOptions) => {
    console.log(
      "selectAssign",
      selectedOptions.map((option) => option.label)
    );
    setSelectedAssignProducts(selectedOptions);
    setFormData((prev) => ({
      ...prev,
      assignProduct: selectedOptions.map((option) => ({
        label: option.label,
        value: option.value,
      })),
    }));
  };

  const permissionChecked = (e, selectPermission) => {
    setFormData((prev) => ({
      ...prev,
      [selectPermission]: e.target.checked,
    }));
    console.log(selectPermission, "->", e.target.checked);
  };

  //CREATE USER
  const handleSaveUser = async () => {
    if (!formData.uniqueUserId || !formData.userIdText)
      return setMsg("Unique User Id and User Id  must required");
    if (formData.userIdText && userIdStatus === true)
      return showMessage("User Id already exists", "warning");
    if (formData.passwordText === "")
      return showMessage("Password is required", "warning");
    if (formData.passwordText !== formData.confirmPasswordText)
      return showMessage("Confirm password does not match", "warning");
    try {
      const result = await createUserApi({
        ...formData,
        permissionData: permissionFormData,
        createdById: userLoginId?.userId,
      });
      showMessage(result.message || "User created successfully", "success");
      setRefresh((prev) => !prev);
      setShowForm(true);
      setSearchByUserId(result?.data?.generateUniqueId || "");
    } catch (err) {
      showMessage(
        err.response?.data?.message || "Failed to create user",
        "error"
      );
    }
  };

  const handleUpdateUserData = async () => {
    if (!searchByUserId) {
      return showMessage("Please select a user to update", "warning");
    }
    if (
      (formData.passwordText || formData.confirmPasswordText) &&
      formData.passwordText !== formData.confirmPasswordText
    ) {
      return showMessage("Passwords do not match", "warning");
    }
    if (formData.userIdText && userIdStatus === true)
      return showMessage("User Id already exists", "warning");
    try {
      const result = await updateUserApi(searchByUserId, {
        ...formData,
        permissionData: permissionFormData,
        updatedById: userLoginId?.userId,
      });
      showMessage(result.message || "User updated successfully", "success");
      setRefresh((prev) => !prev);
      setSearchByUserId(result?.data?.generateUniqueId || searchByUserId);
    } catch (err) {
      showMessage(
        err.response?.data?.message || "Failed to update user",
        "error"
      );
    }
  };
  //FILTERING BY SEARCH ID
  useEffect(() => {
    if (!searchByUserId) return;
    const fetchSearchUser = async () => {
      try {
        const data = await getUserByIdApi(searchByUserId);
        if (!data) return;

        setFormData((prev) => ({
          ...prev,
          uniqueUserId: data?.generateUniqueId,
          name: data?.name || "",
          email: data?.email || "",
          roleName: data?.roleName || "",
          division: data?.division
            .filter((item) => item.value && item.label) // only valid objects
            .map((item) => ({ value: item.value, label: item.label })),
          mobile: data?.mobile || "",
          assignProduct: data?.assignProduct
            .filter((item) => item.value && item.label) // only valid objects
            .map((item) => ({ value: item.value, label: item.label })),
          create_P: !!data?.create_P,
          update_P: !!data?.update_P,
          delete_P: !!data?.delete_P,
          edit_P: !!data?.edit_P,
          view_P: !!data?.view_P,
          uploadFile_P: !!data?.uploadFile_P,
          download_P: !!data?.download_P,
          userIdText: data?.userID || "",
          passwordText: "",
          confirmPasswordText: "",
          searchField: searchByUserId,
        }));
        const selectedRole = roleNameOptions.find(
          (opt) => opt.label === data?.roleName
        );
        setSelectRolename(selectedRole);

        const validDivisions = (data?.division || [])
          .filter((item) => item.value && item.label) // only valid objects
          .map((item) => ({ value: item.value, label: item.label }));
        setSelectedDivisions(validDivisions);
        setDivisionIdxs(validDivisions.map((item) => item.value));
        setSelectedAssignProducts(
          (data?.assignProduct || [])
            .filter((item) => item.value && item.label) // only valid objects
            .map((item) => ({ value: item.value, label: item.label }))
        );

        setUniqueUserIdGenerator(data?.generateUniqueId);
        setShowForm(true);
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetchSearchUser();
  }, [searchByUserId]);

  const handleDeleteUserData = () => {
    if (!searchByUserId) {
      return showMessage("Please select a user to deactivate", "warning");
    }
    setConfirmDeactivate(true);
  };

  const confirmDeactivateUser = async () => {
    try {
      const result = await deactivateUserApi(searchByUserId);
      setConfirmDeactivate(false);
      showMessage(result.message || "User deactivated successfully", "success");
      setRefresh((prev) => !prev);
      setSearchByUserId("");
      setIsModifing(false);
    } catch (err) {
      setConfirmDeactivate(false);
      showMessage(
        err.response?.data?.message || "Failed to deactivate user",
        "error"
      );
    }
  };

  const handleSearchUser = async () => {
    try {
      const result = await apiClient.get("/users/filter-user", {
        params: { ...formData },
      });
      setUserDataList(result.data?.data || []);
    } catch (err) {
      showMessage(
        err.response?.data?.message || "Failed to filter users",
        "error"
      );
    }
  };

  const handleReset = () => {
    setRefresh((prev) => !prev);
    setFormData({
      uniqueUserId: "",
      name: "",
      email: "",
      roleName: "",
      division: [],
      mobile: "",
      assignProduct: [],
      create_P: false,
      update_P: false,
      delete_P: false,
      edit_P: false,
      view_P: false,
      uploadFile_P: false,
      download_P: false,
      userIdText: "",
      passwordText: "",
      confirmPasswordText: "",
      searchField: "",
    });
    setSelectRolename([]);
    setSelectedAssignProducts([]);
    setSelectedDivisions([]);
    setDivisionIdxs([]);
    setUniqueUserIdGenerator([]);
    setSearchByUserId("");
    setShowForm(false);
    setUserIdStatus(null);
    setIsModifing(false);
    setPermissionFormData([]);
  };

  const handlePassPermissionData = (data) => {
    setPermissionFormData(data);
    console.log("parent Data", data);
  };
  const [directoryFilter, setDirectoryFilter] = useState("");
  const [showDirectoryFilter, setShowDirectoryFilter] = useState(false);

  const filteredUsers = useMemo(() => {
    const q = directoryFilter.trim().toLowerCase();
    if (!q) return userDataList;
    return userDataList.filter(
      (u) =>
        u.generateUniqueId?.toLowerCase().includes(q) ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.mobile?.toLowerCase().includes(q) ||
        u.roleName?.toLowerCase().includes(q) ||
        u.userID?.toLowerCase().includes(q)
    );
  }, [userDataList, directoryFilter]);

  return (
    <div className={styles.main}>
      {/* ── Card 1: Add User ── */}
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.titleGroup}>
            <span className={styles.iconBadge}>
              <IoPersonAddOutline />
            </span>
            <h2 className={styles.cardTitle}>Add User</h2>
            {uniqueUserIdGenerator && (
              <span className={styles.idPill}>ID: {uniqueUserIdGenerator}</span>
            )}
          </div>

          <div className={styles.searchRow}>
            <div className={styles.searchBox}>
              <IoSearchOutline className={styles.searchIcon} />
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Search by ID"
                name="searchField"
                value={formData.searchField}
                onChange={handleChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearchUser();
                }}
              />
            </div>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleSearchUser}
            >
              Search
            </button>
          </div>
        </div>

        <div className={styles.formSplit}>
          {/* Left 3x2 Inputs + Permissions */}
          <div className={styles.formLeft}>
            <div className={styles.threeColGrid}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Role Name</label>
                <CustomSelect
                  options={roleNameOptions}
                  value={selectRolename}
                  isMulti={false}
                  onChange={handleChangeRoleNameSelectOption}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Division</label>
                <CustomSelect
                  options={divsionOptions}
                  value={selectedDivisions}
                  isMulti={true}
                  showSelectAll={true}
                  onChange={handleChangeDivisionSelectOption}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Assign Product</label>
                <CustomSelect
                  options={assignProductOptions}
                  value={selectedAssignProducts}
                  isMulti={true}
                  showSelectAll={true}
                  onChange={handleChangeAssignProduct}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Name</label>
                <input
                  type="text"
                  name="name"
                  className={styles.input}
                  placeholder="Enter full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Email</label>
                <input
                  type="email"
                  name="email"
                  className={styles.input}
                  placeholder="Enter email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Mobile Number</label>
                <input
                  type="tel"
                  name="mobile"
                  className={styles.input}
                  placeholder="Enter mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className={styles.permSection}>
              <div className={styles.permHeader}>
                <h4 className={styles.permTitle}>Permissions</h4>
                <button
                  type="button"
                  className={styles.advPermLink}
                  disabled={!searchByUserId || !isCurrentSuperadmin}
                  title={
                    !isCurrentSuperadmin
                      ? "Only Superadmin can edit region permissions"
                      : searchByUserId
                        ? "Configure product and region permissions"
                        : "Save user first to configure region permissions"
                  }
                  style={
                    !searchByUserId || !isCurrentSuperadmin
                      ? { opacity: 0.55, cursor: "not-allowed" }
                      : undefined
                  }
                  onClick={() => setOpenAdvancePerm(true)}
                >
                  <span>
                    {!isCurrentSuperadmin
                      ? "Advanced Permissions (Superadmin only)"
                      : searchByUserId
                        ? "Advanced Permissions"
                        : "Advanced Permissions (Save user first)"}
                  </span>
                  <IoOpenOutline />
                </button>
              </div>

              <div className={styles.permChecks}>
                <label className={styles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={!!formData.create_P}
                    onChange={(e) => permissionChecked(e, "create_P")}
                  />
                  <span>Create User</span>
                </label>
                <label className={styles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={!!formData.delete_P}
                    onChange={(e) => permissionChecked(e, "delete_P")}
                  />
                  <span>Delete</span>
                </label>
                <label className={styles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={!!formData.uploadFile_P}
                    onChange={(e) => permissionChecked(e, "uploadFile_P")}
                  />
                  <span>Upload File</span>
                </label>
                <label className={styles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={!!formData.download_P}
                    onChange={(e) => permissionChecked(e, "download_P")}
                  />
                  <span>Download</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Login Credentials */}
          <div className={styles.credentialsCol}>
            <div className={styles.credHeader}>
              <span className={styles.iconBadge}>
                <IoLockClosedOutline />
              </span>
              <h4 className={styles.credTitle}>Login Credentials</h4>
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>User ID</label>
              <input
                type="text"
                name="userIdText"
                placeholder="Enter user ID"
                className={styles.input}
                value={formData.userIdText}
                onChange={handleChange}
                required
              />
              {userIdStatus === true && (
                <span className={styles.statusErr}>
                  *User ID is already taken
                </span>
              )}
              {userIdStatus === false && (
                <span className={styles.statusOk}>*User ID is available</span>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Password</label>
              <div className={styles.passwordWrap}>
                <input
                  type={showPassword ? "text" : "password"}
                  name="passwordText"
                  placeholder="Enter password"
                  className={styles.input}
                  value={formData.passwordText}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <IoEyeOffOutline /> : <IoEyeOutline />}
                </button>
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Confirm Password</label>
              <div className={styles.passwordWrap}>
                <input
                  type={showPassword ? "text" : "password"}
                  name="confirmPasswordText"
                  placeholder="Confirm password"
                  className={styles.input}
                  value={formData.confirmPasswordText}
                  onChange={handleChange}
                  required
                />
              </div>
              {formData.confirmPasswordText && (
                <span
                  className={
                    formData.confirmPasswordText === formData.passwordText
                      ? styles.statusOk
                      : styles.statusErr
                  }
                >
                  {formData.confirmPasswordText === formData.passwordText
                    ? "Password match"
                    : "Password must match"}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className={styles.actionFooter}>
          {canDeactivateUsers ? (
            <button
              type="button"
              className={styles.dangerBtn}
              disabled={!searchByUserId}
              onClick={handleDeleteUserData}
            >
              <IoTrashOutline />
              Deactivate
            </button>
          ) : (
            <div />
          )}

          <div className={styles.rightActions}>
            {showForm && (
              <button
                type="button"
                className={styles.extraTaskBtn}
                title="Assign Extra Task"
                onClick={() => setShowFormPopUp((prev) => !prev)}
              >
                <span>Extra Task</span>
                <IoArrowForwardOutline />
              </button>
            )}
            <button
              type="button"
              className={styles.outlineBtn}
              onClick={handleReset}
            >
              <IoDocumentTextOutline />
              New
            </button>
            {canManageUsers && (
              <>
                <button
                  type="button"
                  className={styles.outlineBtn}
                  onClick={() => handleUpdateUserData(searchByUserId)}
                >
                  <IoCreateOutline />
                  Update
                </button>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  disabled={isModifing}
                  onClick={handleSaveUser}
                >
                  <IoPersonAddOutline />
                  Add User
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── Card 2: User Directory ── */}
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.titleGroup}>
            <span className={styles.iconBadge}>
              <IoPeopleOutline />
            </span>
            <h3 className={styles.cardTitle}>User Directory</h3>
            <span className={styles.countPill}>{filteredUsers.length}</span>
          </div>

          <div className={styles.searchRow}>
            {showDirectoryFilter && (
              <div className={styles.searchBox}>
                <IoSearchOutline className={styles.searchIcon} />
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder="Filter name, ID, role..."
                  value={directoryFilter}
                  onChange={(e) => setDirectoryFilter(e.target.value)}
                />
                {directoryFilter && (
                  <button
                    type="button"
                    className={styles.closeBtn}
                    title="Reset filter"
                    onClick={() => setDirectoryFilter("")}
                  >
                    <IoRefreshOutline />
                  </button>
                )}
              </div>
            )}
            <button
              type="button"
              className={styles.outlineBtn}
              onClick={() => {
                if (showDirectoryFilter) setDirectoryFilter("");
                setShowDirectoryFilter((p) => !p);
              }}
            >
              {showDirectoryFilter ? (
                <>
                  <IoRefreshOutline />
                  Reset
                </>
              ) : (
                "Filter"
              )}
            </button>
          </div>
        </div>

        <div className={styles.tableBox}>
          {filteredUsers.length > 0 ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Unique ID</th>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Role</th>
                  <th>Division</th>
                  <th>Assigned Products</th>
                  <th>Major Permissions</th>
                  <th>Product-wise Permissions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((todo, index) => {
                  const majorPerms = [
                    todo.create_P && "Create",
                    todo.update_P && "Update",
                    todo.delete_P && "Delete",
                    todo.edit_P && "Edit",
                    todo.view_P && "View",
                    todo.uploadFile_P && "Upload File",
                    todo.download_P && "Download",
                  ].filter(Boolean);

                  const isSuperadmin =
                    String(todo.roleType || "").toLowerCase() === "superadmin";

                  return (
                    <tr key={todo._id || todo.generateUniqueId || index}>
                      <td>{index + 1}</td>
                      <td>
                        <button
                          type="button"
                          className={styles.uniqueIdBtn}
                          onClick={() => {
                            setSearchByUserId(todo.generateUniqueId);
                            setIsModifing(true);
                          }}
                        >
                          {todo.generateUniqueId}
                        </button>
                      </td>
                      <td>
                        <span className={styles.primaryText}>{todo.name}</span>
                      </td>
                      <td>
                        <div className={styles.contactStack}>
                          <span className={styles.contactLine}>
                            <IoMailOutline className={styles.contactIcon} />
                            {todo.email || "—"}
                          </span>
                          <span className={styles.contactLine}>
                            <IoCallOutline className={styles.contactIcon} />
                            {todo.mobile || "—"}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={styles.rolePill}>{todo.roleName}</span>
                      </td>
                      <td>
                        {todo?.division?.map((d) => d.label).join(", ") || "—"}
                      </td>
                      <td>
                        {todo?.assignProduct?.length > 0
                          ? todo.assignProduct.map((p) => p.label).join(", ")
                          : "—"}
                      </td>
                      <td>
                        {majorPerms.length > 0
                          ? majorPerms.join(", ")
                          : "None"}
                      </td>
                      <td>
                        {isSuperadmin ? (
                          <span className={styles.rolePill}>All Access</span>
                        ) : (
                          <button
                            type="button"
                            className={styles.prodExpandBtn}
                            onClick={() =>
                              setViewRegionsUser({
                                userId: todo.generateUniqueId,
                                userName: todo.name,
                              })
                            }
                          >
                            <span>View Regions</span>
                            <IoOpenOutline />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className={styles.emptyState}>No User Found</div>
          )}
        </div>
      </section>

      <AdvancePermissionModal
        openModal={openAdvancePerm}
        selectAssignProduct={selectedAssignProducts}
        onSetPermissionData={handlePassPermissionData}
        userId={searchByUserId || ""}
        onClose={() => setOpenAdvancePerm(false)}
      />

      {showFormPopUp && (
        <div
          className={styles.modalOverlay}
          onClick={() => setShowFormPopUp(false)}
        >
          <div
            className={styles.modalCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h4>Extra Task Setup — {searchByUserId}</h4>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setShowFormPopUp(false)}
              >
                <IoCloseOutline />
              </button>
            </div>
            <div className={styles.modalBody}>
              <UserAssignTask executiveId={searchByUserId} />
            </div>
          </div>
        </div>
      )}

      <ViewProductRegionsModal
        openModal={Boolean(viewRegionsUser)}
        userId={viewRegionsUser?.userId || ""}
        userName={viewRegionsUser?.userName || ""}
        onClose={() => setViewRegionsUser(null)}
      />

      {confirmDeactivate && (
        <div
          className={styles.modalOverlay}
          onClick={() => setConfirmDeactivate(false)}
        >
          <div
            className={styles.modalCard}
            style={{ maxWidth: "440px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h4>Deactivate User</h4>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setConfirmDeactivate(false)}
              >
                <IoCloseOutline />
              </button>
            </div>
            <div className={styles.modalBody}>
              <p style={{ margin: "0 0 16px", fontSize: "14px" }}>
                Are you sure you want to deactivate user{" "}
                <strong>{searchByUserId}</strong>? Their active session will be
                logged out, and their data will be preserved.
              </p>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  className={styles.outlineBtn}
                  onClick={() => setConfirmDeactivate(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.dangerBtn}
                  onClick={confirmDeactivateUser}
                >
                  Deactivate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {msg && (
        <MessagePortal
          message1={msg.text}
          type={msg.type}
          onClose={() => setMsg(null)}
        />
      )}
    </div>
  );
};

export default UserCreation;

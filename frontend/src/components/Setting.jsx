/*========================================================*/

import React, { useEffect, useState } from "react";
import { TiEdit } from "react-icons/ti";
import { MdOutlineDeleteForever } from "react-icons/md";
// import "./setting.css";
import styles from "./Setting.module.css";
import { CiEdit } from "react-icons/ci";
import { FaDownload } from "react-icons/fa";
import { MdDeleteOutline } from "react-icons/md";
import { FaExchangeAlt } from "react-icons/fa";
import {
  IoClose,
  IoLayersOutline,
  IoLocationOutline,
  IoServerOutline,
  IoMailOutline,
  IoAddOutline,
  IoDownloadOutline,
  IoInformationCircleOutline,
  IoChevronBack,
  IoChevronForward,
  IoSwapHorizontalOutline,
} from "react-icons/io5";
import apiClient, { getCachedAccessToken } from "../api/apiClient";
import { base_url } from "../config/config";
import { AuthContext } from "../context-api/AuthContext";
import { useContext } from "react";
import MessageModal from "./Message/MessageModal";


const Setting = () => {
  const { userLoginId } = useContext(AuthContext);
  const [roleName, setRoleName] = useState("");
  const [division, setDivision] = useState("");
  const [assignProduct, setAssignProduct] = useState("");
  const [listRoleName, setListRoleName] = useState([]);
  const [listDivision, setListDivision] = useState([]);
  const [listAssignProduct, setListAssignProduct] = useState([]);
  const [editIndex, setEditIndex] = useState(null);
  const [editAssignproductIndex, setEditAssignproductIndex] = useState(null);
  const [divisionIndex, setDivisionIndex] = useState(null);
  const [refresh, setRefresh] = useState(false);
  const [divisionToAssignProduct, setDivisionToAssignProduct] = useState({});
  const [trigger, setTrigger] = useState(false);
  const [isSearch, setIsSearch] = useState(false);
  const [openUpdateArea, setOpenUpdateArea] = useState(false);
  const [areaSection, setAreaSection] = useState({
    country: "",
    state: "",
    district: "",
    taluka: "",
    village: "",
    pincode: "",
  });
  const [newlyAddedPincode, setNewlyAddedPincode] = useState([]);
  const [selectUpdatingPincode, setSelectUpdatingPincode] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [msg, setMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadCount, setUploadCount] = useState(0);
  const [uploadTotalCount, setUploadTotalCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState("Ready to upload");
  const [totalPincode, setTotalPincode] = useState(0);
  const [uploadPincode, setUploadPincode] = useState(0);
  const [manualPincode, setManualPincode] = useState(0);
  const [autoShotEmail, setAutoShotEmail] = useState("");
  const [autoEmail, setAutoEmail] = useState("");
  const [autoEmailPassword, setAutoEmailPassword] = useState("");
  const [autoEmailIndex, setAutoEmailIndex] = useState(null);
  const [fetchBackupEmail, setFetchBackupEmail] = useState([]);
  const [showArealist, setShowArealist] = useState([]);
  const [searchAreaField, setSearchAreaField] = useState(null);
  const [searchAreaName, setSearchAreaName] = useState(null);
  const [selectedAreaOption, setSelectedAreaOption] = useState({
    prevName: "",
    changeName: "",
  });
  const [openMessage, setOpenMessage] = useState(false);
  const [pincodePage, setPincodePage] = useState(1);

  useEffect(() => {
    const fetchRoleName = async () => {
      const res = await apiClient.get("/setting/rolename-data");
      setListRoleName(res.data.result);
    };
    fetchRoleName();
  }, [refresh]);

  useEffect(() => {
    const fetchDivisionData = async () => {
      const res = await apiClient.get("/setting/division-data");
      setListDivision(res.data.result);
      console.log(res.data.result);
    };
    fetchDivisionData();
  }, [refresh]);

  useEffect(() => {
    if (listDivision.length === 0) return;

    const fetchAssignProductsByDivision = async () => {
      const map = {};
      for (const division of listDivision) {
        try {
          const res = await apiClient.get(
            `/setting/assignproduct-data/${division._id}`
          );
          map[division._id] = res.data.result || [];
          console.log("yo", res.data.result);
        } catch (err) {
          console.error(
            `Error fetching products for division ${division.division_id}`,
            err
          );
          map[division._id] = [];
        }
      }
      setDivisionToAssignProduct(map);
      console.log("map is", map);
    };

    fetchAssignProductsByDivision();
  }, [listDivision]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const result = await apiClient.get("/pincode/area-list", {
          params: { name: searchAreaField, search: searchAreaName },
        });
        console.log("area", result.data);
        setShowArealist(result.data.result);
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetch();
  }, [searchAreaField, searchAreaName]);

  const getAssignProductData = async (e, divisionId) => {
    e.preventDefault();
    try {
      const res = await apiClient.get(
        `/setting/assignproduct-data/${divisionId}`
      );
      console.log(res.data.result);
      setListAssignProduct(res.data.result);
    } catch (err) {
      console.log("product not found", err);
    }
    setRefresh((prev) => !prev);
  };

  const AddRoleName = async (e) => {
    e.preventDefault();
    if (roleName.trim() === "") {
      return alert("RoleName Cannot be Empty");
    }
    try {
      if (editIndex) {
        const result = await apiClient.put(
          `/setting/update-rolename/${editIndex}`,
          { rolename: roleName }
        );
        console.log("rolename updated", result.data);
        setEditIndex(null);
      } else {
        const result = await apiClient.post("/setting/rolename", {
          rolename: roleName,
        });
        console.log("rolename added", result.data);
      }
      setRoleName("");
    } catch (err) {
      F;
      if (
        err &&
        err.response &&
        err.response.data &&
        err.response.data.err == "DUPLICATE_KEY"
      ) {
        return alert("Duplicate not allowed in RoleName");
      }
      console.log("Error in rolename", err);
    }
    setRefresh((prev) => !prev);
  };
  function editTextTypeName(type, name, idx) {
    if (type === "Rolename") {
      setRoleName(name);
      console.log(name);
      setEditIndex(idx);
      console.log(idx);
    } else if (type === "Division") {
      setDivision(name);
      console.log(name);
      setEditIndex(idx);
      console.log(idx);
    } else if (type === "AssignProduct") {
      setAssignProduct(name);
      console.log(name);
      setEditAssignproductIndex(idx);
      console.log(idx);
    }
  }
  const deleteRole = async (index) => {
    try {
      const result = await apiClient.delete(
        `/setting/delete-rolename/${index}`
      );
      console.log("rolename delelted", result);
    } catch (err) {
      console.log("rolename not delete", err);
    }
    setRefresh((prev) => !prev);
  };

  const AddDivision = async (e) => {
    e.preventDefault();
    console.log("hi");
    if (!division) {
      return alert("Empty field not allowed");
    }
    try {
      if (editIndex) {
        const result = await apiClient.put(
          `/setting/update-division/${editIndex}`,
          {
            division: division,
          }
        );
        console.log("division update", result);
        setEditIndex(null);
      } else {
        const result = await apiClient.post("/setting/division", {
          division: division,
        });
        console.log("division added", result);
      }
    } catch (err) {
      console.log("Division not created", err);
    }

    setDivision("");
    setRefresh((prev) => !prev);
  };
  // =============================
  const AddAssignProduct = async (e) => {
    e.preventDefault();
    console.log("d", divisionIndex);
    try {
      if (editAssignproductIndex) {
        const result = await apiClient.put(
          `/setting/update-assign-product/${editAssignproductIndex}`,
          {
            assignproduct: assignProduct,
          }
        );
        console.log("assignProduct updated", result);
        setEditAssignproductIndex(null);
      } else {
        const result = await apiClient.post("/setting/assignproduct", {
          divisionId: divisionIndex,
          assignProduct: assignProduct,
        });
        console.log("assignProduct added", result);
      }
    } catch (err) {
      console.log("assignproduct not created", err);
    }
    getAssignProductData(e, divisionIndex);
    setAssignProduct("");
    setRefresh((prev) => !prev);
  };

  async function deleteDivision(e, divisionIdx) {
    console.log(divisionIdx);
    try {
      const result = await apiClient.delete(
        `/setting/delete-division/${divisionIdx}`
      );
      console.log("division deleted", result);
    } catch (err) {
      console.log("divsion not delete");
    }
    setRefresh((prev) => !prev);
    getAssignProductData(e, divisionIndex);
  }
  async function deleteAssignProduct(e, assignProductIdx) {
    console.log(assignProductIdx);
    console.log("di", divisionIndex);
    try {
      const result = await apiClient.delete(
        `/setting/delete-assign-product/${assignProductIdx}`
      );
      console.log("assignproduct deleted", result);
    } catch (err) {
      console.log("assignproduct not delete");
    }
    getAssignProductData(e, divisionIndex);
    setRefresh((prev) => !prev);
  }
  useEffect(() => {
    if (areaSection.pincode?.length !== 6) return;
    const delayDebounce = setTimeout(() => {
      const checkPincode = async () => {
        if (areaSection.pincode.length >= 4) {
          try {
            const result = await apiClient.get(
              "/pincode/search-pincode",
              {
                params: { pincode: areaSection.pincode },
              }
            );
            const check = result.data.count;
            if (check != 0) {
              setTrigger(true);
              console.log("search found=====>", result.data);
            } else {
              setTrigger(false);
              console.log("search NOT found======>", result.data);
            }
          } catch (err) {
            console.log("internal error in checkpincode", err);
          }
        }
      };
      checkPincode();
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [areaSection.pincode]);

  const SavePincodeData = async () => {
    if (
      areaSection.pincode.length === 0 ||
      areaSection.state.length === 0 ||
      areaSection.district.length === 0
    ) {
      return alert("no empty field");
    }
    setIsSearch(false);
    try {
      const result = await apiClient.post("/pincode/create-pincode", {
        pincode: areaSection.pincode.trim().toUpperCase(),
        district: areaSection.district.trim().toUpperCase(),
        village: areaSection.village.trim().toUpperCase(),
        state: areaSection.state.trim().toUpperCase(),
        country: areaSection.country.trim().toUpperCase(),
        taluka: areaSection.taluka.trim().toUpperCase(),
      });
      if (result.data.message === "Pincode already exists in database") {
        console.log("⚠️ Pincode already exists", result.data.result);
        alert("Pincode already exists in the database.");
      } else {
        console.log("✅ Pincode Added to DB Successfully", result.data);
        alert("Pincode added successfully.");
      }
      setAreaSection((prev) => ({
        ...prev,
        country: "",
        state: "",
        district: "",
        taluka: "",
        village: "",
        pincode: "",
      }));
      setRefresh((prev) => !prev);
      console.log("Pincode  Added to  DB Successfully", result.data);
    } catch (err) {
      console.log("error in server", err);
    }
  };
  useEffect(() => {
    const fetchPincode = async () => {
      try {
        const result = await apiClient.get(
          "/pincode/search-pincode-setting"
        );
        console.log("setting pincode", result.data);
        let filter = [];
        if (isSearch && areaSection.country) {
          filter = result.data.result.filter(
            (item) =>
              item.country_db === areaSection.country.trim().toUpperCase()
          );
        }
        if (isSearch && areaSection.state) {
          filter = result.data.result.filter(
            (item) => item.state_db === areaSection.state.trim().toUpperCase()
          );
        }
        if (isSearch && areaSection.district) {
          filter = result.data.result.filter(
            (item) =>
              item.district_db === areaSection.district.trim().toUpperCase()
          );
        }
        if (isSearch && areaSection.pincode) {
          filter = result.data.result.filter(
            (item) =>
              item.pincode_db === areaSection.pincode.trim().toUpperCase()
          );
        }
        if (isSearch) {
          console.log("search=======", filter);
          setNewlyAddedPincode(filter);
        } else {
          setNewlyAddedPincode(result.data.result);
        }
        setTotalPincode(result.data.total);
        setUploadPincode(result.data.total - result.data.result.length);
        setManualPincode(result.data.result.length);
      } catch (err) {
        console.log("internal err", err);
      }
    };
    fetchPincode();
  }, [
    refresh,
    isSearch,
    areaSection.country,
    areaSection.state,
    areaSection.district,
    areaSection.pincode,
  ]);
  useEffect(() => {
    const fetchPincode = async () => {
      let filter = [];
      if (isSearch && areaSection.country) {
        filter = newlyAddedPincode.filter(
          (item) => item.country_db === areaSection.country.trim().toUpperCase()
        );
      }
      if (isSearch && areaSection.state) {
        filter = newlyAddedPincode.filter(
          (item) => item.state_db === areaSection.state.trim().toUpperCase()
        );
      }
      if (isSearch && areaSection.district) {
        filter = newlyAddedPincode.filter(
          (item) =>
            item.district_db === areaSection.district.trim().toUpperCase()
        );
      }
      if (isSearch && areaSection.pincode) {
        filter = newlyAddedPincode.filter(
          (item) => item.pincode_db === areaSection.pincode.trim().toUpperCase()
        );
      }

      setNewlyAddedPincode(filter);
    };
    fetchPincode();
  }, [
    areaSection.country,
    areaSection.state,
    areaSection.district,
    areaSection.pincode,
  ]);

  async function UpdatePincode() {
    if (
      !areaSection.pincode ||
      !areaSection.country ||
      !areaSection.district ||
      !areaSection.state
    )
      return alert("Country, State, District, Pincode Fields cannot be empty");
    setIsSearch(false);
    try {
      const result = await apiClient.put("/pincode/update-pincode", {
        searchPincode: selectUpdatingPincode,
        pincode: areaSection.pincode,
        country: areaSection.country.trim().toUpperCase(),
        state: areaSection.state.trim().toUpperCase(),
        district: areaSection.district.trim().toUpperCase(),
        taluka: areaSection.taluka.trim().toUpperCase(),
        village: areaSection.village.trim().toUpperCase(),
      });
      setAreaSection((prev) => ({
        ...prev,
        country: "",
        state: "",
        district: "",
        taluka: "",
        village: "",
        pincode: "",
      }));
      setRefresh((prev) => !prev);
      trigger(false);
      console.log("Update success:", result.data);
    } catch (err) {
      console.log("internal error", err);
    }
  }

  const handleUpload = async (file) => {
    if (!file) {
      alert("Please select a file first.");
      return;
    }

    const formData = new FormData();
    formData.append("excelPincode", file);

    console.log("Start uploading pincode....", file);
    try {
      setIsLoading(true);
      setIsUploading(true);

      const res = await apiClient.post("/pincode/dump", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const filename = res.data.filename;
      console.log("Pincode Successfully Dump", res.data.message);

      listenToProgress(filename);
      // alert(res.data.message);
    } catch (err) {
      console.error(err);
      alert("Upload failed. Check console.");
      setStatusMessage("Upload failed.");
      setIsLoading(false);
      setIsUploading(false);
    }
  };

  const listenToProgress = (filename) => {
    const token = getCachedAccessToken() || "";
    const eventSource = new EventSource(
      `${base_url}/pincode/progress/${filename}?token=${encodeURIComponent(token)}`
    );

    eventSource.addEventListener("progress", (event) => {
      const data = JSON.parse(event.data);
      console.log(`Progress: ${data.progress}% (${data.count}/${data.total})`);
      setUploadProgress(data.progress);
      setUploadCount(data.count);
      setUploadTotalCount(data.total);
    });
    eventSource.addEventListener("complete", (event) => {
      const data = JSON.parse(event.data);
      console.log("Completed:", data.message);
      setStatusMessage("Upload complete!");
      setIsLoading(false);
      setIsUploading(false);
      eventSource.close();
      setRefresh((prev) => !prev);
      alert("Uploaded Successfully");
    });

    eventSource.addEventListener("error", (err) => {
      console.error("SSE Error", err);
      setStatusMessage("Error receiving progress updates.");
      setIsLoading(false);
      setIsUploading(false);
      eventSource.close();
      setRefresh((prev) => !prev);
    });
  };

  const handleExcelSampleSheet = async () => {
    try {
      const res = await apiClient.get("/pincode/sampleFile", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.setAttribute("download", "pincodeSample.xlsx");
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.log("internal error", err);
    }
  };

  const handleAutoBackUpEmail = async () => {
    if (autoShotEmail && autoShotEmail.length > 0 && !autoEmailPassword) {
      return alert("Email password must required");
    }
    if (autoShotEmail && autoShotEmail.length > 0) {
      setAutoEmail("");
    }
    if (autoEmail && autoEmail.length > 0) {
      setAutoShotEmail("");
      setAutoEmailPassword("");
    }
    try {
      if (autoEmailIndex) {
        const result = await apiClient.put(
          `/backup/update-backup-emails/${autoEmailIndex}`,
          {
            senderEmail: autoShotEmail,
            password: autoEmailPassword,
            email: autoEmail,
            userId: "SA",
          }
        );
        console.log("AutoEmail Updated Successfully", result);
      } else {
        const result = await apiClient.post(
          "/backup/backup-emails",
          {
            senderEmail: autoShotEmail,
            password: autoEmailPassword,
            email: autoEmail,
            userId: "SA",
          }
        );
        console.log("AutoEmail Created Successfully", result);
      }
      setAutoEmailIndex(null);
      fetchBackup();
      setAutoEmail("");
      setAutoShotEmail("");
      setAutoEmailPassword("");
    } catch (err) {
      console.log("internal error", err);
      alert(
        err && err.response && err.response.data && err.response.data.message
      );
    }
  };

  const handleAutoEmailDelete = async (id) => {
    try {
      await apiClient.delete(`/backup/delete-backup-emails/${id}`);
      fetchBackup();
    } catch (err) {
      console.log("internal error", err);
    }
  };
  const fetchBackup = async () => {
    try {
      const result = await apiClient.get("/backup/get-backup-emails");
      console.log("autobakup", result.data);
      setFetchBackupEmail(result.data);
    } catch (err) {
      console.log("internal error", err);
    }
  };

  useEffect(() => {
    fetchBackup();
  }, []);

  const handleChangeStateDistrictName = async () => {
    if (
      !searchAreaField ||
      !selectedAreaOption.prevName ||
      !selectedAreaOption.changeName
    )
      return alert("Fields cannot be empty");
    try {
      const result = await apiClient.put("/pincode/update-area-name", {
        name: searchAreaField,
        prevName: selectedAreaOption.prevName,
        changeName: selectedAreaOption.changeName,
      });
      alert(result.data.message);
    } catch (err) {
      console.log("internal error", err);
    }
  };
  const handleResetStateDistrictName = () => {
    // setSearchAreaField(null)
    setSearchAreaName("");
    setSelectedAreaOption({
      prevName: "",
      changeName: "",
    });
  };

  const handleMessagePopup = () => {

  }
  const PINCODE_PAGE_SIZE = 4;
  const pincodeTotalPages = Math.max(
    1,
    Math.ceil(newlyAddedPincode.length / PINCODE_PAGE_SIZE)
  );
  const safePincodePage = Math.min(pincodePage, pincodeTotalPages);
  const visiblePincodes = newlyAddedPincode.slice(
    (safePincodePage - 1) * PINCODE_PAGE_SIZE,
    safePincodePage * PINCODE_PAGE_SIZE
  );

  return (
    <div className={styles.main}>
      <h2 className={styles.pageTitle}>General Settings</h2>

      {/* ── Card 1: Roles & Products ── */}
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.cardTitleGroup}>
            <span className={styles.cardIconBadge}>
              <IoLayersOutline />
            </span>
            <h3 className={styles.cardTitle}>Roles &amp; Products</h3>
          </div>
        </div>

        <div className={styles.rolesGrid}>
          {/* Role Name */}
          <div className={styles.roleCol}>
            <h4 className={styles.colLabel}>Role Name</h4>
            <form className={styles.inlineAddForm} onSubmit={AddRoleName}>
              <input
                className={styles.input}
                type="text"
                placeholder="Enter role name"
                value={roleName}
                onChange={(e) =>
                  setRoleName(e.target.value.trim().toUpperCase())
                }
              />
              <button type="submit" className={styles.plusBtn} title="Add role">
                <IoAddOutline />
              </button>
            </form>

            <ul className={styles.itemList}>
              {Array.isArray(listRoleName) &&
                listRoleName.map((todo) => (
                  <li className={styles.itemRow} key={todo._id}>
                    <span>{todo.rolename_name}</span>
                    <div className={styles.itemActions}>
                      <TiEdit
                        className={styles.editIcon}
                        onClick={() =>
                          editTextTypeName(
                            "Rolename",
                            todo.rolename_name,
                            todo._id
                          )
                        }
                      />
                      <MdOutlineDeleteForever
                        className={styles.deleteIcon}
                        onClick={() => deleteRole(todo._id)}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          </div>

          {/* Division */}
          <div className={styles.roleCol}>
            <h4 className={styles.colLabel}>Division</h4>
            <form className={styles.inlineAddForm} onSubmit={AddDivision}>
              <input
                className={styles.input}
                type="text"
                placeholder="Enter division name"
                value={division}
                onChange={(e) =>
                  setDivision(e.target.value.trim().toUpperCase())
                }
              />
              <button
                type="submit"
                className={styles.plusBtn}
                title="Add division"
              >
                <IoAddOutline />
              </button>
            </form>

            <ul className={styles.itemList}>
              {listDivision.map((todo) => (
                <li className={styles.itemRow} key={todo._id}>
                  <span>{todo.division_name}</span>
                  <div className={styles.itemActions}>
                    <TiEdit
                      className={styles.editIcon}
                      onClick={() =>
                        editTextTypeName(
                          "Division",
                          todo.division_name,
                          todo._id
                        )
                      }
                    />
                    <MdOutlineDeleteForever
                      className={styles.deleteIcon}
                      onClick={(e) => deleteDivision(e, todo._id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Assign Product */}
          <div className={styles.roleCol}>
            <h4 className={styles.colLabel}>Assign Product</h4>
            <form className={styles.assignForm} onSubmit={AddAssignProduct}>
              <select
                className={styles.input}
                onChange={(e) => {
                  const divisionId = e.target.value;
                  setDivisionIndex(divisionId);
                  getAssignProductData(e, divisionId);
                }}
              >
                <option value="">Select division</option>
                {listDivision.map((todo) => (
                  <option value={todo._id} key={todo._id}>
                    {todo.division_name}
                  </option>
                ))}
              </select>
              <div className={styles.inlineAddForm}>
                <input
                  className={styles.input}
                  type="text"
                  placeholder="Enter product name"
                  value={assignProduct}
                  onChange={(e) =>
                    setAssignProduct(e.target.value.toUpperCase())
                  }
                />
                <button
                  type="submit"
                  className={styles.plusBtn}
                  title="Assign product"
                >
                  <IoAddOutline />
                </button>
              </div>
            </form>

            {listAssignProduct.length > 0 && (
              <ul className={styles.itemList}>
                {listAssignProduct.map((product) => (
                  <li className={styles.itemRow} key={product._id}>
                    <span>{product.assign_product_name}</span>
                    <div className={styles.itemActions}>
                      <TiEdit
                        className={styles.editIcon}
                        onClick={() =>
                          editTextTypeName(
                            "AssignProduct",
                            product.assign_product_name,
                            product._id
                          )
                        }
                      />
                      <MdOutlineDeleteForever
                        className={styles.deleteIcon}
                        onClick={(e) => deleteAssignProduct(e, product._id)}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Products */}
          <div className={styles.roleCol}>
            <h4 className={styles.colLabel}>Products</h4>
              <div className={styles.divisionGroupList}>
                {listDivision.map((divItem) => {
                  const divProducts = divisionToAssignProduct[divItem._id] || [];
                  return (
                    <div key={divItem._id} className={styles.divisionGroup}>
                      <div className={styles.divisionGroupHeader}>
                        <span>{divItem.division_name}</span>
                        <span className={styles.divisionGroupCount}>
                          {divProducts.length}
                        </span>
                      </div>
                      {divProducts.length > 0 ? (
                        <div className={styles.divisionProductChips}>
                          {divProducts.map((product) => (
                            <span
                              key={product._id}
                              className={styles.productChip}
                            >
                              {product.assign_product_name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className={styles.emptyGroupText}>
                          No products assigned
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
      </section>

      {/* ── Card 2: PIN Code Management ── */}
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.cardTitleGroup}>
            <span className={styles.cardIconBadge}>
              <IoLocationOutline />
            </span>
            <h3 className={styles.cardTitle}>PIN Code Management</h3>
          </div>
          <button
            type="button"
            className={styles.renameAreaBtn}
            onClick={() => setOpenUpdateArea(true)}
            title="Rename State or District"
          >
            <IoSwapHorizontalOutline />
            <span>Rename Places</span>
          </button>
        </div>

        <div className={styles.pincodeSplit}>
          <div className={styles.pincodeLeft}>
            <div className={styles.uploadRow}>
              <div className={styles.uploadFileGroup}>
                <span className={styles.uploadLabel}>
                  Please select Excel file to upload data
                </span>
                <input
                  type="file"
                  accept=".xlsx,.csv"
                  className={styles.fileInput}
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                />
              </div>
              <div className={styles.uploadActions}>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  disabled={isLoading === true}
                  onClick={() => handleUpload(selectedFile)}
                >
                  Upload
                </button>
                <button
                  type="button"
                  className={styles.outlineBtn}
                  onClick={handleExcelSampleSheet}
                >
                  <IoDownloadOutline />
                  Download Sample
                </button>
              </div>
            </div>

            <p className={styles.infoNote}>
              <IoInformationCircleOutline />
              Enter a PIN code first to check for an existing record.
            </p>

            <div className={styles.pincodeFormGrid}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>
                  <span>
                    PIN Code <span className={styles.requiredMark}>*</span>
                  </span>
                  {areaSection?.pincode &&
                    areaSection.pincode.trim().length === 6 &&
                    (trigger ? (
                      <span className={styles.statusExist}>Exist</span>
                    ) : (
                      <span className={styles.statusMissing}>Not Available</span>
                    ))}
                </label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter PIN code"
                  value={areaSection.pincode}
                  onChange={(e) => {
                    setIsSearch(true);
                    setAreaSection((prev) => ({
                      ...prev,
                      pincode: e.target.value,
                    }));
                  }}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Country</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter country"
                  value={areaSection.country}
                  onChange={(e) => {
                    setIsSearch(true);
                    setAreaSection((prev) => ({
                      ...prev,
                      country: e.target.value,
                    }));
                  }}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>State</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter state"
                  value={areaSection.state}
                  onChange={(e) => {
                    setIsSearch(true);
                    setAreaSection((prev) => ({
                      ...prev,
                      state: e.target.value,
                    }));
                  }}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Taluka</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter taluka"
                  value={areaSection.taluka}
                  onChange={(e) =>
                    setAreaSection((prev) => ({
                      ...prev,
                      taluka: e.target.value,
                    }))
                  }
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Village</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter village"
                  value={areaSection.village}
                  onChange={(e) =>
                    setAreaSection((prev) => ({
                      ...prev,
                      village: e.target.value,
                    }))
                  }
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>District</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter district"
                  value={areaSection.district}
                  onChange={(e) => {
                    setIsSearch(true);
                    setAreaSection((prev) => ({
                      ...prev,
                      district: e.target.value,
                    }));
                  }}
                />
              </div>
            </div>

            <div className={styles.formActionsRight}>
              <button
                type="button"
                className={styles.outlineBtn}
                onClick={UpdatePincode}
              >
                Update
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={SavePincodeData}
              >
                Save
              </button>
            </div>
          </div>

          <div className={styles.pincodeRight}>
            <div className={styles.statCards}>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Total</span>
                <span className={styles.statValue}>
                  {Number(totalPincode || 0).toLocaleString()}
                </span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Uploaded</span>
                <span className={styles.statValue}>
                  {Number(uploadPincode || 0).toLocaleString()}
                </span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Manual</span>
                <span className={styles.statValue}>
                  {Number(manualPincode || 0).toLocaleString()}
                </span>
              </div>
            </div>

            <div className={styles.tableBox}>
              {visiblePincodes.length > 0 ? (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Country</th>
                      <th>State</th>
                      <th>District</th>
                      <th>PIN Code</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePincodes.map((area, idx) => (
                      <tr key={area._id || area.pincode_db || idx}>
                        <td>{area.country_db}</td>
                        <td>{area.state_db}</td>
                        <td>{area.district_db}</td>
                        <td>
                          <span
                            className={styles.clickableCode}
                            onClick={() => {
                              setSelectUpdatingPincode(area.pincode_db);
                              setAreaSection({
                                country: area.country_db,
                                state: area.state_db,
                                district: area.district_db,
                                taluka: area.taluka_db,
                                village: area.village_db,
                                pincode: area.pincode_db,
                              });
                            }}
                          >
                            {area.pincode_db}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className={styles.emptyText}>Pincode not found</div>
              )}
            </div>

            {newlyAddedPincode.length > PINCODE_PAGE_SIZE && (
              <div className={styles.miniPager}>
                <button
                  type="button"
                  className={styles.pagerBtn}
                  disabled={safePincodePage <= 1}
                  onClick={() => setPincodePage((p) => Math.max(1, p - 1))}
                >
                  <IoChevronBack />
                </button>
                <button
                  type="button"
                  className={styles.pagerBtn}
                  disabled={safePincodePage >= pincodeTotalPages}
                  onClick={() =>
                    setPincodePage((p) => Math.min(pincodeTotalPages, p + 1))
                  }
                >
                  <IoChevronForward />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Bottom Grid: Auto Backup + Message Templates ── */}
      <div className={styles.bottomGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleGroup}>
              <span className={styles.cardIconBadge}>
                <IoServerOutline />
              </span>
              <h3 className={styles.cardTitle}>Auto Backup</h3>
            </div>
          </div>

          <div className={styles.backupFormRow}>
            <div className={styles.backupField}>
              <label className={styles.fieldLabel}>Sender Email</label>
              <input
                type="text"
                className={styles.input}
                placeholder="Enter sender email"
                value={autoShotEmail}
                onChange={(e) => setAutoShotEmail(e.target.value)}
              />
            </div>

            {autoShotEmail.length > 0 && (
              <div className={styles.backupField}>
                <label className={styles.fieldLabel}>16-Digit Pass Code</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="16 Digit Email Pass Code"
                  value={autoEmailPassword}
                  onChange={(e) => setAutoEmailPassword(e.target.value)}
                />
              </div>
            )}

            <div className={styles.backupField}>
              <label className={styles.fieldLabel}>Receiver Email</label>
              <input
                type="text"
                className={styles.input}
                placeholder="Enter receiver email"
                disabled={autoShotEmail.length > 0}
                value={autoEmail}
                onChange={(e) => setAutoEmail(e.target.value)}
              />
            </div>

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleAutoBackUpEmail}
            >
              {autoEmailIndex ? "Update" : "Save"}
            </button>
          </div>

          {(fetchBackupEmail?.shutEmail?.length > 0 ||
            fetchBackupEmail?.result?.length > 0) && (
              <div className={styles.tableBox}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Email</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fetchBackupEmail?.shutEmail?.map((item) => (
                      <tr key={item._id}>
                        <td>Sender</td>
                        <td>{item.email_db}</td>
                        <td>
                          <div className={styles.itemActions}>
                            <TiEdit
                              className={styles.editIcon}
                              onClick={() => {
                                setAutoEmailIndex(item._id);
                                setAutoShotEmail(item.email_db);
                                setAutoEmail("");
                              }}
                            />
                            <MdDeleteOutline
                              className={styles.deleteIcon}
                              onClick={() => handleAutoEmailDelete(item._id)}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                    {fetchBackupEmail?.result?.map((item) => (
                      <tr key={item._id}>
                        <td>Receiver</td>
                        <td>{item.email_db}</td>
                        <td>
                          <div className={styles.itemActions}>
                            <TiEdit
                              className={styles.editIcon}
                              onClick={() => {
                                setAutoEmailIndex(item._id);
                                setAutoEmail(item.email_db);
                                setAutoShotEmail("");
                              }}
                            />
                            <MdDeleteOutline
                              className={styles.deleteIcon}
                              onClick={() => handleAutoEmailDelete(item._id)}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleGroup}>
              <span className={styles.cardIconBadge}>
                <IoMailOutline />
              </span>
              <h3 className={styles.cardTitle}>Message Templates</h3>
            </div>
          </div>

          <div className={styles.templateBody}>
            <span className={styles.templateIllustration}>
              <IoMailOutline />
            </span>
            <button
              type="button"
              className={`${styles.primaryBtn} ${styles.fullWidthBtn}`}
              onClick={() => setOpenMessage(true)}
            >
              <IoAddOutline />
              Create template
            </button>
          </div>
        </section>
      </div>

      {openMessage && (
        <MessageModal openModal="" onClose={() => setOpenMessage(false)} />
      )}

      {isUploading && (
        <div className={styles.popup}>
          <div className={styles.progressModal}>
            {uploadCount ? (
              <>
                Upload Progress: {uploadProgress}% ({uploadCount}/
                {uploadTotalCount})
              </>
            ) : (
              "Don't Refresh Page Until Completed"
            )}
          </div>
        </div>
      )}

      {openUpdateArea && (
        <div className={styles.popup} onClick={() => setOpenUpdateArea(false)}>
          <div className={styles.popbody} onClick={(e) => e.stopPropagation()}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Rename State or District</h3>
              <IoClose
                className={styles.deleteIcon}
                onClick={() => setOpenUpdateArea(false)}
              />
            </div>

            <div className={styles.changediv}>
              <label>
                <input
                  type="radio"
                  name="change-area"
                  onChange={() => setSearchAreaField("state")}
                />{" "}
                State
              </label>
              <label>
                <input
                  type="radio"
                  name="change-area"
                  onChange={() => setSearchAreaField("district")}
                />{" "}
                District
              </label>
            </div>

            <div className={styles.updatenamespan}>
              <label>Enter name to search</label>
              <input
                type="text"
                className={styles.input}
                placeholder="Enter Name"
                value={searchAreaName || ""}
                onChange={(e) =>
                  setSearchAreaName(e.target.value.trim().toUpperCase())
                }
              />
            </div>

            <div className={styles.changediv}>
              <span className={styles.updatenamespan}>
                <label>Select Name</label>
                <select
                  value={selectedAreaOption.prevName}
                  className={styles.input}
                  onChange={(e) =>
                    setSelectedAreaOption((prev) => ({
                      ...prev,
                      prevName: e.target.value,
                    }))
                  }
                >
                  <option value="">-- Select --</option>
                  {(showArealist || []).map((item, idx) => (
                    <option key={idx} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </span>
              <FaExchangeAlt className={styles.editIcon} />
              <span className={styles.updatenamespan}>
                <label>Change Name To</label>
                <input
                  type="text"
                  value={selectedAreaOption.changeName}
                  className={styles.input}
                  onChange={(e) =>
                    setSelectedAreaOption((prev) => ({
                      ...prev,
                      changeName: e.target.value.trim().toUpperCase(),
                    }))
                  }
                />
              </span>
            </div>

            <div className={styles.alignEnd}>
              <button
                type="button"
                className={styles.outlineBtn}
                onClick={handleResetStateDistrictName}
              >
                Reset
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleChangeStateDistrictName}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Setting;

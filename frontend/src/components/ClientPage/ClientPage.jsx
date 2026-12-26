import React, { Fragment, useMemo, useRef, useState, useEffect, useContext } from "react";
import axios from "axios";
import styles from "./ClientPage.module.css";
import { BsShieldCheck } from "react-icons/bs";
import { BsShieldX } from "react-icons/bs";
import { FaAngleRight } from "react-icons/fa6";
import { FaAngleLeft } from "react-icons/fa6";
import AddField from "./AddField";
import History from "../HistoryPage/History";
import { data, useNavigate, useLocation } from "react-router-dom";
import TimePickerComponent from "../../UI/TimePickerComponent";
import CustomSelect from "../../components/CustomSelect";
import { FaUserClock } from "react-icons/fa6";
import { FaRegClock } from "react-icons/fa6";
import { FaRegCalendar } from "react-icons/fa6";
import DisplaySearchClientsPortal from "./DisplaySearchClientsPortal";
import { HiOutlineRefresh } from "react-icons/hi";
import { LuPlus, LuMinus } from "react-icons/lu";
import CustomInput from "../../UI/CustomInput";
import { AuthContext } from "../../context-api/AuthContext";
import { base_url } from "../../config/config";
import SwitchToggle from "../../UI/SwitchToggle";
import MessagePortal from "../../UI/MessagePortal";
import PaymentModal from "./PaymentModal";
import ReminderModal from "./ReminderModal";
import { MdOutlineNotificationsActive, MdPayments } from "react-icons/md";
import { useLazyProductOptions } from "../../utils/productOptions";

const ClientPage = () => {
  const navigate = useNavigate();
  const { userLoginId } = useContext(AuthContext);
  const { state, from } = useLocation();
  const [getSelectedTime, setGetSelectedTime] = useState("");
  const [taskDetails, setTaskDetails] = useState(null);
  const [isUserDB, setIsUserDB] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifiedByEmployee, setVerifiedByEmploye] = useState("");
  const [quotationYesNo, setQuotationYesNo] = useState(false);
  const [isUnsavedNewForm, setIsUnsavedNewForm] = useState(false);
  const initialClientDetails = {
    sr_no: "",
    clientId: "",
    bussinessNames: {},
    clientName: "",
    userSubscriptionId: "",
    numbers: [],
    emails: {},
    website: "",
    addresses: {},
    pincode: "",
    district: "",
    state: "",
    country: "",
    assignBy: "",
    assignTo: "",
    product: {},
    stage: [],
    quotationShare: "",
    expectedDate: "",
    remarks: "",
    callType: "",
    followUpDate: "",
    verifiedBy: "",
    basicInfoUpdatedBy: "",
    time: "",
    action: "",
    database: "",
    isActive: "",
    isDefaulter: false,
    shopType: "",
    tracker: {
      new_data_db: { completed: false },
      leads_db: { completed: false },
      training_db: { completed: false },
      followUp_db: { completed: false },
      installation_db: { completed: false },
      demo_db: { completed: false },
      amc_db: { completed: false },
      recovery_db: { completed: false },
      target_db: { completed: false },
      new_calls_db: { completed: false },
      support_db: { completed: false },
    },
    label: "",
    completion: {
      receivedProduct: "",
      status: "",
      newExpectedDate: "",
      newTime: "",
      newRemark: "",
      newStage: "",
    },
    amountDetails: {
      totalAmount: 0,
      paidAmount: 0,
      extraCharges: 0,
      finalCost: 0,
      newAmount: 0,
      balanceAmount: 0,
      gst: "",
      referenceId: "",
      mode: "",
    },
    additional: {
      invalidNumber: false,
      callCut: false,
      callBusy: false,
      softwareAlreadyUsing: false,
      notRequire: false,
      callLater: false,
      seniorWillCall: false,
      shopClose: false,
    },
  };
  const [clientDetails, setClientDetails] = useState(initialClientDetails);
  const [originalData, setOriginalData] = useState([]);
  const [isModified, setIsModified] = useState(false);
  const [stageOptions, setStageOptions] = useState([
    { label: "Demo", value: "demo_db" },
    { label: "Follow Up", value: "followUp_db" },
    { label: "Installation/Hosting/Sell", value: "installation_db" },
  ]);
  // ==============================================================
  const [selectedStageOptions, setSelectedStageOptions] = useState([]);
  const [refresh, setRefresh] = useState(false);
  const [taskClientIdArray, setTaskClientIdArray] = useState([]);
  const [taskIndex, setTaskIndex] = useState(0);
  const [currentClientId, setCurrentClientId] = useState("");
  const [isTaskMode, setIsTaskMode] = useState(false);
  const [taskId, setTaskId] = useState(null)
  const [clientCount, setClientCount] = useState("");
  const [currentClientCount, setCurrentClientCount] = useState(1);
  const [isFreshEntry, setIsFreshEntry] = useState(true); //USE FOR TOGGLE BETWEEN SAVE /UPDATE BUTTON IT SHOW DATA EXIST IN CLIENT HISTORY DB OR NOT
  const [checkDisplaySearchClients, setCheckDisplaySearchClients] =
    useState(false); //CHECK IF DUPLICATE FOUND SHOW ALL CLIENT IN MODAL
  const [allSearchClientData, setAllSearchClientData] = useState([]);
  const [selectedUserProduct, setSelectedUserProduct] = useState([]);
  const [userProductList, ensureProductListLoaded, isLoadingProducts] =
    useLazyProductOptions(userLoginId?.userId);
  const [refreshHistory, setRefreshHistory] = useState(false);
  const [isNewDataEntry, setIsNewDataEntry] = useState(true);
  const [isNewDataExist, setIsNewDataExist] = useState(false);
  const [verifiedPincode, setVerifiedPincode] = useState("");
  const [popup, setPopup] = useState(null);
  const showPopup = (message1, options = {}) => {
    setPopup({
      message1,
      message2: "",
      type: "info",
      ...options,
    });
  };
  const [isLock, setIsLock] = useState(false);
  const [isDraftEntry, setIsDraftEntry] = useState(false);
  const [submittingAction, setSubmittingAction] = useState("");
  const [switchResetCounter, setSwitchResetCounter] = useState(0);
  const initialLoadedPinRef = useRef({ pincode: "", hasLocation: false });
  const generateIdempotencyKey = () =>
    globalThis.crypto?.randomUUID?.() ||
    `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const draftIdempotencyKeyRef = useRef(generateIdempotencyKey());
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [pendingPaymentPlans, setPendingPaymentPlans] = useState([]);

  const onlinePaymentMode = [
    "CASH",
    "DEBIT CARD",
    "CREDIT CARD",
    "NET BANKING",
    "UPI",
    "WALLET",
    "CHEQUE",
  ];
  const [activedBackButton, setActivedBackButton] = useState(false);
  const [isBasicOpen, setIsBasicOpen] = useState(true);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [activeReminderId, setActiveReminderId] = useState(null);
  const [activeReminder, setActiveReminder] = useState(null);
  const [newReminderDraft, setNewReminderDraft] = useState({
    date: "",
    time: "",
    note: "",
    product: null,
    stages: null,
  });

  //CURRENT DATE FUNCTION
  function todaysDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const TodaysDate = `${year}-${month}-${day}`;
    // console.log("date", TodaysDate);
    return TodaysDate;
  }

  //ONLY TO MANAGE STATES COMING FROM OTHER ROUTES
  useEffect(() => {
    if (!state) {
      handleClientNewForm();
      return;
    }
    const fetchState = async () => {
      //   //COMING FROM SEARCHPAGE WHEN VIEW IT SINGLE RECORD OR MULTIPLE RECORD
      if (state?.from === "searchClient") {
        setTaskDetails(state?.selectedClients);
        setActivedBackButton(true);
      } else if (state?.from === "userConfiguration") {
        setTaskDetails(state?.selectedClients);
        setActivedBackButton(true);
      } else if (state?.from === "remainder") {
        setTaskDetails([state?.id]);
        setTaskId(state.taskId)
      } else if (state?.from === "assignWork") {
        setTaskDetails(state.ids);
        setTaskId(state.taskId)
      } else if (state?.from === "receipt" && state?.id) {
        setCurrentClientId(state.id);
      } else {
      }
      setIsNewDataEntry(false);
    };
    fetchState();
  }, [state]);

  useEffect(() => {
    const fetch = async () => {
      if (!taskDetails) return;
      if (taskDetails?.length > 0) {
        setTaskClientIdArray(taskDetails);
        setCurrentClientId(taskDetails[0]);
        setTaskIndex(0);
        setIsTaskMode(true);
        setClientCount(taskDetails.length);
      } else {
        const storeId = localStorage.getItem("lastClientId");
          if (storeId && /^C\d+$/i.test(storeId.trim())) {
            setIsDraftEntry(false);
            setCurrentClientId(storeId.trim());
          } else {
            const result = await axios.get(`${base_url}/raw-data/global-id`);
            const lastId = result.data.getLastId;
            const newId = `C${String(lastId).padStart(7, "0")}`;
            setCurrentClientId(newId);
            await handleClientNewForm();
          }
          setIsTaskMode(false);
        }
      };
      fetch();
    }, [taskDetails]);

  // -------------------------------------------------------------

  //FETCHING CLIENT DETAILS FROM WORKFLOW CLIENT API (CLIENT + ACTIVE REMINDER + RAW FALLBACK)
  useEffect(() => {
    if (!currentClientId) return;
    if (!currentClientId || /\(Draft\)/i.test(currentClientId)) return;

    const fetchClientDetails = async () => {
      setLoading(true);
      try {
        const res = await axios.get(
          `${base_url}/clients/workflow/${currentClientId}`
        );
        const payload = res.data?.data;

        const pending = payload?.pendingPayments || [];
        setPendingPaymentPlans(pending);
        const pendingSummary = pending
          .map((p) => `${p.product} (${p.billingType}): ₹${p.balanceAmount} left`)
          .join("\n");

        if (payload?.isSubscriber) {
          setIsLock(true);
          showPopup("User already exists in Subscriber DB.", {
            type: "warning",
            title: "Switch to User Page",
            message2: pendingSummary
              ? `Pending balances:\n${pendingSummary}`
              : "Do you want to open this client in User Page?",
            confirmText: "Switch to User Page",
            cancelText: "Stay Here",
            onConfirm: () => {
              setPopup(null);
              navigate("/userpage", {
                state: {
                  id: currentClientId,
                  from: "clientpage",
                },
              });
            },
          });
        } else if (pending.length > 0) {
          showPopup(pendingSummary, {
            type: "warning",
            title: "Incomplete Payment Alert",
            message2: "Click Pay Now to collect a recovery installment.",
            confirmText: "Pay Now",
            cancelText: "Close",
            onConfirm: () => {
              setPopup(null);
              ensureProductListLoaded();
              setIsPaymentModalOpen(true);
            },
          });
        }

        if (payload?.profile) {
          setIsNewDataEntry(false);
          setIsNewDataExist(false);
          setIsFreshEntry(payload.source === "raw");
          mapWorkflowClientDetails(payload);
        }
      } catch (err) {
        if (err?.response?.status !== 404) {
          console.log("Error fetching client details", err);
        }
        setLoading(false);
      }
    };
    fetchClientDetails();
  }, [currentClientId, refresh]);

  const mapWorkflowClientDetails = ({ profile, activeReminder }) => {
    const todayDate = todaysDate();
    const businessFields = [
      { label: "Business Name *", value: profile.businessNames?.[0] || "" },
      ...(profile.businessNames?.[1]
        ? [{ label: "Business Name 2", value: profile.businessNames[1] }]
        : []),
      ...(profile.businessNames?.[2]
        ? [{ label: "Business Name 3", value: profile.businessNames[2] }]
        : []),
    ];
    const mobiles = [
      { label: "Primary Number *", value: profile.mobiles?.[0] || "" },
      ...(profile.mobiles?.[1]
        ? [{ label: "Secondary Number", value: profile.mobiles[1] }]
        : []),
      ...(profile.mobiles?.[2]
        ? [{ label: "Tertiary Number", value: profile.mobiles[2] }]
        : []),
    ];
    const addresses = [
      { label: "Address 1", value: profile.addresses?.[0] || "" },
      ...(profile.addresses?.[1]
        ? [{ label: "Address 2", value: profile.addresses[1] }]
        : []),
      ...(profile.addresses?.[2]
        ? [{ label: "Address 3", value: profile.addresses[2] }]
        : []),
    ];
    const emails = [
      { label: "Email 1", value: profile.emails?.[0] || "" },
      ...(profile.emails?.[1]
        ? [{ label: "Email 2", value: profile.emails[1] }]
        : []),
      ...(profile.emails?.[2]
        ? [{ label: "Email 3", value: profile.emails[2] }]
        : []),
    ];

    setSelectedStageOptions(
      (profile.stages || []).map((stage) => ({
        label: stage.label,
        value: stage.value,
      }))
    );
    setSelectedUserProduct(profile.product || []);

    const mappedClient = {
      ...initialClientDetails,
      sr_no: profile.serialNo || "",
      clientId: profile.clientId,
      addresses,
      pincode: profile.pincode || "",
      district: profile.district || "",
      state: profile.state || "",
      country: profile.country || "INDIA",
      clientName: profile.clientName || "",
      bussinessNames: businessFields,
      followUpDate: profile.lastFollowUpDate || profile.expectedDate || todayDate,
      numbers: mobiles,
      emails,
      quotationShare: profile.quotationShare || "",
      expectedDate: activeReminder?.scheduledDate || profile.expectedDate || "",
      remarks: profile.lastRemark || "",
      callType: profile.lastCallType || "Out-bound",
      verifiedBy: profile.verifiedBy || "",
      basicInfoUpdatedBy: profile.basicInfoUpdatedBy || "",
      time: profile.lastFollowUpTime || "",
      label: profile.currentLabel || "",
      shopType: profile.shopType || "Retail",
      website: profile.website || "",
      isDefaulter: Boolean(profile.isDefaulter),
      database: profile.accountStatus === "Raw" ? "raw" : "Client",
      tracker: {
        ...initialClientDetails.tracker,
        ...(profile.tracker || {}),
      },
      additional: {
        ...initialClientDetails.additional,
        ...(profile.additional || {}),
      },
      amountDetails: {
        totalAmount: profile.amountDetails?.totalAmount || "",
        paidAmount: profile.amountDetails?.paidAmount || "",
        extraCharges: profile.amountDetails?.extraCharges || "",
        finalCost: profile.amountDetails?.finalCost || "",
        newAmount: 0,
        balanceAmount: profile.amountDetails?.balanceAmount || "",
        gst: profile.amountDetails?.gst || "",
        referenceId: profile.amountDetails?.referenceId || "",
        mode: profile.amountDetails?.mode || "",
      },
      completion: {
        receivedProduct:
          activeReminder?.product || profile?.product?.[0]?.label || "",
        status: activeReminder?.status === "Pending" ? "" : activeReminder?.status || "",
        newExpectedDate: activeReminder?.scheduledDate || "",
        newTime: activeReminder?.scheduledTime || "",
        newRemark: activeReminder?.note || "",
        newStage: activeReminder?.stage || "",
      },
    };

    setActiveReminderId(activeReminder?.id || null);
    setActiveReminder(activeReminder || null);
    setNewReminderDraft({
      date: "",
      time: "",
      note: "",
      product: null,
      stages: null,
    });
    if (activeReminder?.scheduledTime) {
      setGetSelectedTime(activeReminder.scheduledTime);
    }
    setVerifiedByEmploye(profile.verifiedBy || "");
    setIsDraftEntry(false);
    initialLoadedPinRef.current = {
      pincode: String(profile.pincode || "").trim(),
      hasLocation: Boolean(
        String(profile.district || "").trim() &&
        String(profile.state || "").trim()
      ),
    };
    setClientDetails(mappedClient);
    setOriginalData(JSON.parse(JSON.stringify(mappedClient)));
    setLoading(false);
    setQuotationYesNo(Boolean(profile.quotationShare && profile.quotationShare.trim() !== ""));

    if (profile.accountStatus === "Deactivated") {
      showPopup("Client is Deactivated", { type: "warning", title: "Deactivated Client" });
      setIsLock(true);
    } else {
      setIsLock(false);
    }
  };

  //WHEN PINCODE ENTER AUTO FETCH STATE,DISTRICT, DEBOUNCING USED [DONE]
  useEffect(() => {
    const trimmedPin = String(clientDetails.pincode || "").trim();
    if (!trimmedPin) {
      setVerifiedPincode("");
      return;
    }
    if (!/^\d{6}$/.test(trimmedPin)) {
      setVerifiedPincode("");
      return;
    }

    const delayDebounce = setTimeout(() => {
      if (
        initialLoadedPinRef.current.hasLocation &&
        trimmedPin === initialLoadedPinRef.current.pincode
      ) {
        setVerifiedPincode(trimmedPin);
        return;
      }

      const fetchPincodeDetails = async () => {
        try {
          const pincodeRes = await axios.get(
            `${base_url}/pincode/search-pincode`,
            {
              params: { pincode: trimmedPin },
            }
          );
          const pin = pincodeRes.data.results;
          setVerifiedPincode(trimmedPin);
          setClientDetails((prev) => ({
            ...prev,
            district: pin.district_db,
            state: pin.state_db,
            country: pin.country_db,
          }));
        } catch (err) {
          console.error("Error fetching pincodes:", err);
          setVerifiedPincode("");
          setClientDetails((prev) => ({
            ...prev,
            district: "",
            state: "",
          }));
          showPopup(
            err?.response?.data?.message ||
            "Pincode not found. !Please contact to superadmin",
            { type: "warning", title: "Invalid Pincode" }
          );
        }
      };
      fetchPincodeDetails();
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [clientDetails.pincode, currentClientId]);

  //CHECING RECORD ALREADY EXIST IN DB OR NOT [DONE]
  useEffect(() => {
    if (
      !loading &&
      isNewDataEntry &&
      clientDetails.bussinessNames?.length > 0 &&
      clientDetails.numbers[0]?.value !== "" &&
      clientDetails.emails?.length > 0 &&
      clientDetails.pincode?.trim().length === 6 &&
      clientDetails.state?.trim() &&
      clientDetails.district?.trim()
    ) {
      const debouncing = setTimeout(async () => {
        try {
          const result = await axios.post(
            `${base_url}/clients/check-already-exist`,
            {
              ...clientDetails,
              masterData: userLoginId,
            }
          );
          if (result?.data?.totalCount > 0) {
            setIsNewDataExist(true);
            setCheckDisplaySearchClients(true);
            setAllSearchClientData(result?.data);
            showPopup(result.data.message || "Client already exists in database", {
              type: "warning",
              title: "Duplicate Record",
            });
          } else {
            setIsNewDataExist(false);
          }
        } catch (err) {
          console.log("internal error", err);
        }
      }, 500);
      return () => {
        clearTimeout(debouncing);
      };
    }
  }, [
    clientDetails.bussinessNames,
    clientDetails.numbers,
    clientDetails.emails,
    clientDetails.pincode,
    clientDetails.state,
    clientDetails.district,
  ]);

  //TRACKER FOR ANY FIELD UPDATE OR NOT
  const deepEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  useEffect(() => {
    if (loading) return;
    setIsModified(!deepEqual(clientDetails, originalData));
  }, [clientDetails, originalData]);

  const extractBasicInfoSnapshot = (details = {}) => {
    const normalizeList = (raw, { lowerCase = false } = {}) =>
      (Array.isArray(raw) ? raw : Object.values(raw || {}))
        .map((item) => {
          const val =
            typeof item === "string" ? item.trim() : String(item?.value || "").trim();
          return lowerCase ? val.toLowerCase() : val;
        })
        .filter((val, idx) => idx === 0 || val !== "");

    return {
      clientName: String(details.clientName || "").trim(),
      bussinessNames: normalizeList(details.bussinessNames),
      numbers: normalizeList(details.numbers),
      emails: normalizeList(details.emails, { lowerCase: true }),
      addresses: normalizeList(details.addresses),
      website: String(details.website || "").trim(),
      pincode: String(details.pincode || "").trim(),
      district: String(details.district || "").trim(),
      state: String(details.state || "").trim(),
      country: String(details.country || "INDIA").trim(),
    };
  };

  const isBasicInfoDirty = useMemo(() => {
    if (isFreshEntry || !originalData?.clientId) return false;
    return (
      JSON.stringify(extractBasicInfoSnapshot(clientDetails)) !==
      JSON.stringify(extractBasicInfoSnapshot(originalData))
    );
  }, [clientDetails, originalData, isFreshEntry]);

  const effectiveVerifiedBy = isBasicInfoDirty ? "" : verifiedByEmployee;

  const handleSearchInput = (name, value) => {
    //console.log(name, value);
    setClientDetails((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  //TIMEPICKERHANDLER FOR TIME [DONE]
  const handleTimeChange = (time) => {
    if (!time || time === "HH:MM:SS AM/PM") {
      setGetSelectedTime("NA");
    } else {
      setGetSelectedTime(time);
    }
  };

  const handleSelectedUserProduct = (selectedOptions) => {
    setSelectedUserProduct(selectedOptions);
  };

  const handleSwichTo = () => {
    navigate("/userpage");
  };

  // FUNCTION FOR VERIFIRED SWITCH TOGGLE [DONE]
  const handleCheckboxChange = async () => {
    if (isBasicInfoDirty) {
      setSwitchResetCounter((prev) => prev + 1);
      showPopup(
        "Basic Information was modified. Please click Update first, then verify.",
        { type: "warning", title: "Save Basic Info First" }
      );
      return;
    }

    try {
      const result = await axios.put(
        `${base_url}/clients/workflow/${currentClientId}/verify`,
        {},
        {
          params: { userId: userLoginId?.userId },
        }
      );
      showPopup(result.data.message || "Client verified successfully", {
        type: "success",
      });
      setRefresh((prev) => !prev);
      setRefreshHistory((prev) => !prev);
    } catch (err) {
      console.log("internal error", err);
      setSwitchResetCounter((prev) => prev + 1);
      showPopup(
        err?.response?.data?.message || "Failed to verify client",
        { type: "error" }
      );
    }
  };

  // Shared pre-submit validation for Save & Update (contacts + pincode existence)
  const validateClientBeforeSubmit = async () => {
    if (!clientDetails.bussinessNames[0]?.value) {
      showPopup("First business name cannot be empty", {
        type: "warning",
        title: "Validation Required",
      });
      return false;
    }
    if (!clientDetails.numbers[0]?.value) {
      showPopup("First Mobile field cannot be empty", {
        type: "warning",
        title: "Validation Required",
      });
      return false;
    }
    if (clientDetails.numbers[0]?.value.length > 0 && clientDetails.numbers[0]?.value.length !== 10) {
      showPopup("First Mobile field must be 10 digits", {
        type: "warning",
        title: "Invalid Mobile Number",
      });
      return false;
    }
    if (clientDetails.numbers[1]?.value.length > 0 && clientDetails.numbers[1]?.value.length !== 10) {
      showPopup("Second Mobile field must be 10 digits", {
        type: "warning",
        title: "Invalid Mobile Number",
      });
      return false;
    }
    if (clientDetails.numbers[2]?.value.length > 0 && clientDetails.numbers[2]?.value.length !== 10) {
      showPopup("Third Mobile field must be 10 digits", {
        type: "warning",
        title: "Invalid Mobile Number",
      });
      return false;
    }

    const trimmedPin = String(clientDetails.pincode || "").trim();
    if (trimmedPin) {
      if (!/^\d{6}$/.test(trimmedPin)) {
        setVerifiedPincode("");
        showPopup("Pincode must be exactly 6 digits", {
          type: "warning",
          title: "Invalid Pincode",
        });
        return false;
      }
      if (verifiedPincode !== trimmedPin) {
        try {
          const pincodeRes = await axios.get(
            `${base_url}/pincode/search-pincode`,
            { params: { pincode: trimmedPin } }
          );
          const pin = pincodeRes.data.results;
          setVerifiedPincode(trimmedPin);
          setClientDetails((prev) => ({
            ...prev,
            district: pin.district_db,
            state: pin.state_db,
            country: pin.country_db,
          }));
        } catch (err) {
          setVerifiedPincode("");
          showPopup(
            err?.response?.data?.message ||
            "Pincode not found. !Please contact to superadmin",
            { type: "warning", title: "Invalid Pincode" }
          );
          return false;
        }
      }
    }
    return true;
  };

  //SAVE NEW CLIENT DETAILS IN CLIENT DB [DONE]
  const handleSaveClientDetails = async () => {
    if (submittingAction) return;
    if (isNewDataExist) {
      showPopup("Record already exists in database", {
        type: "warning",
        title: "Duplicate Record",
      });
      return;
    }
    setSubmittingAction("save");
    try {
      const isValid = await validateClientBeforeSubmit();
      if (!isValid) return;
      if (isNewDataEntry) {
        clientDetails.tracker.new_data_db = { completed: true };
      }
      clientDetails.tracker.new_calls_db = { completed: true };

      if (clientDetails.tracker.demo_db.completed === true) {
        clientDetails.tracker.leads_db = { completed: true };
      }

      const effectiveFollowUpDate =
        newReminderDraft.date || clientDetails.followUpDate;
      const effectiveFollowUpTime =
        newReminderDraft.time ||
        (getSelectedTime && getSelectedTime !== "HH:MM:SS AM/PM"
          ? getSelectedTime
          : "");

      const clientDetailsObj = {
        clientSerialNo: clientDetails.sr_no,
        clientId: clientDetails.clientId,
        clientSerialNo: isDraftEntry ? "" : clientDetails.sr_no,
        clientId: isDraftEntry ? "" : clientDetails.clientId,
        isNewEntry: isDraftEntry,
        idempotencyKey: isDraftEntry ? draftIdempotencyKeyRef.current : "",
        userId: userLoginId?.userId,
        bussinessNames: clientDetails.bussinessNames,
        clientName: clientDetails.clientName,
        numbers: clientDetails.numbers,
        emails: clientDetails.emails,
        website: clientDetails.website,
        addresses: clientDetails.addresses,
        pincode: clientDetails.pincode,
        district: clientDetails.district,
        state: clientDetails.state,
        country: clientDetails.country,
        assignBy: taskDetails?.assignBy_db || "NA",
        assignTo: taskDetails?.assignTo_db || userLoginId?.userId || "NA",
        product: selectedUserProduct?.map((prod) => ({
          label: prod.label,
          value: prod.value,
        })),
        stage: selectedStageOptions?.map((stage) => ({
          label: stage.label,
          value: stage.value,
        })),
        quotationShare: clientDetails.quotationShare,
        expectedDate: newReminderDraft.date || clientDetails.expectedDate,
        remarks: clientDetails.remarks,
        callType: clientDetails.callType,
        followUpDate: effectiveFollowUpDate,
        verifiedBy: clientDetails.verifiedBy,
        tracker: clientDetails.tracker,
        label: clientDetails.label,
        shopType: clientDetails.shopType,
        amountDetails: clientDetails.amountDetails,
        database: "Client",
        followUpTime: effectiveFollowUpTime,
        completion: clientDetails.completion,
        reminder: {
          id: activeReminderId,
          isFromReminder: state?.from === "remainder" || Boolean(activeReminderId),
          existingStatus: clientDetails.completion.status,
          date: newReminderDraft.date || clientDetails.expectedDate,
          time: effectiveFollowUpTime,
          note: newReminderDraft.note || clientDetails.completion.newRemark,
          stage:
            (newReminderDraft.stages ?? selectedStageOptions)
              ?.map((s) => s.label)
              .join(", "),
          receivedProduct:
            (newReminderDraft.product ?? selectedUserProduct)?.[0]?.label ||
            clientDetails.completion.receivedProduct,
          createNew: Boolean(newReminderDraft.date),
        },
        isFromReminder: state?.from === "remainder" || Boolean(activeReminderId),
        additional: clientDetails.additional,
        action: "Create",
      };

      const result = await axios.post(
        `${base_url}/clients/workflow`,
        {
          ...clientDetailsObj,
          taskId,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (result?.data?.success) {
        if (result?.data?.data?.promotedToSubscriber) {
          const savedPayload = result?.data?.data;
          const savedProfile = savedPayload?.profile;
          const resolvedClientId = savedProfile?.clientId || currentClientId;

          if (savedProfile?.clientId) {
            setIsDraftEntry(false);
            setIsFreshEntry(false);
            setIsNewDataEntry(false);
            setCurrentClientId(savedProfile.clientId);
            localStorage.setItem("lastClientId", savedProfile.clientId);
            mapWorkflowClientDetails(savedPayload);
            draftIdempotencyKeyRef.current = generateIdempotencyKey();
          }

          if (savedPayload?.promotedToSubscriber) {
            showPopup(
              result.data.message || "Client saved & converted to Subscriber User",
              {
                type: "success",
                title: "Converted to User Page",
                message2:
                  "Payment recorded. Switch to User Page to manage future AMC / recovery?",
                confirmText: "Switch to User Page",
                cancelText: "Stay Here",
                onConfirm: () => {
                  setPopup(null);
                  navigate("/userpage", {
                    state: { id: currentClientId, from: "clientpage" },
                    state: { id: resolvedClientId, from: "clientpage" },
                  });
                },
              }
            );
          } else {
            showPopup(result.data.message || "Client successfully saved", {
              type: "success",
            });
          }
        }

        setRefreshHistory((prev) => !prev);
        setIsNewDataEntry(false);
        setRefresh((prev) => !prev);
        if (!isDraftEntry) {
          setRefresh((prev) => !prev);
        }
      } catch (err) {
        console.log("internal err", err);
        if (err) {
          showPopup(
            err?.response?.data?.message || "Failed to save client details",
            { type: "error" }
          );
        }
      } finally {
        setSubmittingAction("");
      }
    };

    //UPDATE EXISTING CLIENT DETAILS IN CLIENT DB [DONE]
    const handleUpdateClientDetails = async () => {
      if (submittingAction) return;
      setSubmittingAction("update");
      try {
        const isValid = await validateClientBeforeSubmit();
        if (!isValid) return;
        clientDetails.tracker.new_calls_db = { completed: true };

        if (clientDetails.tracker.demo_db.completed === true) {
          clientDetails.tracker.leads_db = { completed: true };
        }

        const effectiveFollowUpDate =
          newReminderDraft.date || clientDetails.followUpDate;
        const effectiveFollowUpTime =
          newReminderDraft.time ||
          (getSelectedTime && getSelectedTime !== "HH:MM:SS AM/PM"
            ? getSelectedTime
            : "");

        const clientDetailsObj = {
          clientSerialNo: clientDetails.sr_no,
          clientId: clientDetails.clientId,
          clientSerialNo: isDraftEntry ? "" : clientDetails.sr_no,
          clientId: isDraftEntry ? "" : clientDetails.clientId,
          isNewEntry: isDraftEntry,
          idempotencyKey: isDraftEntry ? draftIdempotencyKeyRef.current : "",
          userId: userLoginId?.userId,
          bussinessNames: clientDetails.bussinessNames,
          clientName: clientDetails.clientName,
          numbers: clientDetails.numbers,
          emails: clientDetails.emails,
          website: clientDetails.website,
          addresses: clientDetails.addresses,
          pincode: clientDetails.pincode,
          district: clientDetails.district,
          state: clientDetails.state,
          country: clientDetails.country,
          assignBy: state?.assignBy_db || "NA",
          assignTo: state?.assignTo_db || userLoginId?.userId,
          product: selectedUserProduct.map((prod) => ({
            label: prod.label,
            value: prod.value,
          })),
          stage: selectedStageOptions.map((stage) => ({
            label: stage.label,
            value: stage.value,
          })),
          quotationShare: clientDetails.quotationShare,
          expectedDate: newReminderDraft.date || clientDetails.expectedDate,
          remarks: clientDetails.remarks,
          callType: clientDetails.callType,
          followUpDate: effectiveFollowUpDate,
          verifiedBy: isBasicInfoDirty ? "" : clientDetails.verifiedBy,
          database: "Client",
          label: clientDetails.label,
          tracker: clientDetails.tracker,
          completion: clientDetails.completion,
          amountDetails: clientDetails.amountDetails,
          followUpTime: effectiveFollowUpTime,
          reminder: {
            id: activeReminderId,
            isFromReminder: state?.from === "remainder" || Boolean(activeReminderId),
            existingStatus: clientDetails.completion.status,
            date: newReminderDraft.date || clientDetails.expectedDate,
            time: effectiveFollowUpTime,
            note: newReminderDraft.note || clientDetails.completion.newRemark,
            stage:
              (newReminderDraft.stages ?? selectedStageOptions)
                ?.map((s) => s.label)
                .join(", "),
            receivedProduct:
              (newReminderDraft.product ?? selectedUserProduct)?.[0]?.label ||
              clientDetails.completion.receivedProduct,
            createNew: Boolean(newReminderDraft.date),
          },
          isFromReminder: state?.from === "remainder" || Boolean(activeReminderId),
          additional: clientDetails.additional,
          action: "Update",
        };

        const result = await axios.put(
          `${base_url}/clients/workflow/${currentClientId}`,
          {
            ...clientDetailsObj,
            taskId,
          }
        );

        if (result?.data?.success) {
          if (result?.data?.data?.promotedToSubscriber) {
            showPopup(
              result.data.message ||
              "Client updated & converted to Subscriber User",
              {
                type: "success",
                title: "Converted to User Page",
                message2:
                  "Payment recorded. Switch to User Page to manage future AMC / recovery?",
                confirmText: "Switch to User Page",
                cancelText: "Stay Here",
                onConfirm: () => {
                  setPopup(null);
                  navigate("/userpage", {
                    state: { id: currentClientId, from: "clientpage" },
                  });
                },
              }
            );
          } else {
            showPopup(
              result.data.message || "Client details updated successfully",
              { type: "success" }
            );
          }
        }
        setRefreshHistory((prev) => !prev);
        setRefresh((prev) => !prev);
        setIsNewDataEntry(false);
      } catch (err) {
        console.log("internal error", err);
        showPopup(
          err?.response?.data?.message || "Failed to update client details",
          { type: "error" }
        );
      } finally {
        setSubmittingAction("");
      }
    };

    // THIS SET TRACKER COMPLETED FIELDS TO TRUE [DONE]
    const handleStageChange = (selectedOptions) => {
      const updatedOptions = [...(selectedOptions || [])];
      setSelectedStageOptions(updatedOptions);
      const selectedStageValues = updatedOptions.map((item) => item.value);

      setClientDetails((prev) => {
        const updatedTracker = { ...(prev.tracker || {}) };
        Object.keys(updatedTracker).forEach((key) => {
          updatedTracker[key] = {
            completed: selectedStageValues.includes(key),
          };
        });

        return {
          ...prev,
          tracker: updatedTracker,
        };
      });
    };

    //FUNCTION FOR FETCH ALL CLIENT DATA USING SEARCH BUTTON [DONE]
    const handleAllSearchClientData = async () => {
      try {
        const typedClientId = String(clientDetails.clientId || "").trim();
        const rawTypedClientId = String(clientDetails.clientId || "").trim();
        const typedClientId = /\(Draft\)/i.test(rawTypedClientId)
          ? ""
          : rawTypedClientId;
        const loadedClientId = String(
          originalData?.clientId || currentClientId || ""
        ).trim();
        const isSearchingSpecificId =
          Boolean(typedClientId) && typedClientId !== loadedClientId;

        const params = isSearchingSpecificId
          ? {
            clientId: typedClientId,
            userId: userLoginId?.userId || "",
          }
          : {
            name: clientDetails.clientName || "",
            opticalName: clientDetails.bussinessNames?.[0]?.value || "",
            mobile: clientDetails.numbers?.[0]?.value || "",
            address: clientDetails.addresses?.[0]?.value || "",
            email: clientDetails.emails?.[0]?.value || "",
            pincode: clientDetails.pincode || "",
            district: clientDetails.district || "",
            state: clientDetails.state || "",
            clientId: typedClientId,
            userId: userLoginId?.userId || "",
          };

        const result = await axios.get(
          `${base_url}/clients/search-allclient-match`,
          { params }
        );
        setAllSearchClientData(result.data);
      } catch (err) {
        console.log("internal error", err);
        showPopup(err?.response?.data?.message || "Search failed", {
          type: "error",
        });
      }
    };

    const handleClientIdClick = (clickId) => {
      setIsNewDataEntry(false);
      setIsNewDataExist(false);
      setCurrentClientId(clickId);
    };

    // RESET ALL STATES [DONE]
    const handleNewVisit = () => {
      setSelectedUserProduct([]);
      setSelectedStageOptions([]);
      handleTimeChange("HH:MM:SS AM/PM");
      setQuotationYesNo(false);
      setClientDetails((prev) => ({
        ...prev,
        followUpTime: "",
        expectedDate: "",
        remarks: "",
        callType: "",
        quotationShare: "",
        label: "",
        completion: {
          receivedProduct: "",
          status: "",
          newExpectedDate: "",
          newTime: "",
          newRemark: "",
          newStage: "",
        },
        tracker: {
          ...initialClientDetails.tracker,
        },
        additional: {
          ...initialClientDetails.additional,
        },
        amountDetails: {
          totalAmount: "",
          paidAmount: "",
          extraCharges: "",
          finalCost: "",
          newAmount: "",
          balanceAmount: "",
        },
      }));
    };

    const goToBack = (from) => {
      if (state?.from === "searchClient") {
        navigate("/search-client");
      }
      if (state?.from === "userConfiguration") {
        navigate("/");
      }
    };

    //DEACTIVATE CLIENT [DONE]
    const confirmDeactivateClient = async () => {
      if (submittingAction || !currentClientId) return;
      setSubmittingAction("deactivate");
      try {
        const result = await axios.put(
          `${base_url}/clients/workflow/${currentClientId}/deactivate`,
          { userId: userLoginId?.userId }
        );
        setActiveReminder(null);
        setActiveReminderId(null);
        showPopup(result.data.message || "Client deactivated", {
          type: "success",
        });
        setRefresh((prev) => !prev);
        setRefreshHistory((prev) => !prev);
      } catch (err) {
        console.log("internal error", err);
        showPopup(
          err?.response?.data?.message || "Failed to deactivate client",
          { type: "error" }
        );
      } finally {
        setSubmittingAction("");
      }
    };

    const handleDeactive = () => {
      if (submittingAction || isLock || !currentClientId || isNewDataEntry) return;
      const label =
        clientDetails.bussinessNames?.[0]?.value || clientDetails.clientName;
      showPopup(
        `Are you sure you want to deactivate ${currentClientId}${label ? ` (${label})` : ""}?`,
        {
          type: "warning",
          title: "Confirm Deactivation",
          message2:
            "Deactivating locks this client record and cancels any pending reminders.",
          confirmText: "Yes, Deactivate",
          cancelText: "Cancel",
          onConfirm: () => {
            setPopup(null);
            confirmDeactivateClient();
          },
        }
      );
    };

    // ADDITIONAL FIELD LIKE SHOPCLOSE, CALL CUT, INVALID NO. HANDLE HERE [DONE]
    const handleAdditionalFields = (name, value) => {
      const isChecked = value;
      setClientDetails((prev) => ({
        ...prev,
        additional: {
          ...prev.additional,
          [name]: isChecked,
        },
      }));
    };

    //CREATE NEW FORM FOR CLIENT DB
    const handleClientNewForm = async () => {
      try {
        const result = await axios.get(`${base_url}/raw-data/global-id`);
        const lastSrno = result.data.getLastId;
        const getClientId = `C${String(lastSrno).padStart(7, "0")}`;
        const previewClientId = `C${String(lastSrno).padStart(7, "0")}`;
        const draftSrNo = `${lastSrno}*`;
        const draftClientId = `${previewClientId} (Draft)`;
        const TodaysDate = new Date().toISOString().split("T")[0];
        draftIdempotencyKeyRef.current = generateIdempotencyKey();

        setClientDetails({
          ...initialClientDetails,
          clientId: getClientId,
          sr_no: lastSrno,
          clientId: draftClientId,
          sr_no: draftSrNo,
          followUpDate: TodaysDate,
          bussinessNames: [{ label: "Business Name", value: "" }],
          numbers: [{ label: "Primary Number", value: "" }],
          emails: [{ label: "Email 1", value: "" }],
          addresses: [{ label: "Address 1", value: "" }],
          assign: { assignBy: "", assignTo: "" },
        });

        setCurrentClientId(getClientId);
        setCurrentClientId("");
        setIsDraftEntry(true);
        setActiveReminderId(null);
        setActiveReminder(null);
        setNewReminderDraft({
          date: "",
          time: "",
          note: "",
          product: null,
          stages: null,
        });
        setIsFreshEntry(true);
        setIsNewDataEntry(true);
        setIsNewDataExist(false);
        setIsLock(false);
        setVerifiedByEmploye("");
        setVerifiedPincode("");
        initialLoadedPinRef.current = { pincode: "", hasLocation: false };
        setQuotationYesNo(false);
        setPendingPaymentPlans([]);
        setSelectedStageOptions([]);
        setSelectedUserProduct([]);
        handleTimeChange("HH:MM:SS AM/PM");
      } catch (err) {
        console.log("internal errro", err);
      }
    };

    // ======================================================



    const handlePaymentReceipt = async (id) => {
      if (!id) return;
      try {
        const result = await axios.get(`${base_url}/payment/receipt/${id}`);
        const paymentData = result.data.result || [];
        navigate(`/receipt?clientId=${encodeURIComponent(id)}`, {
          state: {
            paymentData,
            clientId: id,
            clientName: clientDetails.clientName,
            businessName: clientDetails.bussinessNames?.[0]?.value || "",
            returnTo: "/client-page",
            from: "payment-receipt",
            label: "Payment Transactions",
          },
        });
      } catch (err) {
        console.log("internal err", err);
      }
    };

    //POINTER TO MOVE NEXT
    const handleNextClientDetails = () => {
      setIsDraftEntry(false);
      if (isTaskMode === true) {
        if (currentClientCount + 1 > clientCount) {
          return;
        }
        if (taskIndex < taskClientIdArray.length - 1) {
          const newIndex = taskIndex + 1;
          setTaskIndex(newIndex);
          setCurrentClientCount(newIndex + 1);
          setCurrentClientId(taskClientIdArray[newIndex]);
        }
      } else {
        const id = localStorage.getItem("lastClientId");
        if (id) {
          const currentIdNumber = parseInt(id.replace("C", ""));
          const nextCount = currentIdNumber + 1;
          const nextId = `C${String(nextCount).padStart(7, "0")}`;
          setCurrentClientId(nextId);
          localStorage.setItem("lastClientId", nextId);
        } else {
          const currentIdNumber = parseInt(currentClientId.replace("C", ""));
          const nextCount = currentIdNumber + 1;
          const nextId = `C${String(nextCount).padStart(7, "0")}`;
          setCurrentClientId(nextId);
          localStorage.setItem("lastClientId", nextId);
        }
        console.log("lastClient save in localstorage", currentClientId);
      }
      setIsUnsavedNewForm(false);
      handleTimeChange("HH:MM:SS AM/PM");
      setIsUserDB(false);
      setIsNewDataEntry(false)
    };

    //POINTER TO MOVE PREVIOUSz
    const handlePrevClientDetails = () => {
      setIsDraftEntry(false);
      if (isTaskMode) {
        if (taskIndex > 0) {
          const newIndex = taskIndex - 1;
          setTaskIndex(newIndex);
          setCurrentClientId(taskClientIdArray[newIndex]);
          setCurrentClientCount(newIndex + 1);
        }
      } else {
        const id = localStorage.getItem("lastClientId");
        if (id) {
          const currentIdNumber = parseInt(id.replace("C", ""));
          if (currentIdNumber <= 1) return;
          const nextCount = currentIdNumber - 1;
          const nextId = `C${String(nextCount).padStart(7, "0")}`;
          setCurrentClientId(nextId);
          localStorage.setItem("lastClientId", nextId);
        }
      }

      setIsUnsavedNewForm(false);
      handleTimeChange("HH:MM:SS AM/PM");
      setIsUserDB(false);
      setIsNewDataEntry(false)
    };

    // Clear unused legacy calculation methods; PaymentModal owns amount math
    return (
      <>
        <div className={styles.main}>
          <div className={styles.content}>
            <header className={styles.header}>
              <div className={styles.serialdiv}>
                <label htmlFor="">SrNo</label>
                <input type="text" value={clientDetails.sr_no} readOnly={true} />
                <input
                  type="text"
                  value={clientDetails.sr_no}
                  className={isDraftEntry ? styles.draftBadgeInput : ""}
                  readOnly={true}
                />
                <input
                  type="text"
                  value={clientDetails.clientId}
                  className={isDraftEntry ? styles.draftBadgeInput : ""}
                  onChange={(e) => {
                    handleSearchInput("clientId", e.target.value);
                    if (isDraftEntry && /\(Draft\)/i.test(clientDetails.clientId)) {
                      const nextVal = e.target.value.replace(/\s*\(Draft\)/gi, "");
                      handleSearchInput("clientId", nextVal);
                    } else {
                      handleSearchInput("clientId", e.target.value);
                    }
                  }}
                />
              </div>
              <div className={styles.heading}>
                <h2>
                  <strong>Client</strong> Details
                </h2>
                {(clientDetails.label === "Hot" ||
                  clientDetails.label === "Interested") && (
                    <span
                      title={
                        clientDetails.label === "Hot"
                          ? "Hot Client"
                          : "Interested Client"
                      }
                      className={`${styles.hotRingWrap} ${clientDetails.label === "Hot"
                        ? styles.hotRingHot
                        : styles.hotRingNormal
                        }`}
                    >
                      <FaUserClock className={styles.hoticon} />
                    </span>
                  )}
              </div>
              <div className={styles.db}>
                {(clientDetails.isDefaulter ||
                  clientDetails.completion?.status === "Defaulter") && (
                    <span
                      className={styles.defaulterHeaderBadge}
                      title="This client is currently marked as Defaulter"
                    >
                      Defaulter
                    </span>
                  )}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-around",
                    gap: "10px",
                  }}
                >
                  <span className={styles.verified}>
                    {effectiveVerifiedBy ? (
                      <span
                        style={{
                          display: "flex",
                          gap: "10px",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        Verified by {effectiveVerifiedBy}
                        <BsShieldCheck
                          style={{
                            color: "green",
                            backgroundColor: "white",
                            fontSize: "18px",
                            borderRadius: "20px",
                          }}
                        />
                      </span>
                    ) : (
                      <span
                        style={{
                          display: "flex",
                          gap: "10px",
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: "white",
                        }}
                      >
                        Not Verified
                        <BsShieldX
                          style={{
                            color: "red",
                            backgroundColor: "white",
                            fontSize: "18px",
                            borderRadius: "20px",
                          }}
                        />
                      </span>
                    )}
                  </span>
                  {(userLoginId?.roleType === "Superadmin" ||
                    userLoginId?.roleType === "Admin") &&
                    !effectiveVerifiedBy && (
                      <SwitchToggle
                        key={`${currentClientId || "new"}-${switchResetCounter}`}
                        setVerifiedByEmploye={handleCheckboxChange}
                      />
                    )}
                </div>
                <div className={styles.followupdiv}>
                  <label htmlFor="">Next Follow Up</label>
                  <span>
                    <FaRegCalendar />
                    {clientDetails.followUpDate || "--"}
                  </span>
                  <span>
                    <FaRegClock />
                    {clientDetails.time && clientDetails.time !== "NA"
                      ? clientDetails.time
                      : "--:--"}
                  </span>
                </div>
              </div>
            </header>

            <div className={styles.formlayout}>
              <div
                className={`${styles.heading2} ${!isBasicOpen ? styles.heading2Collapsed : ""
                  }`}
              >
                <h4>Basic Information</h4>
                <div className={styles.basicHeaderRight}>
                  <span
                    className={styles.basicUpdatedMeta}
                    title="User who last updated Basic Information"
                  >
                    Last Updated By:{" "}
                    <strong>{clientDetails.basicInfoUpdatedBy || "NA"}</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.collapseBtn}
                    onClick={() => setIsBasicOpen((prev) => !prev)}
                    title={
                      isBasicOpen
                        ? "Collapse Basic Information"
                        : "Expand Basic Information"
                    }
                  >
                    {isBasicOpen ? <LuMinus /> : <LuPlus />}
                  </button>
                </div>
              </div>
              <div
                className={styles.basicBody}
                style={{ display: isBasicOpen ? "flex" : "none" }}
              >
                <div className={styles["top-basic-row"]}>
                  <div className={styles["basic-form-name"]}>
                    <CustomInput
                      type={"text"}
                      label={"Client Name *"}
                      name={"clientName"}
                      id={"clientName"}
                      value={clientDetails.clientName}
                      onChange={(e) => {
                        handleSearchInput("clientName", e.target.value);
                      }}
                      placeholder={"Enter Client Name"}
                      required={false}
                    />
                  </div>
                </div>
                <div className={styles["addfield-div"]}>
                  <div className={styles.addfield}>
                    <AddField
                      fieldType={"text"}
                      initialLabel={"Bussiness Name *"}
                      initialFields={clientDetails.bussinessNames}
                      onChange={(values) => {
                        const businessNames = values;
                        setClientDetails((prev) => ({
                          ...prev,
                          bussinessNames: businessNames,
                        }));
                      }}
                    />
                  </div>
                  <div className={styles.addfield}>
                    <AddField
                      userProduct={userProductList}
                      clientObj={{
                        name: clientDetails?.clientName || "",
                        clientNumber: clientDetails?.numbers || [],
                      }}
                      fieldType={"number"}
                      initialLabel={"Primary Number *"}
                      initialFields={clientDetails.numbers}
                      onChange={(values) => {
                        setClientDetails((prev) => ({
                          ...prev,
                          numbers: values,
                        }));
                      }}
                    />
                  </div>
                  <div className={styles.addfield}>
                    <AddField
                      fieldType={"email"}
                      initialLabel={"Email 1"}
                      initialFields={clientDetails.emails}
                      onChange={(values) => {
                        setClientDetails((prev) => ({
                          ...prev,
                          emails: values,
                        }));
                      }}
                    />
                  </div>
                  <div className={styles.addfield}>
                    <AddField
                      fieldType={"text"}
                      initialLabel={"Address 1"}
                      initialFields={clientDetails.addresses}
                      onChange={(values) => {
                        setClientDetails((prev) => ({
                          ...prev,
                          addresses: values,
                        }));
                      }}
                    />
                  </div>
                </div>
                <div className={styles["other-fields1"]}>
                  <div className={styles["other-fields1-inner"]}>
                    <CustomInput
                      type={"text"}
                      label={"Assign By"}
                      name={"assign_by"}
                      id={"assign_by"}
                      value={state?.assignBy || "NA"}
                      readOnly={true}
                      onChange={(e) => {
                        handleSearchInput("assignBy", e.target.value);
                      }}
                      required={false}
                    />
                    <CustomInput
                      type={"text"}
                      label={"Assign To"}
                      name={"assign_to"}
                      id={"assign_to"}
                      value={state?.assignTo || userLoginId?.userId}
                      readOnly={true}
                      onChange={(e) => {
                        handleSearchInput("assignTo", e.target.value);
                      }}
                      required={false}
                    />
                  </div>
                  <CustomInput
                    type={"text"}
                    label={"Website"}
                    name={"website"}
                    id={"website"}
                    value={clientDetails.website}
                    onChange={(e) => {
                      handleSearchInput("website", e.target.value);
                    }}
                    placeholder={"Enter Website"}
                    required={false}
                  />
                </div>
                <div className={styles["other-fields2"]}>
                  <CustomInput
                    type={"number"}
                    label={"Pincode"}
                    name={"pincode"}
                    id={"pincode"}
                    value={clientDetails.pincode}
                    onChange={(e) => {
                      handleSearchInput("pincode", e.target.value);
                    }}
                    placeholder={"Enter pincode"}
                    required={false}
                  />
                  <CustomInput
                    type={"text"}
                    label={"District"}
                    name={"district"}
                    id={"district"}
                    value={clientDetails.district}
                    onChange={(e) => {
                      handleSearchInput("district", e.target.value);
                    }}
                    placeholder={"Enter district"}
                    required={false}
                  />
                  <CustomInput
                    type={"text"}
                    label={"State"}
                    name={"state"}
                    id={"state"}
                    value={clientDetails.state}
                    onChange={(e) => {
                      handleSearchInput("state", e.target.value);
                    }}
                    placeholder={"Enter state"}
                    required={false}
                  />
                  <CustomInput
                    type={"text"}
                    label={"Country"}
                    name={"country"}
                    id={"country"}
                    value={clientDetails.country}
                    onChange={(e) => {
                      handleSearchInput("country", e.target.value);
                    }}
                    placeholder={"Enter Country"}
                    required={false}
                  />{" "}
                </div>
              </div>
            </div>

            <div className={styles.formlayout}>
              {/* //=========================VISIT & FEEDBACK================================ */}

              <div className={styles.feedback}>
                <div className={styles["feedback-title-group"]}>
                  <h4>Visit &amp; Feedback</h4>
                  {(state?.from === "remainder" ||
                    activeReminder ||
                    newReminderDraft.date ||
                    (newReminderDraft.time &&
                      newReminderDraft.time !== "HH:MM:SS AM/PM")) && (() => {
                        const isDraft = Boolean(
                          newReminderDraft.date ||
                          (newReminderDraft.time &&
                            newReminderDraft.time !== "HH:MM:SS AM/PM")
                        );
                        const pillProduct = isDraft
                          ? (newReminderDraft.product ?? selectedUserProduct)?.[0]
                            ?.label
                          : activeReminder?.product ||
                          clientDetails.completion.receivedProduct ||
                          selectedUserProduct?.[0]?.label;
                        const pillStage = isDraft
                          ? (newReminderDraft.stages ?? selectedStageOptions)
                            ?.map((s) => s.label)
                            .join(", ")
                          : activeReminder?.stage ||
                          clientDetails.completion.newStage ||
                          selectedStageOptions?.map((s) => s.label).join(", ");
                        const pillDate = isDraft
                          ? newReminderDraft.date
                          : activeReminder?.scheduledDate ||
                          clientDetails.completion.newExpectedDate;
                        const pillTime = isDraft
                          ? newReminderDraft.time &&
                            newReminderDraft.time !== "HH:MM:SS AM/PM"
                            ? newReminderDraft.time
                            : ""
                          : activeReminder?.scheduledTime || "";

                        const formattedDate = pillDate
                          ? /^\d{4}-\d{2}-\d{2}$/.test(pillDate)
                            ? pillDate.split("-").reverse().join("/")
                            : pillDate
                          : "";
                        const pillParts = [
                          pillProduct,
                          pillStage,
                          formattedDate,
                          pillTime,
                        ].filter(Boolean);

                        return (
                          <button
                            type="button"
                            className={styles.reminderSummaryPill}
                            onClick={() => {
                              ensureProductListLoaded();
                              setIsReminderModalOpen(true);
                            }}
                            title="Edit Follow-up Reminder"
                          >
                            <MdOutlineNotificationsActive />
                            <span>
                              <strong>
                                {isDraft
                                  ? "New Reminder:"
                                  : activeReminder?.status &&
                                    activeReminder.status !== "Pending"
                                    ? `Reminder (${activeReminder.status}):`
                                    : "Pending Reminder:"}
                              </strong>{" "}
                              {pillParts.join(" • ") || "Not set"}
                            </span>
                          </button>
                        );
                      })()}
                  {(Number(clientDetails.amountDetails?.newAmount) > 0 ||
                    pendingPaymentPlans.length > 0) && (
                      <button
                        type="button"
                        className={
                          Number(clientDetails.amountDetails?.newAmount) > 0
                            ? styles.paymentReadyPill
                            : styles.paymentPendingPill
                        }
                        onClick={() => {
                          ensureProductListLoaded();
                          setIsPaymentModalOpen(true);
                        }}
                        title="Open Payment Details"
                      >
                        <MdPayments />
                        {Number(clientDetails.amountDetails?.newAmount) > 0 ? (
                          <span>
                            <strong>Payment:</strong>{" "}
                            {clientDetails.amountDetails.product ||
                              selectedUserProduct?.[0]?.label}{" "}
                            • ₹{clientDetails.amountDetails.newAmount} (
                            {clientDetails.amountDetails.mode})
                          </span>
                        ) : (
                          <span>
                            <strong>Pending Dues:</strong>{" "}
                            {pendingPaymentPlans
                              .map((p) => `${p.product} ₹${p.balanceAmount} left`)
                              .join(" • ")}
                          </span>
                        )}
                      </button>
                    )}
                </div>
                <div className={styles["feedback-actions"]}>
                  <div className={styles["feedback-btndiv"]}>
                    <button
                      type="button"
                      className={styles.reminderBtn}
                      onClick={() => {
                        ensureProductListLoaded();
                        setIsReminderModalOpen(true);
                      }}
                    >
                      <MdOutlineNotificationsActive />
                      <span>
                        {activeReminder || newReminderDraft.date
                          ? "+ Set New Reminder"
                          : "+ Set Reminder"}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={styles.addPaymentBtn}
                      onClick={() => {
                        ensureProductListLoaded();
                        setIsPaymentModalOpen(true);
                      }}
                    >
                      + Add Payment
                    </button>
                    <button onClick={handleNewVisit}>+ New Visit</button>
                  </div>
                </div>
              </div>

              {/* //================================= UNIFIED VISIT & FOLLOW-UP
            ============================================================= */}

              <div className={styles["feedback-layout"]}>
                <div>
                  <label htmlFor="">Product</label>
                  <CustomSelect
                    options={userProductList}
                    value={selectedUserProduct}
                    isMulti={false}
                    onOpen={ensureProductListLoaded}
                    isLoading={isLoadingProducts}
                    onChange={(selectedOptions) => {
                      handleSelectedUserProduct(selectedOptions);
                    }}
                  />
                </div>

                <div className={styles.quo}>
                  <label>Quotation Share %</label>
                  <div className={styles.quoRow}>
                    <span>
                      <label htmlFor="yes" className={styles.radioLabel}>
                        <input
                          type="radio"
                          name="quotation"
                          id="yes"
                          value="yes"
                          checked={quotationYesNo === true}
                          onChange={() => {
                            setQuotationYesNo(true);
                          }}
                        />
                        Y
                      </label>
                      <label htmlFor="no" className={styles.radioLabel}>
                        <input
                          type="radio"
                          name="quotation"
                          id="no"
                          value="no"
                          checked={quotationYesNo === false}
                          onChange={() => {
                            setQuotationYesNo(false);
                            handleSearchInput("quotationShare", "");
                          }}
                        />
                        N
                      </label>
                    </span>

                    {quotationYesNo && (
                      <input
                        type="text"
                        placeholder="%"
                        value={clientDetails.quotationShare}
                        onChange={(e) => {
                          handleSearchInput("quotationShare", e.target.value);
                        }}
                      />
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="">Stage</label>

                  <CustomSelect
                    options={stageOptions}
                    value={selectedStageOptions}
                    onChange={(selected) => {
                      //console.log("selected staget", selected);
                      handleStageChange(selected);
                    }}
                    isMulti={true}
                    showSelectedLabels={true}
                  />
                </div>
                <div>
                  <label htmlFor="">Call Type</label>
                  <select
                    name=""
                    id=""
                    className={styles.customselect}
                    value={clientDetails.callType}
                    onChange={(e) => {
                      const selectCallType = e.target.value;
                      if (selectCallType === "Out-bound") {
                        setClientDetails((prev) => ({
                          ...prev,
                          tracker: {
                            ...prev.tracker,
                            out_bound_db: {
                              completed: true,
                              completedDate: new Date().toLocaleDateString(
                                "en-GB"
                              ),
                            },
                          },
                        }));
                      } else if (selectCallType === "In-bound") {
                        setClientDetails((prev) => ({
                          ...prev,
                          tracker: {
                            ...prev.tracker,
                            in_bound_db: {
                              completed: true,
                              completedDate: new Date().toLocaleDateString(
                                "en-GB"
                              ),
                            },
                          },
                        }));
                      }
                      handleSearchInput("callType", e.target.value);
                    }}
                  >
                    <option value="Out-bound">Out-bound</option>
                    <option value="In-bound">In-bound</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="">Status</label>
                  <select
                    name=""
                    id=""
                    className={styles.customselect}
                    value={clientDetails.completion.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value;
                      setClientDetails((prev) => ({
                        ...prev,
                        completion: {
                          ...prev.completion,
                          status: nextStatus,
                        },
                      }));
                      if (
                        nextStatus === "Postponed" ||
                        nextStatus === "Rescheduled"
                      ) {
                        setIsReminderModalOpen(true);
                      }
                    }}
                  >
                    <option value="">--Select--</option>
                    <option value="Done">Done</option>
                    <option value="Postponed">Postponed</option>
                    <option value="Cancel">Cancel</option>
                    <option value="Defaulter">Defaulter</option>
                    <option value="Dispatched">Dispatched</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="">Label</label>
                  <select
                    name=""
                    id=""
                    className={styles.customselect}
                    value={clientDetails.label}
                    onChange={(e) => {
                      handleSearchInput("label", e.target.value);
                    }}
                  >
                    <option value="">--Select--</option>
                    <option value="Hot">Hot</option>
                    <option value="Interested">Interested</option>
                    <option value="Less Interested">Less Interested</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="">Shop Type</label>
                  <select
                    name=""
                    id=""
                    className={styles.customselect}
                    value={clientDetails.shopType}
                    onChange={(e) => {
                      handleSearchInput("shopType", e.target.value);
                    }}
                  >
                    <option value="Retail">Retail</option>
                    <option value="Whole Saler">Whole Saler</option>
                    <option value="Fitter">Fitter</option>
                  </select>
                </div>
                <div className={styles.remarkdiv}>
                  <label htmlFor="">Remark</label>
                  <textarea
                    className={styles["remarks-field"]}
                    value={clientDetails.remarks}
                    onChange={(e) => {
                      handleSearchInput("remarks", e.target.value);
                    }}
                  ></textarea>
                </div>
              </div>
              <div className={styles.quickfeed}>
                <label htmlFor="shopClose">
                  <input
                    type="checkbox"
                    id="shopClose"
                    checked={!!clientDetails.additional.shopClose}
                    onChange={(e) => {
                      handleAdditionalFields("shopClose", e.target.checked);
                    }}
                  />{" "}
                  Shop Close
                </label>
                <label htmlFor="invalid">
                  <input
                    type="checkbox"
                    id="invalid"
                    checked={!!clientDetails.additional.invalidNumber}
                    onChange={(e) => {
                      handleAdditionalFields("invalidNumber", e.target.checked);
                    }}
                  />{" "}
                  Invalid Number
                </label>
                <label htmlFor="cut">
                  <input
                    type="checkbox"
                    id="cut"
                    checked={!!clientDetails.additional.callCut}
                    onChange={(e) => {
                      handleAdditionalFields("callCut", e.target.checked);
                    }}
                  />{" "}
                  Call Cut
                </label>
                <label htmlFor="busy">
                  <input
                    type="checkbox"
                    id="busy"
                    checked={!!clientDetails.additional.callBusy}
                    onChange={(e) => {
                      handleAdditionalFields("callBusy", e.target.checked);
                    }}
                  />{" "}
                  Call Busy
                </label>
                <label htmlFor="using">
                  <input
                    type="checkbox"
                    id="using"
                    checked={!!clientDetails.additional.softwareAlreadyUsing}
                    onChange={(e) => {
                      handleAdditionalFields(
                        "softwareAlreadyUsing",
                        e.target.checked
                      );
                    }}
                  />{" "}
                  Already have software
                </label>
                <label htmlFor="not-require">
                  <input
                    type="checkbox"
                    id="not-require"
                    checked={!!clientDetails.additional.notRequire}
                    onChange={(e) => {
                      handleAdditionalFields("notRequire", e.target.checked);
                    }}
                  />{" "}
                  Not require
                </label>
                <label htmlFor="call-later">
                  <input
                    type="checkbox"
                    id="call-later"
                    checked={!!clientDetails.additional.callLater}
                    onChange={(e) => {
                      handleAdditionalFields("callLater", e.target.checked);
                    }}
                  />{" "}
                  Call later/Busy
                </label>
                <label htmlFor="senior-call">
                  <input
                    type="checkbox"
                    id="senior-call"
                    checked={!!clientDetails.additional.seniorWillCall}
                    onChange={(e) => {
                      handleAdditionalFields("seniorWillCall", e.target.checked);
                    }}
                  />{" "}
                  Senior will call/Senior not available
                </label>
              </div>
              <div className={styles.btn}>
                <div
                  className={styles["arrow-icon"]}
                  style={{
                    position: "relative",
                    backgroundColor:
                      currentClientCount - 1 === 0 ? "lightgray" : "",
                  }}
                  onClick={handlePrevClientDetails}
                >
                  {isTaskMode && (
                    <span
                      style={{
                        position: "absolute",
                        top: "0",
                        left: "0",
                        width: "15px",
                        height: "15px",
                        background: "red",
                        borderRadius: "100%",
                        fontSize: "12px",
                        color: "white",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {currentClientCount - 1}
                    </span>
                  )}
                  <FaAngleLeft />
                  <span>Previous</span>
                </div>
                <button
                  type="button"
                  className={styles.refreshBtn}
                  onClick={() => {
                    handleSwichTo();
                  }}
                >
                  <HiOutlineRefresh />
                  <span>Refresh</span>
                </button>
                <button
                  // disabled={!checkPermissionManagement?.create_P}
                  onClick={() => {
                    handleClientNewForm();
                    setIsNewDataEntry(true);
                  }}
                >
                  + New
                </button>
                {isFreshEntry && (
                  <button
                    className={styles.btnWithSpinner}
                    disabled={isUserDB === true || Boolean(submittingAction)}
                    style={
                      isUserDB === true || Boolean(submittingAction)
                        ? { background: "gray", opacity: 0.65, cursor: "not-allowed" }
                        : {}
                    }
                    onClick={handleSaveClientDetails}
                  >
                    {submittingAction === "save" && (
                      <span className={styles.btnSpinner} aria-hidden="true" />
                    )}
                    <span>{submittingAction === "save" ? "Saving..." : "Save"}</span>
                  </button>
                )}
                {!isFreshEntry && (
                  <button
                    className={styles.btnWithSpinner}
                    onClick={handleUpdateClientDetails}
                    style={
                      isUserDB === true || !isModified || isLock === true || Boolean(submittingAction)
                        ? { background: "gray", opacity: 0.5, cursor: "not-allowed" }
                        : {}
                    }
                    disabled={!isModified || isUserDB === true || isLock === true || Boolean(submittingAction)}
                  >
                    {submittingAction === "update" && (
                      <span className={styles.btnSpinner} aria-hidden="true" />
                    )}
                    <span>{submittingAction === "update" ? "Updating..." : "Update"}</span>
                  </button>
                )}

                <button
                  className={styles.searchBtn}
                  onClick={async () => {
                    await handleAllSearchClientData();
                    setCheckDisplaySearchClients(true);
                  }}
                >
                  Search
                </button>
                {userLoginId?.permission?.delete_P && (
                  <button
                    className={`${styles.deactivateBtn} ${styles.btnWithSpinner}`}
                    style={
                      isLock === true ||
                        isNewDataEntry ||
                        !currentClientId ||
                        Boolean(submittingAction)
                        ? { background: "gray", opacity: 0.5, cursor: "not-allowed" }
                        : {}
                    }
                    disabled={
                      isLock === true ||
                      isNewDataEntry ||
                      !currentClientId ||
                      Boolean(submittingAction)
                    }
                    onClick={() => {
                      handleDeactive();
                    }}
                  >
                    {submittingAction === "deactivate" && (
                      <span className={styles.btnSpinner} aria-hidden="true" />
                    )}
                    <span>
                      {submittingAction === "deactivate"
                        ? "Deactivating..."
                        : "Deactivate"}
                    </span>
                  </button>
                )}
                <button
                  style={{ display: activedBackButton === true ? "" : "none" }}
                  onClick={() => {
                    goToBack();
                  }}
                >
                  Back
                </button>
                {checkDisplaySearchClients && (
                  <DisplaySearchClientsPortal
                    onClientIdClick={handleClientIdClick}
                    onAllSearchClientData={allSearchClientData}
                    onClose={() => {
                      setCheckDisplaySearchClients(false);
                    }}
                  />
                )}
                <div
                  className={styles["arrow-icon"]}
                  onClick={handleNextClientDetails}
                  style={{
                    position: "relative",
                    backgroundColor:
                      currentClientCount === clientCount ? "lightgray" : "",
                  }}
                >
                  <span>Next</span>
                  <FaAngleRight />
                  {isTaskMode && (
                    <span
                      style={{
                        position: "absolute",
                        top: "0",
                        right: "0",
                        width: "15px",
                        height: "15px",
                        background: "red",
                        borderRadius: "100%",
                        fontSize: "12px",
                        color: "white",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {" "}
                      {clientCount - currentClientCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className={styles.history}>
            <div className={styles.historyHeader}>
              <h4>Client History</h4>
            </div>
            <History
              onRefresh={refreshHistory}
              onCurrentClientId={currentClientId}
              sorts={"des"}
            />
          </div>
          <ReminderModal
            isOpen={isReminderModalOpen}
            onClose={() => setIsReminderModalOpen(false)}
            productOptions={userProductList}
            selectedReminderProduct={
              newReminderDraft.product !== null
                ? newReminderDraft.product
                : selectedUserProduct
            }
            onReminderProductChange={(prod) => {
              setNewReminderDraft((prev) => ({ ...prev, product: prod }));
              setClientDetails((prev) => ({
                ...prev,
                completion: {
                  ...prev.completion,
                  receivedProduct: prod?.[0]?.label || "",
                },
              }));
            }}
            stageOptions={stageOptions}
            selectedReminderStages={
              newReminderDraft.stages !== null
                ? newReminderDraft.stages
                : selectedStageOptions
            }
            onReminderStagesChange={(stages) => {
              setNewReminderDraft((prev) => ({ ...prev, stages }));
              setClientDetails((prev) => ({
                ...prev,
                completion: {
                  ...prev.completion,
                  newStage: stages.map((s) => s.label).join(", "),
                },
              }));
            }}
            followUpDate={newReminderDraft.date}
            onFollowUpDateChange={(val) => {
              setNewReminderDraft((prev) => ({ ...prev, date: val }));
              handleSearchInput("expectedDate", val);
              if (val) {
                handleSearchInput("followUpDate", val);
              }
            }}
            followUpTime={newReminderDraft.time}
            onFollowUpTimeChange={(val) => {
              setNewReminderDraft((prev) => ({ ...prev, time: val }));
              handleTimeChange(val);
              if (val && val !== "HH:MM:SS AM/PM") {
                handleSearchInput("time", val);
              }
            }}
            note={newReminderDraft.note}
            onNoteChange={(val) => {
              setNewReminderDraft((prev) => ({ ...prev, note: val }));
              setClientDetails((prev) => ({
                ...prev,
                completion: { ...prev.completion, newRemark: val },
              }));
            }}
            onConfirmReminder={() => {
              const chosenStages =
                newReminderDraft.stages !== null
                  ? newReminderDraft.stages
                  : selectedStageOptions;
              const stageText = chosenStages.map((s) => s.label).join(", ");
              const chosenProduct =
                newReminderDraft.product !== null
                  ? newReminderDraft.product
                  : selectedUserProduct;
              setClientDetails((prev) => ({
                ...prev,
                ...(newReminderDraft.date
                  ? {
                    expectedDate: newReminderDraft.date,
                    followUpDate: newReminderDraft.date,
                  }
                  : {}),
                ...(newReminderDraft.time &&
                  newReminderDraft.time !== "HH:MM:SS AM/PM"
                  ? { time: newReminderDraft.time }
                  : {}),
                completion: {
                  ...prev.completion,
                  receivedProduct:
                    chosenProduct?.[0]?.label || prev.completion.receivedProduct,
                  newStage: stageText || prev.completion.newStage,
                  ...(newReminderDraft.date
                    ? { newExpectedDate: newReminderDraft.date }
                    : {}),
                  ...(newReminderDraft.time
                    ? { newTime: newReminderDraft.time }
                    : {}),
                  newRemark: newReminderDraft.note,
                },
              }));
            }}
            onClearReminder={() => {
              setNewReminderDraft({
                date: "",
                time: "",
                note: "",
                product: null,
                stages: null,
              });
              handleSearchInput("expectedDate", "");
              handleTimeChange("");
            }}
          />
          <PaymentModal
            isOpen={isPaymentModalOpen}
            onClose={() => setIsPaymentModalOpen(false)}
            allowAmc={false}
            productOptions={userProductList}
            defaultProduct={selectedUserProduct?.[0]?.label || ""}
            defaultBillingType="Installation"
            pendingPlans={pendingPaymentPlans}
            initialDraft={clientDetails.amountDetails}
            onlinePaymentMode={onlinePaymentMode}
            onReceiptClick={
              clientDetails.clientId
                ? () => handlePaymentReceipt(clientDetails.clientId)
                : undefined
            }
            onApply={(paymentData) => {
              setClientDetails((prev) => ({
                ...prev,
                amountDetails: paymentData,
              }));
            }}
            onClear={() => {
              setClientDetails((prev) => ({
                ...prev,
                amountDetails: initialClientDetails.amountDetails,
              }));
            }}
          />
          {popup && (
            <MessagePortal
              message1={popup.message1}
              message2={popup.message2}
              title={popup.title}
              type={popup.type}
              onConfirm={popup.onConfirm}
              confirmText={popup.confirmText}
              cancelText={popup.cancelText}
              onClose={() => {
                setPopup(null);
              }}
            />
          )}
        </div>
      </>
    );
  };

  export default ClientPage;

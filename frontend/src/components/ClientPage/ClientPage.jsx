import React, { Fragment } from "react";
import { useState, useEffect, useContext } from "react";
import axios from "axios";
import styles from "./ClientPage.module.css";
import { BsShieldCheck } from "react-icons/bs";
import { BsShieldX } from "react-icons/bs";
import { BsDatabaseFillDown } from "react-icons/bs";
import { FaAngleRight } from "react-icons/fa6";
import { FaAngleLeft } from "react-icons/fa6";
import AddField from "./AddField";
import History from "../HistoryPage/History";
import { data, useNavigate, useLocation } from "react-router-dom";
import TimePickerComponent from "../../UI/TimePickerComponent";
import CustomSelect from "../../components/CustomSelect";
import { FaFileSignature } from "react-icons/fa6";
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
import PaymentSection from "./PaymentSection";
import ReminderModal from "./ReminderModal";
import { MdOutlineNotificationsActive } from "react-icons/md";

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
  const [feedback, setFeedback] = useState(false);
  const [isUnsavedNewForm, setIsUnsavedNewForm] = useState(false);
  const [getSelectedNewTime, setGetSelectedNewTime] = useState("");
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
    time: "",
    action: "",
    database: "",
    isActive: "",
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
  const [userProductList, setUserProductList] = useState([]);
  const [refresh, setRefresh] = useState(false);
  const [databaseStatus, setDatabaseStatus] = useState(true);
  const [taskClientIdArray, setTaskClientIdArray] = useState([]);
  const [taskIndex, setTaskIndex] = useState(0);
  const [currentClientId, setCurrentClientId] = useState("");
  const [isTaskMode, setIsTaskMode] = useState(false);
  const [taskId, setTaskId] = useState(null)
  const [clientCount, setClientCount] = useState("");
  const [currentClientCount, setCurrentClientCount] = useState(1);
  const [isFreshEntry, setIsFreshEntry] = useState(true); //USE FOR TOGGLE BETWEEN SAVE /UPDATE BUTTON IT SHOW DATA EXIST IN CLIENT HISTORY DB OR NOT
  const [checkInstallation, setCheckInstallation] = useState(false);
  const [checkHotClient, setCheckHotClient] = useState(false);
  const [checkDisplaySearchClients, setCheckDisplaySearchClients] =
    useState(false); //CHECK IF DUPLICATE FOUND SHOW ALL CLIENT IN MODAL
  const [allSearchClientData, setAllSearchClientData] = useState([]);
  const [selectedUserProduct, setSelectedUserProduct] = useState([]);
  const [refreshHistory, setRefreshHistory] = useState(false);
  const [isNewDataEntry, setIsNewDataEntry] = useState(true);
  const [isNewDataExist, setIsNewDataExist] = useState(false);
  const [stageTab, setStageTab] = useState("Planner");
  const [selectNewStage, setSelectNewStage] = useState([]);
  const [msg, setMsg] = useState("");
  const [isLock, setIsLock] = useState(false);
  const [amountHandle, setAmountHandle] = useState({
    prevTotal: 0,
    prevExtra: 0,
    prevFinal: 0,
    prevNewAmount: 0,
    prevPaid: 0,
    prevBalance: 0,
  });

  const onlinePaymentMode = [
    "CASH",
    "DEBIT CARD",
    "CREDIT CARD",
    "NET BANKING",
    "UPI",
    "WALLET",
    "CHEQUE",
  ];
  const [historyPop, setHistoryPop] = useState(false);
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

  useEffect(() => {
    setClientDetails((prev) => ({
      ...prev,
      completion: {
        ...prev.completion,
        newTime: getSelectedNewTime,
      },
    }));
  }, [getSelectedNewTime]);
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
        setStageTab("Completion");
        setSelectNewStage((state.stg || []).map((stage) => stage));
        setTaskId(state.taskId)
      } else if (state?.from === "assignWork") {
        setTaskDetails(state.ids);
        setTaskId(state.taskId)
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
        if (storeId) {
          setCurrentClientId(storeId);
        } else {
          const result = await axios.get(`${base_url}/raw-data/global-id`);
          const lastId = result.data.getLastId;
          const newId = `C${String(lastId).padStart(7, "0")}`;
          setCurrentClientId(newId);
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

    const fetchClientDetails = async () => {
      setLoading(true);
      try {
        const res = await axios.get(
          `${base_url}/clients/workflow/${currentClientId}`
        );
        const payload = res.data?.data;

        if (payload?.isSubscriber) {
          setMsg("User already exists in Subscriber DB");
          setIsLock(true);
          const isConfirm = window.confirm(
            "User Found. !Please Switch to User Page"
          );
          if (isConfirm) {
            navigate("/userpage", {
              state: {
                id: currentClientId,
                from: "clientpage",
              },
            });
          }
        }

        if (payload?.profile) {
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

    setAmountHandle({
      prevTotal: profile.amountDetails?.totalAmount || 0,
      prevExtra: profile.amountDetails?.extraCharges || 0,
      prevFinal: profile.amountDetails?.finalCost || 0,
      prevNewAmount: profile.amountDetails?.newAmount || 0,
      prevPaid: profile.amountDetails?.paidAmount || 0,
      prevBalance: profile.amountDetails?.balanceAmount || 0,
    });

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
      time: profile.lastFollowUpTime || "",
      label: profile.currentLabel || "",
      shopType: profile.shopType || "Retail",
      website: profile.website || "",
      database: profile.accountStatus === "Raw" ? "raw" : "Client",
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
      setGetSelectedNewTime(activeReminder.scheduledTime);
    }
    setVerifiedByEmploye(profile.verifiedBy || "");
    setClientDetails(mappedClient);
    setOriginalData(JSON.parse(JSON.stringify(mappedClient)));
    setLoading(false);
    setDatabaseStatus(profile.accountStatus === "Raw" ? "raw" : "Client");
    setCheckHotClient(profile.currentLabel === "Hot");
    setQuotationYesNo(Boolean(profile.quotationShare && profile.quotationShare.trim() !== ""));

    if (profile.accountStatus === "Deactivated") {
      setMsg("Client is Deactivated");
      setIsLock(true);
    } else {
      setIsLock(false);
    }
  };

  //WHEN PINCODE ENTER AUTO FETCH STATE,DISTRICT, DEBOUNCING USED [DONE]
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (clientDetails.pincode?.length === 6) {
        const fetch = async () => {
          const searching = {
            pincode: clientDetails.pincode,
          };
          try {
            const pincode = await axios.get(
              `${base_url}/pincode/search-pincode`,
              {
                params: searching,
              }
            );
            const pin = pincode.data.results;
            setClientDetails((prev) => ({
              ...prev,
              district: pin.district_db,
              state: pin.state_db,
              country: pin.country_db,
            }));
          } catch (err) {
            console.error("Error fetching pincodes:", err);
            setMsg(err?.response?.data?.message);
          }
        };
        fetch();
      }
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [clientDetails.pincode, currentClientId]);

  //FETCHING USER PRODUCTLIST [DONE]
  useEffect(() => {
    if (!userLoginId) return;
    const fetch = async () => {
      try {
        let productsList, result;
        if (userLoginId?.userId === "SA") {
          result = await axios.get(
            `${base_url}/setting/get-superadmin-product`
          );
          productsList = result?.data?.result?.map((prod) => ({
            label: prod.assign_product_name,
            value: prod.assign_product_name,
          }));
        } else {
          result = await axios.get(
            `${base_url}/users/search-by-user/${userLoginId?.userId}`
          );
          productsList = result?.data?.result?.assignProduct?.map((item) => ({
            label: item.label,
            value: item.label,
          }));
        }

        setUserProductList(productsList);
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetch();
  }, [userLoginId]);

  //CHECING RECORD ALREADY EXIST IN DB OR NOT [DONE]
  useEffect(() => {
    if (
      clientDetails.bussinessNames?.length > 0 &&
      clientDetails.numbers[0].value !== "" &&
      clientDetails.emails?.length > 0 &&
      clientDetails.pincode.trim().length === 6 &&
      clientDetails.state.trim() &&
      clientDetails.district.trim()
      && isNewDataEntry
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
            alert(result.data.message);
            // setMsg(result.data.message)
            setIsNewDataExist(true);
            setCheckDisplaySearchClients(true);
            setAllSearchClientData(result?.data);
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

  //TIMEPICKER FOR NEW TIME IN COMPLETION [DONE]
  const handleNewTimeChange = (time) => {
    if (!time || time === "HH:MM:SS AM/PM") {
      setGetSelectedNewTime("NA"); // ✅ use null, not "NA"
    } else {
      setGetSelectedNewTime(time);
    }
  };

  const handleSelectedUserProduct = (selectedOptions) => {
    setSelectedUserProduct(selectedOptions);
  };

  const handleSwichTo = () => {
    navigate("/userpage");
  };

  // FUNCTION FOR VERIFIRED SWITCH TOGGLE [DONE]
  const handleCheckboxChange = async (value) => {
    try {
      const result = await axios.put(
        `${base_url}/clients/workflow/${currentClientId}/verify`,
        {},
        {
          params: { userId: userLoginId?.userId },
        }
      );
      alert(result.data.message);
      setRefresh((prev) => !prev);
    } catch (err) {
      console.log("internal error", err);
    }
    console.log("verified", value);
  };

  //SAVE NEW CLIENT DETAILS IN CLIENT DB [DONE]
  const handleSaveClientDetails = async () => {
    if (isNewDataExist) {
      return alert("Record already exist in Database");
    }
    if (!clientDetails.bussinessNames[0]?.value) {
      return alert("First business name cannot be Empty");
    }
    if (!clientDetails.numbers[0]?.value) {
      return alert("First Mobile Field cannot be Empty");
    }
    if (clientDetails.numbers[0]?.value.length > 0 && clientDetails.numbers[0]?.value.length !== 10) {
      return alert("First Mobile Field must be 10 digit");
    }
    if (clientDetails.numbers[1]?.value.length > 0 && clientDetails.numbers[1]?.value.length !== 10) {
      return alert("Second Mobile Field must be 10 digit");
    }
    if (clientDetails.numbers[2]?.value.length > 0 && clientDetails.numbers[2]?.value.length !== 10) {
      return alert("Third Mobile Field must be 10 digit");
    }
    try {
      if (isNewDataEntry) {
        clientDetails.tracker.new_data_db = { completed: true };
      }
      clientDetails.tracker.new_calls_db = { completed: true };

      if (clientDetails.tracker.demo_db.completed === true) {
        clientDetails.tracker.leads_db = { completed: true };
      }

      if (
        clientDetails.tracker &&
        clientDetails.tracker.installation_db &&
        clientDetails.tracker.installation_db.completed === true &&
        clientDetails.completion &&
        clientDetails.completion.status === "Done"
      ) {
        await handleSaveSubscribeUserDetails();
      }

      if (
        clientDetails.amountDetails.finalCost > 0 &&
        clientDetails.amountDetails.newAmount > 0
      ) {
        await handlePaymentDetails();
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
        setMsg(result.data.message || "Client successfully Saved");
      }

      setRefreshHistory((prev) => !prev);
      setIsNewDataEntry(false);
      setRefresh((prev) => !prev);
    } catch (err) {
      console.log("internal err", err);
      if (err) {
        return setMsg(
          err && err.response && err.response.data && err.response.data.message
        );
      }
    }
  };

  //UPDATE EXISTING CLIENT DETAILS IN CLIENT DB [DONE]
  const handleUpdateClientDetails = async () => {
    if (!clientDetails.bussinessNames[0]?.value) {
      return alert("First business name cannot be Empty");
    }
    if (!clientDetails.numbers[0]?.value) {
      return alert("First Mobile Field cannot be Empty");
    }
    if (clientDetails.numbers[0]?.value.length > 0 && clientDetails.numbers[0]?.value.length !== 10) {
      return alert("First Mobile Field must be 10 digit");
    }
    if (clientDetails.numbers[1]?.value.length > 0 && clientDetails.numbers[1]?.value.length !== 10) {
      return alert("Second Mobile Field must be 10 digit");
    }
    if (clientDetails.numbers[2]?.value.length > 0 && clientDetails.numbers[2]?.value.length !== 10) {
      return alert("Third Mobile Field must be 10 digit");
    }
    try {
      clientDetails.tracker.new_calls_db = { completed: true };

      if (clientDetails.tracker.demo_db.completed === true) {
        clientDetails.tracker.leads_db = { completed: true };
      }
      if (
        clientDetails.amountDetails.finalCost > 0 &&
        clientDetails.amountDetails.newAmount > 0
      ) {
        await handlePaymentDetails();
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
        verifiedBy: clientDetails.verifiedBy,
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
      if (
        (clientDetails?.completion?.newStage === "Installation/Hosting/Sell" &&
          clientDetails?.completion?.status === "Done") ||
        (clientDetails?.tracker?.installation_db?.completed === true &&
          clientDetails?.completion?.status === "Done")
      ) {
        await handleSaveSubscribeUserDetails();
      }

      const result = await axios.put(
        `${base_url}/clients/workflow/${currentClientId}`,
        {
          ...clientDetailsObj,
          taskId,
        }
      );

      if (result?.data?.success) {
        setMsg(result.data.message || "Client Details Updated Successfully");
      }
      setRefreshHistory((prev) => !prev);
      setRefresh((prev) => !prev);
      setIsNewDataEntry(false);
    } catch (err) {
      console.log("internal error", err);
      setMsg(err?.response?.data?.message);
    }
  };

  //WHEN INSTALLATION DONE CLIENT SWITCH ---> USER DB [DONE]
  const handleSaveSubscribeUserDetails = async () => {
    try {
      console.log("on user bussinessName", clientDetails.bussinessNames);
      const result = await axios.post(
        `${base_url}/subscribe-user/create-subscribe-user`,
        {
          clientSerialNo: clientDetails.sr_no,
          clientId: clientDetails.clientId,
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
          assignTo: taskDetails?.assignTo_db || userLoginId?.userId,
          product: selectedUserProduct.map((prod) => ({
            label: prod.label,
            value: prod.value,
          })),
          stage: selectedStageOptions.map((stage) => ({
            label: stage.label,
            value: stage.value,
          })),
          quotationShare: clientDetails.quotationShare,
          expectedDate: clientDetails.expectedDate,
          remarks: clientDetails.remarks,
          callType: clientDetails.callType,
          followUpDate: clientDetails.followUpDate,
          verifiedBy: clientDetails.verifiedBy,
          tracker: clientDetails.tracker,
          label: clientDetails.label,
          amountDetails: clientDetails.amountDetails,
          database: "User",
          followUpTime: getSelectedTime,
          completion: clientDetails.completion,
          action: "Create User",
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (result) {
        alert("User successfully Saved");
      }
      setRefresh((prev) => !prev);
      setIsNewDataEntry(false);
    } catch (err) {
      console.log("internal err", err);
    }
  };

  // THIS SET TRACKER COMPLETED FIELDS TO TRUE [DONE]
  const handleStageChange = (selectedOptions) => {
    let updatedOptions = [...(selectedOptions || [])];

    setSelectedStageOptions(updatedOptions);
    const selectedStageValues = updatedOptions.map((item) => item.value);

    if (selectedStageValues.includes("installation_db")) {
      setCheckInstallation(true);
    } else {
      setCheckInstallation(false);
    }

    setClientDetails((prev) => {
      const updatedTracker = { ...(prev.tracker || {}) };
      Object.keys(updatedTracker).forEach((key) => {
        if (selectedStageValues.includes(key)) {
          updatedTracker[key] = {
            completed: true,
          };
        } else {
          updatedTracker[key] = {
            completed: false,
          };
        }
        // console.log(
        //   `Key: ${key}, Completed: ${updatedTracker[key].completed}, Date: ${updatedTracker[key].completedDate}`
        // );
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
      const result = await axios.get(
        `${base_url}/clients/search-allclient-match`,
        {
          params: {
            name: clientDetails.clientName || "",
            opticalName: clientDetails.bussinessNames[0].value || "",
            mobile: clientDetails.numbers[0].value || "",
            address: clientDetails.addresses[0].value || "",
            email: clientDetails.emails[0].value || "",
            pincode: clientDetails.pincode || "",
            district: clientDetails.district || "",
            state: clientDetails.state || "",
            clientId: clientDetails.clientId || "",
          },
        }
      );
      setAllSearchClientData(result.data);
    } catch (err) {
      console.log("internal error", err);
      setMsg(err?.response.data?.message);
    }
  };

  const handleClientIdClick = (clickId) => {
    setCurrentClientId(clickId);
  };

  // RESET ALL STATES [DONE]
  const handleNewVisit = () => {
    setSelectedUserProduct([]);
    setSelectedStageOptions([]);
    handleTimeChange("HH:MM:SS AM/PM");
    handleNewTimeChange("HH:MM:SS AM/PM");
    setCheckInstallation(false);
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
  const handleDeactive = async () => {
    try {
      const result = await axios.put(
        `${base_url}/clients/workflow/${currentClientId}/deactivate`,
        { userId: userLoginId?.userId }
      );
      setMsg(result.data.message);
      setRefresh((prev) => !prev);
    } catch (err) {
      console.log("internal  error", err);
    }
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
      const TodaysDate = new Date().toISOString().split("T")[0];
      setClientDetails({
        ...initialClientDetails,
        clientId: getClientId,
        sr_no: lastSrno,
        followUpDate: TodaysDate,
        bussinessNames: [{ label: "Business Name", value: "" }],
        numbers: [{ label: "Primary Number", value: "" }],
        emails: [{ label: "Email 1", value: "" }],
        addresses: [{ label: "Address 1", value: "" }],
        assign: { assignBy: "", assignTo: "" },
      });

      setCurrentClientId(getClientId);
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
      setQuotationYesNo(false);
      setCheckInstallation(false);
      setSelectedStageOptions([]);
      setSelectedUserProduct([]);
      setCheckHotClient(false);
      setFeedback(false);
      handleTimeChange("HH:MM:SS AM/PM");
      handleNewTimeChange("HH:MM:SS AM/PM");
    } catch (err) {
      console.log("internal errro", err);
    }
  };

  // ======================================================



  //PAYMENT FUNCTION
  const handlePaymentDetails = async () => {
    const prod = selectedUserProduct.map((prod) => prod.label);

    try {
      const result = await axios.post(
        `${base_url}/payment/history`,
        {
          amountDetails: clientDetails.amountDetails,
          userId: userLoginId?.userId,
          clientId: clientDetails.clientId,
          clientName: clientDetails.clientName,
          quotationShare: clientDetails.quotationShare,
          product: prod[0],
          opticalName: clientDetails.bussinessNames[0].value,
          mobile: clientDetails.numbers[0].value,
          pincode: clientDetails.pincode,
          stage: selectedStageOptions.find((s) =>
            ["Installation/Hosting/Sell", "Amc", "Recovery"].includes(s.label)
          ).label,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      console.log("payment done", result);
      setMsg("Payment done");
    } catch (err) {
      console.log("internal error", err);
    }
  };

  //POINTER TO MOVE NEXT
  const handleNextClientDetails = () => {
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
    setStageTab("Planner");
    setIsUserDB(false);
    setIsNewDataEntry(false)
  };

  //POINTER TO MOVE PREVIOUSz
  const handlePrevClientDetails = () => {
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
    setStageTab("Planner");
    setIsUserDB(false);
    setIsNewDataEntry(false)
  };

  const hanldeAmountChange = (fieldType, rawValue) => {
    let value = rawValue;

    // ✅ convert to number only if not gst/mode/referenceId
    if (
      fieldType !== "gst" &&
      fieldType !== "mode" &&
      fieldType !== "referenceId"
    ) {
      value = Math.abs(Number(rawValue)) || 0;
    }

    // ✅ gst validation
    if (fieldType === "gst" && Number(value) > 99) {
      return; // stop update
    }

    // ✅ calculate
    const calculation = handleCalculation(fieldType, value);

    // ✅ update state
    setClientDetails((prev) => ({
      ...prev,
      amountDetails: {
        ...prev.amountDetails,
        [fieldType]: value,
        totalAmount: calculation.totalAmount,
        paidAmount: calculation.paidAmount,
        balanceAmount: calculation.balanceAmount,
        newAmount: calculation.newAmount, // always keep the latest correct newAmount
      },
    }));
  };

  const handleCalculation = (fieldType, value) => {
    const finalCost =
      Number(amountHandle.prevFinal) ||
      Number(clientDetails.amountDetails.finalCost) ||
      0;
    const extraCharges =
      Number(amountHandle.prevExtra) ||
      Number(clientDetails.amountDetails.extraCharges) ||
      0;
    const prevPaidAmount = Number(amountHandle.prevPaid) || 0;

    let updatedFinalCost = finalCost;
    let updatedExtraCharges = extraCharges;
    let newAmount = Number(clientDetails.amountDetails.newAmount) || 0; // keep current newAmount
    let updatedPaidAmount = prevPaidAmount;

    // ✅ update cost fields
    if (fieldType === "finalCost") updatedFinalCost = Number(value) || 0;
    if (fieldType === "extraCharges") updatedExtraCharges = Number(value) || 0;

    // ✅ only update if fieldType = newAmount
    if (fieldType === "newAmount") {
      newAmount = Number(value) || 0;
      updatedPaidAmount = prevPaidAmount + newAmount;
    } else {
      // when editing gst/mode/referenceId, keep same paid + newAmount
      updatedPaidAmount = prevPaidAmount + newAmount;
    }

    const totalAmount = updatedFinalCost + updatedExtraCharges;
    let balanceAmount = totalAmount - updatedPaidAmount;

    // ✅ Rule: if newAmount > totalAmount → reset newAmount, keep paid = prevPaid
    if (updatedPaidAmount > totalAmount) {
      alert("Paid Amount cannot exceed TotalCost");
      newAmount = 0;
      updatedPaidAmount = prevPaidAmount; // rollback to previous paid only
      balanceAmount = totalAmount - updatedPaidAmount;
    }

    return {
      totalAmount,
      paidAmount: updatedPaidAmount,
      balanceAmount,
      newAmount,
    };
  };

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
                value={clientDetails.clientId}
                onChange={(e) => {
                  handleSearchInput("clientId", e.target.value);
                }}
              />
            </div>
            <div className={styles.heading}>
              <h2>
                <strong>Client</strong> Details
              </h2>
              <span
                title={
                  checkHotClient || clientDetails.label === "Hot"
                    ? "Hot Client"
                    : "Standard Client"
                }
                className={`${styles.hotRingWrap} ${checkHotClient || clientDetails.label === "Hot"
                  ? styles.hotRingHot
                  : styles.hotRingNormal
                  }`}
              >
                <FaUserClock className={styles.hoticon} />
              </span>
            </div>
            <div className={styles.db}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-around",
                  gap: "10px",
                }}
              >
                {databaseStatus === "raw" ? (
                  <span className={styles.verified}>
                    <BsDatabaseFillDown
                      title="Raw DB"
                      style={{
                        color: "red",
                        backgroundColor: "white",
                        fontSize: "18px",
                        borderRadius: "5px",
                      }}
                    />
                  </span>
                ) : databaseStatus === "Client" ? (
                  <span className={styles.verified}>
                    {verifiedByEmployee ? (
                      <span
                        style={{
                          display: "flex",
                          gap: "10px",
                          alignItems: "center",
                          justifyContent: "center",
                          // background: "red",
                        }}
                      >
                        {" "}
                        Verified by {verifiedByEmployee}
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
                        {" "}
                        Verified
                        <BsShieldX
                          style={{
                            color: "red",
                            backgroundColor: "white",
                            fontSize: "18px",
                            borderRadius: "20px",
                          }}
                        />{" "}
                      </span>
                    )}
                    <BsDatabaseFillDown
                      title="Client DB"
                      style={{
                        color: "blue",
                        backgroundColor: "white",
                        fontSize: "18px",
                        borderRadius: "5px",
                      }}
                    />
                  </span>
                ) : (
                  <span className={styles.verified}>
                    {" "}
                    Verified
                    <BsShieldX
                      style={{
                        color: "red",
                        backgroundColor: "white",
                        fontSize: "18px",
                        borderRadius: "20px",
                      }}
                    />{" "}
                  </span>
                )}
                {(userLoginId?.roleType === "Superadmin" ||
                  userLoginId?.roleType === "Admin") &&
                  (verifiedByEmployee === "" ||
                    verifiedByEmployee === undefined) && (
                    <SwitchToggle setVerifiedByEmploye={handleCheckboxChange} />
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
            {/* //=========================FEEDBACK================================ */}

            <div className={styles.feedback}>
              <div className={styles["feedback-title-group"]}>
                <h4>Visit &amp; Follow-up</h4>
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
                          onClick={() => setIsReminderModalOpen(true)}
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
              </div>
              <div className={styles["feedback-actions"]}>
                <div className={styles["feedback-heading"]}>
                  <h4>Feedback </h4>
                  <FaFileSignature
                    style={{
                      fontSize: "24px",
                      color: feedback ? "#138808" : "red",
                      padding: "2px",
                    }}
                  />
                </div>
                <div className={styles["feedback-btndiv"]}>
                  <button
                    type="button"
                    className={styles.reminderBtn}
                    onClick={() => setIsReminderModalOpen(true)}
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
                      setCheckInstallation((prev) => !prev);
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
              {checkInstallation && (
                <PaymentSection
                  amountDetails={clientDetails.amountDetails}
                  onlinePaymentMode={onlinePaymentMode}
                  onAmountChange={hanldeAmountChange}
                  showDefaultModeOption={true}
                  readOnlyFields={{ paidAmount: true }}
                />
              )}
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
                  disabled={isUserDB === true}
                  onClick={handleSaveClientDetails}
                >
                  Save
                </button>
              )}
              {!isFreshEntry && (
                <button
                  onClick={handleUpdateClientDetails}
                  style={
                    isUserDB === true || !isModified || isLock === true
                      ? { background: "gray", opacity: 0.5 }
                      : {}
                  }
                  disabled={!isModified || isUserDB === true || isLock === true}
                >
                  Update
                </button>
              )}

              <button
                className={styles.searchBtn}
                onClick={() => {
                  handleAllSearchClientData();
                  setCheckDisplaySearchClients((prev) => !prev);
                }}
              >
                Search
              </button>
              {userLoginId?.permission?.delete_P && (
                <button
                  className={styles.deactivateBtn}
                  style={
                    isLock === true ? { background: "gray", opacity: 0.5 } : {}
                  }
                  disabled={isLock === true}
                  onClick={() => {
                    handleDeactive();
                  }}
                >
                  Deactivate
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
            <div className={styles.viewhistory}>
              <button
                onClick={() => {
                  setHistoryPop((prev) => !prev);
                }}
              >
                View
              </button>
            </div>
          </div>
          <History
            onRefresh={refreshHistory}
            onCurrentClientId={clientDetails.clientId}
            sorts={"asc"}
          />
        </div>

        {historyPop && (
          <div
            style={{
              width: "100%",
              height: "100%",
              position: "fixed",
              background: "gray",
              top: "0",
              left: "0",
              fontSize: "36px",
              padding: "50px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
            >
              <History
                onRefresh={refreshHistory}
                onCurrentClientId={clientDetails.clientId}
                sorts={"des"}
              />
              <div
                style={{
                  width: "100%",
                  height: "auto",
                  display: "flex",
                  justifyContent: "end",
                  padding: "10px",
                  borderTop: "1px solid #ccc",
                  background: "white",
                }}
              >
                <button
                  onClick={() => {
                    setHistoryPop(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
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
        {msg && (
          <MessagePortal
            message1={msg}
            message2={""}
            onClose={() => {
              setMsg("");
            }}
          />
        )}
      </div>
    </>
  );
};

export default ClientPage;

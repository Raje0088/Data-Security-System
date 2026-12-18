import React, { useState, useEffect, useMemo, useRef } from "react";
import styles from "./MessageModal.module.css";
import {
  IoCloseOutline,
  IoMailOutline,
  IoSearchOutline,
  IoTrashOutline,
  IoRefreshOutline,
  IoCreateOutline,
  IoSaveOutline,
  IoCodeSlashOutline,
} from "react-icons/io5";
import axios from "axios";
import { base_url } from "../../config/config";
import MessagePortal from "../../UI/MessagePortal";

const INITIAL_TEMPLATE = {
  templateName: "",
  templateId: "",
  product: "",
  body: "",
};

const MessageModal = ({ onClose }) => {
  const textareaRef = useRef(null);
  const [refresh, setRefresh] = useState(false);
  const [msg, setMsg] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [template, setTemplate] = useState(INITIAL_TEMPLATE);
  const [userProductList, setUserProductList] = useState([]);
  const [getMsgList, setGetMsgList] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchTemplate = async () => {
      try {
        const result = await axios.get(`${base_url}/msg/get-template`);
        setGetMsgList(result.data.result || []);
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetchTemplate();
  }, [refresh]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const result = await axios.get(
          `${base_url}/setting/get-superadmin-product`
        );
        const productsList =
          result?.data?.result?.map((prod) => prod.assign_product_name) || [];
        setUserProductList(productsList);
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetchProducts();
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return getMsgList;
    return getMsgList.filter(
      (item) =>
        item.templateName_db?.toLowerCase().includes(q) ||
        item.templateId_db?.toLowerCase().includes(q) ||
        item.product_db?.toLowerCase().includes(q) ||
        item.body_db?.toLowerCase().includes(q)
    );
  }, [getMsgList, searchQuery]);

  const handleTemplateChange = (name, value) => {
    setTemplate((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectTemplate = (item) => {
    setSelectedTemplateId(item._id);
    setTemplate({
      templateName: item.templateName_db,
      templateId: item.templateId_db,
      product: item.product_db,
      body: item.body_db,
    });
  };

  const handleResetTemplate = () => {
    setTemplate(INITIAL_TEMPLATE);
    setSelectedTemplateId(null);
  };

  const handleInsertVariable = () => {
    const variable = "${clientName}";
    const el = textareaRef.current;
    if (!el) {
      handleTemplateChange("body", `${template.body}${variable}`);
      return;
    }
    const start = el.selectionStart ?? template.body.length;
    const end = el.selectionEnd ?? template.body.length;
    const nextBody =
      template.body.slice(0, start) + variable + template.body.slice(end);
    handleTemplateChange("body", nextBody);
  };

  const handleSaveTemplate = async () => {
    if (!template.templateName || !template.product || !template.body) {
      return setMsg("Fields must required");
    }
    try {
      const result = await axios.post(`${base_url}/msg/save-template`, {
        ...template,
      });
      setMsg(result.data.message);
      setRefresh((p) => !p);
      handleResetTemplate();
    } catch (err) {
      console.log("internal error", err);
    }
  };

  const handleUpdateTemplate = async () => {
    if (!selectedTemplateId) return setMsg("Please select Template to update");
    try {
      const result = await axios.put(
        `${base_url}/msg/update-template/${selectedTemplateId}`,
        { ...template }
      );
      setMsg(result.data.message);
      setRefresh((p) => !p);
      handleResetTemplate();
    } catch (err) {
      console.log("internal error", err);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!selectedTemplateId) return setMsg("Please select Template to delete");
    try {
      const result = await axios.delete(
        `${base_url}/msg/delete-template/${selectedTemplateId}`
      );
      setRefresh((p) => !p);
      setMsg(result.data.message);
      handleResetTemplate();
    } catch (err) {
      console.log("internal error", err);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <span className={styles.iconBadge}>
              <IoMailOutline />
            </span>
            <h2 className={styles.title}>Create Template</h2>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close"
            onClick={onClose}
          >
            <IoCloseOutline />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.formSection}>
            <div className={styles.threeColGrid}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Template Name</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter template name"
                  value={template.templateName}
                  onChange={(e) =>
                    handleTemplateChange("templateName", e.target.value)
                  }
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Template ID</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Enter template ID"
                  value={template.templateId}
                  onChange={(e) =>
                    handleTemplateChange("templateId", e.target.value)
                  }
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Product</label>
                <select
                  className={styles.input}
                  value={template.product}
                  onChange={(e) =>
                    handleTemplateChange("product", e.target.value)
                  }
                >
                  <option value="">Select product</option>
                  {userProductList.map((item, idx) => (
                    <option value={item} key={idx}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.messageHeader}>
                <label className={styles.fieldLabel}>Message</label>
                <button
                  type="button"
                  className={styles.varBtn}
                  onClick={handleInsertVariable}
                >
                  <IoCodeSlashOutline />
                  Insert variable
                </button>
              </div>
              <textarea
                ref={textareaRef}
                className={styles.textarea}
                placeholder="Enter message..."
                value={template.body}
                onChange={(e) => handleTemplateChange("body", e.target.value)}
              />
            </div>

            <div className={styles.actionRow}>
              <button
                type="button"
                className={styles.dangerBtn}
                onClick={handleDeleteTemplate}
              >
                <IoTrashOutline />
                Delete
              </button>
              <button
                type="button"
                className={styles.ghostBtn}
                onClick={handleResetTemplate}
              >
                <IoRefreshOutline />
                Reset
              </button>
              <button
                type="button"
                className={styles.outlineBtn}
                onClick={handleUpdateTemplate}
              >
                <IoCreateOutline />
                Update
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleSaveTemplate}
              >
                <IoSaveOutline />
                Save
              </button>
            </div>
          </div>

          <div className={styles.savedSection}>
            <div className={styles.savedHeader}>
              <div className={styles.savedTitleGroup}>
                <h3 className={styles.savedTitle}>Saved Templates</h3>
                <span className={styles.countBadge}>
                  {filteredTemplates.length}
                </span>
              </div>

              <div className={styles.searchBox}>
                <IoSearchOutline className={styles.searchIcon} />
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.tableBox}>
              {filteredTemplates.length > 0 ? (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Sr. No.</th>
                      <th>Template Name</th>
                      <th>Template ID</th>
                      <th>Product</th>
                      <th>Body</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTemplates.map((item, idx) => (
                      <tr
                        key={item._id || idx}
                        className={
                          selectedTemplateId === item._id
                            ? styles.rowSelected
                            : ""
                        }
                        onClick={() => handleSelectTemplate(item)}
                      >
                        <td className={styles.srNo}>{idx + 1}</td>
                        <td>{item.templateName_db}</td>
                        <td>{item.templateId_db}</td>
                        <td>
                          <span className={styles.productPill}>
                            {item.product_db}
                          </span>
                        </td>
                        <td className={styles.bodyCell}>{item.body_db}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className={styles.emptyState}>No template Found</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {msg && <MessagePortal message1={msg} onClose={() => setMsg("")} />}
    </div>
  );
};

export default MessageModal;

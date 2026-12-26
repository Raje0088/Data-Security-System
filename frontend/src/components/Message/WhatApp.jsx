import React, { useContext, useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import axios from "axios";
import { FaWhatsapp } from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import styles from "./WhatApp.module.css";
import { base_url } from "../../config/config";
import { AuthContext } from "../../context-api/AuthContext";
import { useLazyProductOptions } from "../../utils/productOptions";

const POPOVER_WIDTH = 380;
const POPOVER_MAX_HEIGHT = 270;
const VIEWPORT_PADDING = 12;

const WhatApp = ({ userProduct = [], clientObj = {} }) => {
  const { userLoginId } = useContext(AuthContext);
  const [lazyProducts, ensureProductsLoaded, isLoadingProducts] =
    useLazyProductOptions(userLoginId?.userId);

  const [isOpen, setIsOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [templateList, setTemplateList] = useState([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [inlineNotice, setInlineNotice] = useState("");
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const userMobile = 7723015592;

  const productOptions =
    Array.isArray(userProduct) && userProduct.length > 0
      ? userProduct
      : lazyProducts;

  const updatePopoverPosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(POPOVER_WIDTH, vw - VIEWPORT_PADDING * 2);

    // Prefer opening on the left side when button sits in the right half, else right side,
    // and always clamp within the visible viewport edges.
    let left =
      rect.left > vw / 2
        ? rect.right - width
        : rect.left;
    left = Math.max(
      VIEWPORT_PADDING,
      Math.min(left, vw - width - VIEWPORT_PADDING)
    );

    const spaceBelow = vh - rect.bottom - VIEWPORT_PADDING;
    const spaceAbove = rect.top - VIEWPORT_PADDING;
    const openAbove = spaceBelow < POPOVER_MAX_HEIGHT && spaceAbove > spaceBelow;

    let top = openAbove
      ? Math.max(VIEWPORT_PADDING, rect.top - POPOVER_MAX_HEIGHT - 8)
      : Math.min(
          rect.bottom + 8,
          vh - Math.min(POPOVER_MAX_HEIGHT, spaceBelow) - VIEWPORT_PADDING
        );
    top = Math.max(VIEWPORT_PADDING, top);

    setCoords({ top, left, width });
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    updatePopoverPosition();

    const handleOutside = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    const handleReposition = () => updatePopoverPosition();

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [isOpen]);

  const handleTogglePopover = async () => {
    const nextOpen = !isOpen;
    setInlineNotice("");
    setIsOpen(nextOpen);

    if (nextOpen && (!Array.isArray(userProduct) || userProduct.length === 0)) {
      await ensureProductsLoaded();
    }
  };

  const handleSelectProduct = async (productLabel) => {
    setSelectedProduct(productLabel);
    setInlineNotice("");
    setIsLoadingTemplates(true);
    try {
      const result = await axios.get(
        `${base_url}/msg/get-prod-template/${encodeURIComponent(productLabel)}`
      );
      setTemplateList(result.data?.result || []);
    } catch (err) {
      console.log("internal error", err);
      setTemplateList([]);
      setInlineNotice("Unable to load templates.");
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  const handleSendMessage = (template) => {
    const phone = String(clientObj?.clientNumber || "").trim();
    if (!phone) {
      setInlineNotice("Please enter a WhatsApp number first.");
      return;
    }

    try {
      const values = {
        clientName: clientObj?.name ? `${clientObj.name} ` : "Sir/Ma'am",
        mobile: userMobile || "",
      };

      const fillMessage = String(template?.body_db || "").replace(
        /\$\{(.*?)\}/g,
        (match, p1) => (values[p1] !== undefined ? values[p1] : "")
      );

      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      const url = isMobile
        ? `https://wa.me/91${phone}?text=${encodeURIComponent(fillMessage)}`
        : `https://web.whatsapp.com/send?phone=91${phone}&text=${encodeURIComponent(
            fillMessage
          )}`;

      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setIsOpen(false);
      setTemplateList([]);
      setSelectedProduct("");
    } catch (err) {
      console.log("internal error", err);
    }
  };

  const cleanNumber = String(clientObj?.clientNumber || "").trim();

  return (
    <div className={styles.main}>
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.waBtn} ${isOpen ? styles.waBtnActive : ""}`}
        title="Send WhatsApp Message"
        aria-expanded={isOpen}
        onClick={handleTogglePopover}
      >
        <FaWhatsapp className={styles.icon} />
      </button>

      {isOpen &&
        ReactDOM.createPortal(
          <div
            ref={popoverRef}
            className={styles.popover}
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width || POPOVER_WIDTH}px`,
            }}
            role="dialog"
            aria-label="WhatsApp Templates"
          >
            <div className={styles.popoverHeader}>
              <div className={styles.headerTitleGroup}>
                <span className={styles.headerBadge}>
                  <FaWhatsapp />
                </span>
                <div className={styles.headerText}>
                  <h4>WhatsApp Message</h4>
                  <span>
                    {cleanNumber ? `+91 ${cleanNumber}` : "No number entered"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setIsOpen(false)}
                aria-label="Close"
              >
                <IoMdClose />
              </button>
            </div>

            {inlineNotice && (
              <div className={styles.noticeBar}>{inlineNotice}</div>
            )}

            <div className={styles.popoverBody}>
              <div className={styles.column}>
                <div className={styles.columnTitle}>Product</div>
                <div className={styles.listScroll}>
                  {isLoadingProducts ? (
                    <div className={styles.emptyText}>Loading products...</div>
                  ) : productOptions.length === 0 ? (
                    <div className={styles.emptyText}>No products assigned</div>
                  ) : (
                    productOptions.map((prod, idx) => {
                      const label = prod?.label || prod?.value;
                      const isSelected = label === selectedProduct;
                      return (
                        <button
                          key={label || idx}
                          type="button"
                          className={`${styles.itemBtn} ${
                            isSelected ? styles.itemBtnActive : ""
                          }`}
                          onClick={() => handleSelectProduct(label)}
                        >
                          {label}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className={styles.column}>
                <div className={styles.columnTitle}>Template</div>
                <div className={styles.listScroll}>
                  {!selectedProduct ? (
                    <div className={styles.emptyText}>
                      Select a product to view templates
                    </div>
                  ) : isLoadingTemplates ? (
                    <div className={styles.emptyText}>Loading templates...</div>
                  ) : templateList.length === 0 ? (
                    <div className={styles.emptyText}>No templates available</div>
                  ) : (
                    templateList.map((tem, idx) => (
                      <button
                        key={tem._id || tem.templateName_db || idx}
                        type="button"
                        className={styles.itemBtn}
                        onClick={() => handleSendMessage(tem)}
                      >
                        {tem.templateName_db}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default WhatApp;

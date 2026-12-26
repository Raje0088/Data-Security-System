import React, { useState, useEffect, useRef, useMemo } from "react";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import styles from "./CustomSelect.module.css";

const CustomSelect = ({
  options = [],
  placeholder = "Select Options",
  onChange,
  value = [],
  isMulti = true,
  showSelectAll = false,
  showSelectedLabels = false,
  disabled = false,
  onOpen,
  isLoading = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const wrapperRef = useRef(null);

  // Normalize controlled value to an array of option objects
  const selectedOptions = useMemo(() => {
    if (Array.isArray(value)) return value;
    return value ? [value] : [];
  }, [value]);

  const selectedValuesSet = useMemo(
    () => new Set(selectedOptions.map((item) => item.value)),
    [selectedOptions]
  );

  const allSelected =
    isMulti &&
    options.length > 0 &&
    options.every((opt) => selectedValuesSet.has(opt.value));

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const toggleDropdown = () => {
    if (disabled) return;
    const nextOpen = !isOpen;
    if (nextOpen && wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 220);
    }
    setIsOpen(nextOpen);
    if (nextOpen && onOpen) {
      onOpen();
    }
  };

  const handleOptionClick = (option) => {
    const isSelected = selectedValuesSet.has(option.value);
    let updated;

    if (isMulti) {
      updated = isSelected
        ? selectedOptions.filter((item) => item.value !== option.value)
        : [...selectedOptions, option];
    } else {
      updated = isSelected ? [] : [option];
      setIsOpen(false);
    }

    if (onChange) onChange(updated);
  };

  const handleSelectAll = () => {
    if (!isMulti || options.length === 0) return;
    const updated = allSelected ? [] : [...options];
    if (onChange) onChange(updated);
  };

  const displayText = (() => {
    if (selectedOptions.length === 0) return placeholder;
    if (!isMulti) return selectedOptions[0]?.label || placeholder;
    if (showSelectedLabels) {
      return selectedOptions
        .map((item) => item?.label)
        .filter(Boolean)
        .join(", ");
    }
    if (selectedOptions.length === 1) {
      return selectedOptions[0]?.label || "1 selected";
    }
    if (allSelected && options.length > 1) {
      return `All Selected (${options.length})`;
    }
    return `${selectedOptions.length} Options Selected`;
  })();

  return (
    <div className={styles.main} ref={wrapperRef}>
      <button
        type="button"
        disabled={disabled}
        className={`${styles.header} ${isOpen ? styles.headerOpen : ""} ${disabled ? styles.headerDisabled : ""
          }`}
        onClick={toggleDropdown}
        aria-expanded={isOpen}
      >
        <span
          className={`${styles.valueText} ${selectedOptions.length === 0 ? styles.placeholder : ""
            }`}
        >
          {displayText}
        </span>
        <span className={styles.icon}>
          {isOpen ? <IoIosArrowUp /> : <IoIosArrowDown />}
        </span>
      </button>

      {isOpen && (
        <div
          className={`${styles.dropdown} ${openUpward ? styles.upward : ""}`}
        >
          {isMulti && showSelectAll && options.length > 0 && (
            <div
              className={`${styles.option} ${styles.selectAllOption} ${allSelected ? styles.optionSelected : ""
                }`}
              onClick={handleSelectAll}
            >
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={allSelected}
                readOnly
              />
              <span>{allSelected ? "Deselect All" : "Select All"}</span>
            </div>
          )}

          {options.length === 0 ? (
            <div className={styles.empty}>
              {isLoading ? "Loading options..." : "No options available"}
            </div>
          ) : (
            options.map((option, index) => {
              const isSelected = selectedValuesSet.has(option.value);
              return (
                <div
                  key={option.value ?? index}
                  className={`${styles.option} ${isSelected ? styles.optionSelected : ""
                    }`}
                  onClick={() => handleOptionClick(option)}
                >
                  {isMulti && (
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={isSelected}
                      readOnly
                    />
                  )}
                  <span className={styles.optionLabel}>
                    {option.label || option.value}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default CustomSelect;

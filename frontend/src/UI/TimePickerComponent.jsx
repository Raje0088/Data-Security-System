import React, { useEffect, useState } from "react";
import styles from "./TimePickerComponent.module.css";

function normalizeToHHMM(val) {
  if (!val || val === "NA") return "";
  const trimmed = String(val).trim();

  // Already HH:MM (24-hour)
  if (/^\d{2}:\d{2}$/.test(trimmed)) return trimmed;

  // Handle "HH:MM(:SS)? AM/PM"
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (match) {
    let hour = parseInt(match[1], 10);
    const minute = match[2];
    const period = match[3].toUpperCase();
    if (period === "PM" && hour < 12) hour += 12;
    if (period === "AM" && hour === 12) hour = 0;
    return `${String(hour).padStart(2, "0")}:${minute}`;
  }

  return "";
}

const TimePickerComponent = ({ value, onTimeChange }) => {
  const [timeValue, setTimeValue] = useState(() => normalizeToHHMM(value));

  useEffect(() => {
    if (value !== undefined) {
      setTimeValue(normalizeToHHMM(value));
    }
  }, [value]);

  const handleChange = (e) => {
    const next = e.target.value;
    setTimeValue(next);
    onTimeChange?.(next);
  };

  return (
    <div className={styles.timePickerWrapper}>
      <input
        type="time"
        className={styles.timeInput}
        value={timeValue}
        onChange={handleChange}
      />
    </div>
  );
};

export default TimePickerComponent;

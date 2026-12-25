import React from "react";
import { MdClose, MdOutlineNotificationsActive } from "react-icons/md";
import TimePickerComponent from "../../UI/TimePickerComponent";
import CustomSelect from "../CustomSelect";
import styles from "./ReminderModal.module.css";

const EXTRA_REMINDER_STAGES = [
  { label: "Demo", value: "demo_db" },
  { label: "Follow Up", value: "followUp_db" },
  { label: "Installation/Hosting/Sell", value: "installation_db" },
  { label: "Training", value: "training_db" },
  { label: "Support", value: "support_db" },
  { label: "AMC", value: "amc_db" },
  { label: "Recovery", value: "recovery_db" },
];

/**
 * Reminder modal: Product and Reminder Stage dropdowns are pre-filled from
 * ClientPage Feedback selections, show selected stage labels comma-separated,
 * and can be overridden independently for the next reminder.
 */
const ReminderModal = ({
  isOpen,
  onClose,
  productOptions = [],
  selectedReminderProduct = [],
  onReminderProductChange,
  stageOptions = [],
  selectedReminderStages = [],
  onReminderStagesChange,
  followUpDate,
  onFollowUpDateChange,
  followUpTime,
  onFollowUpTimeChange,
  note,
  onNoteChange,
  onClearReminder,
  onConfirmReminder,
}) => {
  if (!isOpen) return null;

  const mergedStageOptions = [...stageOptions];
  for (const extra of EXTRA_REMINDER_STAGES) {
    if (
      !mergedStageOptions.some(
        (opt) => opt.value === extra.value || opt.label === extra.label
      )
    ) {
      mergedStageOptions.push(extra);
    }
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.titleWrap}>
            <MdOutlineNotificationsActive className={styles.titleIcon} />
            <h4>Set Follow-up Reminder</h4>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            title="Close"
          >
            <MdClose />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.gridTwo}>
            <div className={styles.field}>
              <label>Product</label>
              <CustomSelect
                options={productOptions}
                value={selectedReminderProduct}
                isMulti={false}
                placeholder="--Select--"
                onChange={(selected) => onReminderProductChange(selected || [])}
              />
            </div>
            <div className={styles.field}>
              <label>Reminder Stage</label>
              <CustomSelect
                options={mergedStageOptions}
                value={selectedReminderStages}
                isMulti={true}
                showSelectedLabels={true}
                placeholder="--Select--"
                onChange={(selected) => onReminderStagesChange(selected || [])}
              />
            </div>
          </div>

          <div className={styles.gridTwo}>
            <div className={styles.field}>
              <label>
                Reminder Date{" "}
                <span className={styles.subHint}>(Follow Up Date)</span>
              </label>
              <input
                type="date"
                className={styles.control}
                value={followUpDate || ""}
                onChange={(e) => onFollowUpDateChange(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label>
                Reminder Time{" "}
                <span className={styles.subHint}>(Follow Up Time)</span>
              </label>
              <TimePickerComponent
                value={followUpTime || ""}
                onTimeChange={onFollowUpTimeChange}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label>Reminder Note (Optional)</label>
            <textarea
              className={styles.textarea}
              placeholder="Add follow-up note or reschedule reason..."
              value={note || ""}
              onChange={(e) => onNoteChange(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.footer}>
          {onClearReminder && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => {
                onClearReminder();
                onClose();
              }}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className={styles.doneBtn}
            onClick={() => {
              if (onConfirmReminder) onConfirmReminder();
              onClose();
            }}
          >
            Set Reminder
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReminderModal;

import React, { useState, useEffect } from "react";
import { LuCirclePlus } from "react-icons/lu";
import { TiDeleteOutline } from "react-icons/ti";
import "./AddField.css";
import WhatApp from "../Message/WhatApp.jsx";

const AddField = ({
  initialLabel = "Number",
  fieldType = "text",
  onChange,
  initialFields = [],
  userProduct,
  clientObj,
}) => {
  const [fields, setFields] = useState(
    Array.isArray(initialFields) && initialFields.length > 0
      ? initialFields
      : [{ label: initialLabel, value: "" }]
  );

  useEffect(() => {
    if (Array.isArray(initialFields) && initialFields.length > 0) {
      setFields(initialFields);
    }
  }, [initialFields]);

  const handleChange = (index, value) => {
    const updated = [...fields];
    updated[index].value = value;
    setFields(updated);
    if (onChange) {
      onChange(updated);
    }
  };

  const handleAddInput = () => {
    const nextLabel = generateLabel(initialLabel, fields.length);
    setFields([...fields, { label: nextLabel, value: "" }]);
  };

  const handleRemoveInput = (index) => {
    const updated = [...fields];
    updated.splice(index, 1);
    setFields(updated);
    if (onChange) {
      onChange(updated);
    }
  };

  const generateLabel = (baseLabel = "", index) => {
    if (baseLabel.toLowerCase().includes("address")) {
      return `Address ${index + 1}`;
    }
    if (baseLabel.toLowerCase().includes("email")) {
      return `Email ${index + 1}`;
    }
    if (baseLabel.toLowerCase().includes("text")) {
      return `${baseLabel} ${index + 1}`;
    }
    if (index === 1 && baseLabel.toLowerCase().includes("number")) {
      return `Secondary Number`;
    } else if (index === 2 && baseLabel.toLowerCase().includes("number")) {
      return `Tertiary Number`;
    } else if (index === 3 && baseLabel.toLowerCase().includes("number")) {
      return `Quaternary Number`;
    } else {
      return `${baseLabel} ${index + 1}`;
    }
  };

  return (
    <span className="plus-main">
      {fields.map((field, index) => (
        <div key={index} className="add-field-item">
          <div className="add-input-resize">
            <span className="plus">
              <label>{field.label}</label>
              {index === fields.length - 1 && fields.length < 3 && (
                <LuCirclePlus
                  className="add-icon"
                  title="Add field"
                  onClick={handleAddInput}
                />
              )}
            </span>
            <span className="content-div">
              <span className="add-input-inner">
                <span
                  className={`input-control-wrap ${
                    fields.length !== 1 && index !== 0 ? "has-remove" : ""
                  }`}
                >
                  {initialLabel !== "Address 1" ? (
                    <input
                      type={fieldType}
                      value={field.value}
                      onChange={(e) => handleChange(index, e.target.value)}
                    />
                  ) : (
                    <textarea
                      value={field.value}
                      onChange={(e) => handleChange(index, e.target.value)}
                      className="text-area"
                    ></textarea>
                  )}
                  {fields.length !== 1 && index !== 0 && (
                    <TiDeleteOutline
                      className="remove-icon"
                      title="Remove field"
                      onClick={() => handleRemoveInput(index)}
                    />
                  )}
                </span>
                {fieldType === "number" && (
                  <WhatApp
                    userProduct={userProduct}
                    clientObj={{
                      ...clientObj,
                      clientNumber: fields[index]?.value,
                    }}
                  />
                )}
              </span>
            </span>
          </div>
        </div>
      ))}
    </span>
  );
};

export default AddField;

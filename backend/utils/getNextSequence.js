const { Counter } = require("../models/counterModel");

// Global counter key shared across raw, client, and user collections
const GLOBAL_CLIENT_COUNTER_KEY = "rawSerialNumber";

// Atomic per-key counter increment
const getNextGobalCounterSequence = async (counterKey) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: counterKey },
    {
      $inc: { sequence_value: 1 },
    },
    { new: true, upsert: true }
  );
  if (!counter || counter.sequence_value === undefined) {
    return 1;
  }
  return counter.sequence_value;
};

// Sets or resets a counter to an explicit value
const getNextGobalCounterSequenceForRaw = async (counterKey, newValue) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: counterKey },
    { $set: { sequence_value: newValue } },
    { new: true, upsert: true }
  );
  if (!counter || counter.sequence_value === undefined) {
    throw new Error("Failed to get sequene value");
  }
  return counter.sequence_value;
};

// Monotonically bumps counter up to at least minValue without ever decreasing it
const syncCounterMinimum = async (counterKey, minValue) => {
  const safeMin = Math.max(0, Number(minValue) || 0);
  const counter = await Counter.findOneAndUpdate(
    { _id: counterKey },
    { $max: { sequence_value: safeMin } },
    { new: true, upsert: true }
  );
  return counter?.sequence_value ?? safeMin;
};

// Atomically allocates the next per-client visit number, seeding from history if needed
const getNextVisitSequence = async (clientId, existingMaxVisit = 0) => {
  const counterKey = `clientVisited_${clientId}`;
  if (Number(existingMaxVisit) > 0) {
    await syncCounterMinimum(counterKey, existingMaxVisit);
  }
  return getNextGobalCounterSequence(counterKey);
};

// Read-only preview of the next global serial number for Draft display
const getLastNextValue = async (counterKey) => {
  const lastValue = await Counter.findOne({ _id: counterKey }).lean();
  if (!lastValue || lastValue.sequence_value === undefined) {
    return 1;
  }
  return lastValue.sequence_value + 1;
};

module.exports = {
  GLOBAL_CLIENT_COUNTER_KEY,
  getNextGobalCounterSequence,
  getNextGobalCounterSequenceForRaw,
  syncCounterMinimum,
  getNextVisitSequence,
  getLastNextValue,
};

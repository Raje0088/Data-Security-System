const dotenv = require("dotenv");

dotenv.config();

const NODE_ENV = process.env.NODE_ENV || "development";

const config = Object.freeze({
  env: NODE_ENV,
  isProduction: NODE_ENV === "production",
  port: Number(process.env.PORT) || 3000,
  frontendUrl: process.env.FRONTEND_URL || "",
  corsOrigins: [
    "http://localhost:5173",
    "http://192.168.1.100:5173",
    "https://data-security-system.vercel.app",
    process.env.FRONTEND_URL,
  ].filter(Boolean),
  db: {
    mongoUrl: process.env.MONGODB_URL || "",
  },
  redis: {
    username: process.env.REDIS_USERNAME || undefined,
    password: process.env.REDIS_PASSWORD || undefined,
    host: process.env.REDIS_HOST || "",
    port: process.env.REDIS_PORT ? Number(process.env.REDIS_PORT) : undefined,
  },
});

const REQUIRED_ENV_KEYS = ["MONGODB_URL"];

/**
 * Validates required environment variables once at application startup.
 * Throws an Error listing all missing keys so failures are obvious early.
 */
function validateEnv() {
  const missing = REQUIRED_ENV_KEYS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

module.exports = {
  config,
  validateEnv,
};

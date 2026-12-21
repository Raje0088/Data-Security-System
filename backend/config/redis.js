const { createClient } = require("redis");
const { config } = require("./index");
const { MESSAGES } = require("./messages");

const MAX_RETRIES = 3;
const isRedisEnabled = process.env.REDIS_ENABLED === "true";

const client = createClient({
  username: config.redis.username,
  password: config.redis.password,
  socket: {
    host: config.redis.host,
    port: config.redis.port,
    reconnectStrategy: (retries) => {
      if (retries >= MAX_RETRIES) {
        return new Error("Redis max reconnect attempts reached");
      }
      return Math.min(retries * 500, 3000);
    },
  },
});

client.on("connect", () => console.log("Redis socket connected"));
client.on("error", (err) => console.error("Redis Client Error:", err.message));
client.on("end", () => console.log("Redis connection closed"));

async function connectRedis() {
  if (!isRedisEnabled) {
    console.log("Redis disabled (set REDIS_ENABLED=true in .env to enable)");
    return;
  }

  try {
    if (!client.isOpen) {
      await client.connect();
    }
    console.log(MESSAGES.SERVER.REDIS_READY);
  } catch (err) {
    console.error(`${MESSAGES.SERVER.REDIS_CONNECTION_FAILED}:`, err.message);
  }
}

module.exports = { client, connectRedis, isRedisEnabled };

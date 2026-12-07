
import cors from "cors";
import { env } from "./env.js";

const allowedOrigins = env.clientUrl
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

if (!allowedOrigins.includes("https://findhome-api-itio.onrender.com/")) {
  allowedOrigins.push("https://findhome-api-itio.onrender.com/");
}

console.log("CORS allowed origins:", allowedOrigins);

export const corsMiddleware = cors({
  origin(origin, callback) {
    const normalizedOrigin = origin?.trim().replace(/\/+$/, "");

    console.log("Incoming origin:", normalizedOrigin);

    if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    console.error("Rejected origin:", normalizedOrigin);
    return callback(null, false);
  },

  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
});

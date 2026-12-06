import cors from "cors";
import { env } from "./env.js";

const allowedOrigins = env.clientUrl.split(",").map((origin) => origin.trim());

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow server-to-server and local tools that do not send an Origin header.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
  credentials: true,
});

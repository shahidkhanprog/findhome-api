import app from "./App.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, () => {
  console.log(`API server listening on port ${env.port} (${env.nodeEnv})`);
});
function shutdown(signal) {
  console.log(`${signal} received. Closing HTTP server...`);
  server.close(() => process.exit(0));
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

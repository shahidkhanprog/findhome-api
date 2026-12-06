import "dotenv/config";

const required = ["DATABASE_URL", "JWT_SECRET_KEY", "CLIENT_URL"];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
}

export const env = Object.freeze({
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: process.env.CLIENT_URL,
  jwtSecret: process.env.JWT_SECRET_KEY,
  databaseUrl: process.env.DATABASE_URL,
  resendApiKey: process.env.RESEND_API_KEY,
  resendFromEmail: process.env.RESEND_FROM_EMAIL,
  gmailUser: process.env.GMAIL_USER,
  gmailAppPass: process.env.GMAIL_APP_PASS,
});

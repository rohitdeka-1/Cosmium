import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const optionalString = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.string().min(1).optional(),
);

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(8080),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
    JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
    JWT_EXPIRES_IN: z.string().min(1).default("15m"),
    REFRESH_TOKEN_SECRET: z.string().min(1, "REFRESH_TOKEN_SECRET is required"),
    REFRESH_TOKEN_EXPIRES_IN: z.string().min(1).default("28d"),
    GEMINI_API_KEY: optionalString,
    GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
    GOOGLE_CLOUD_PROJECT: optionalString,
    GOOGLE_CLOUD_LOCATION: z.string().min(1).default("global"),
    GOOGLE_APPLICATION_CREDENTIALS: optionalString,
    PISTON_API_URL: z
      .string()
      .url()
      .default("http://127.0.0.1:2000/api/v2/execute"),
    PROJECT_RUNNER_URL: optionalString,
    PROJECT_RUNNER_SECRET: optionalString,
    REDIS_URL: optionalString,
    GOOGLE_APP_GMAIL: optionalString,
    GOOGLE_APP_PASSWORD: optionalString,
    OWNER_EMAIL: z
      .string()
      .email()
      .default("alkardorhd@gmail.com")
      .transform((v) => v.toLowerCase()),
    CASHFREE_APP_ID: optionalString,
    CASHFREE_SECRET_KEY: optionalString,
    CASHFREE_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
    CASHFREE_API_VERSION: z.string().min(1).default("2025-01-01"),
  })
  .refine((env) => env.JWT_SECRET !== env.REFRESH_TOKEN_SECRET, {
    message: "REFRESH_TOKEN_SECRET must be distinct from JWT_SECRET",
    path: ["REFRESH_TOKEN_SECRET"],
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${details}`);
}

const envConfig = parsed.data;

export default envConfig;

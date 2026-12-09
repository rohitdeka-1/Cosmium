import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import helmet from "helmet";
import prisma from "./config/database.ts";
import envConfig from "./config/envConfig.ts";
import { errorHandler } from "./middleware/error.middleware.ts";
import apiRoutes from "./routes/route.ts";

const app: Express = express();

// Only trust  reverse proxies explicitly configured for this deployment.
app.set("trust proxy", envConfig.TRUST_PROXY_HOPS);

const allowedOrigins = envConfig.CORS_ORIGIN.split(",").map((o) => o.trim());

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  }),
);

app.use(cookieParser());
app.use(
  express.json({
    limit: "8mb",
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: string }).rawBody = buf.toString("utf8");
    },
  }),
);

app.use(express.urlencoded({ extended: true }));

app.get("/", (req: Request, res: Response) => {
  res.json({
    status: "Server is Running Ok",
    message: "Welcome to Cosmium Production Server",
  });
});

app.use("/api/v1", apiRoutes);

app.get("/health/database", async (_elreq: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use(errorHandler);

export default app;

import { Router } from "express";
import { paymentLimiter } from "../../../middleware/rate-limit.middleware.ts";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  createOrder,
  verifyOrder,
  webhook,
} from "../controllers/payments.controller.ts";

const paymentRoutes = Router();

paymentRoutes.post("/webhook", webhook);
paymentRoutes.post("/create-order", requireAuth, paymentLimiter, createOrder);
paymentRoutes.post("/verify", requireAuth, paymentLimiter, verifyOrder);

export default paymentRoutes;

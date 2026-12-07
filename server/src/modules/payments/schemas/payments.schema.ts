import { z } from "zod";

export const createOrderSchema = z.object({
  planTier: z.enum(["LEARNER", "SCHOLAR", "MASTER"]),
  customerName: z.string().trim().min(2, "Enter your full name").max(100),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  billingAddress: z.string().trim().min(10, "Enter your full billing address").max(500),
});

export const verifyOrderSchema = z.object({
  orderId: z.string().trim().min(5, "Invalid order ID").max(60),
});

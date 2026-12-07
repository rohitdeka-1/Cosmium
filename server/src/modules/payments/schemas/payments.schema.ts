import { z } from "zod";

export const createOrderSchema = z.object({
  planTier: z.enum(["LEARNER", "SCHOLAR", "MASTER"]),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number")
    .optional(),
});

export const verifyOrderSchema = z.object({
  orderId: z.string().trim().min(5, "Invalid order ID").max(60),
});

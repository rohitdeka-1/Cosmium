import { rateLimit } from "express-rate-limit";

const windowMs = 15 * 60 * 1000;

function limiter(limit: number) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please try again later.",
    },
  });
}

export const authLimiter = limiter(20);
export const aiLimiter = limiter(30);
export const executionLimiter = limiter(60);
export const paymentLimiter = limiter(30);
export const projectCreationLimiter = limiter(20);
export const passwordResetLimiter = limiter(5);
export const projectSessionStatusLimiter = limiter(120);

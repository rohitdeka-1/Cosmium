import type { PlanTier, UserRole } from "../../../generated/prisma/enums.ts";

export interface safeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  plan: PlanTier;
  creditsBalance: number;
  termsAccepted: boolean;
  termsAcceptedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type RegisterDTO = {
  name: string;
  email: string;
  password: string;
  termsAccepted: boolean;
};

export type LoginDTO = {
  email: string;
  password: string;
};

export type JWTUser = {
  userId: string;
  email: string;
  tokenVersion: number;
};

export interface AuthResponse {
  user: safeUser;
  token: string;
}

export interface AuthServiceResult extends AuthResponse {
  refreshToken: string;
}

export interface RefreshResponse {
  token: string;
  refreshToken: string;
}

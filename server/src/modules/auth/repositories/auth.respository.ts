import prisma from "../../../config/database.ts";
import type { safeUser } from "../types/auth.types.ts";

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  plan: true,
  creditsBalance: true,
  termsAccepted: true,
  termsAcceptedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const findUserByEmail = async (email: string) => {
  return prisma.user.findUnique({
    where: { email },
  });
};

export const findUserByCanonicalEmail = async (canonicalEmail: string) => {
  return prisma.user.findFirst({
    where: { canonicalEmail },
    select: { id: true, isBanned: true },
  });
};

export const findUserId = async (id: string): Promise<safeUser | null> => {
  return prisma.user.findUnique({
    where: { id },
    select: safeUserSelect,
  });
};

export const createUser = async (data: { name: string; email: string; canonicalEmail: string; passwordHash: string; creditsBalance: number; termsAccepted: boolean; termsAcceptedAt: Date; }) => {
  return prisma.user.create({
    data,
    select: safeUserSelect,
  });
};

export const updateUserRefreshToken = async (userId: string, refreshTokenHash: string | null
) => {
  return prisma.user.update({
    where: { id: userId },
    data: { refreshTokenHash },
    select: { id: true },
  });
};

export const findUserWithRefreshTokenById = async (id: string) => {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      role: true,
      isBanned: true,
      refreshTokenHash: true,
      tokenVersion: true,
    },
  });
};

export const revokeUserSession = async (userId: string) => {
  return prisma.user.update({
    where: { id: userId },
    data: {
      refreshTokenHash: null,
      tokenVersion: { increment: 1 },
    },
    select: { id: true },
  });
};
export const updateUserName = async (id: string, name: string
): Promise<safeUser> => {
  return prisma.user.update({
    where: { id },
    data: { name },
    select: safeUserSelect,
  });
};

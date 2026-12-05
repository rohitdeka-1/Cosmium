import prisma from "../../../config/database.ts"
import type { safeUser } from "../types/auth.types.ts";

const safeUserSelect = {
    id: true,
    name: true,
    email: true,
    createdAt: true,
    updatedAt: true
} as const;



export const findUserByEmail = async (email: string) => {
    return prisma.user.findUnique({
        where: { email },
    })
}

export const findUserId = async (id: string): Promise<safeUser | null> => {
    return prisma.user.findUnique({
        where: { id },
        select: safeUserSelect,
    })
}

export const createUser = async (data: { name: string, email: string, passwordHash: string }) => {
    return prisma.user.create({
        data,
        select: safeUserSelect,
    });
};

export const updateUserRefreshToken = async (
    userId: string,
    refreshTokenHash: string | null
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
            refreshTokenHash: true,
        },
    });
};
import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken";
import {
    createUser,
    findUserByEmail,
    findUserId,
    findUserWithRefreshTokenById,
    revokeUserSession,
    updateUserRefreshToken,
} from "../repositories/auth.respository.ts";
import type { AuthServiceResult, JWTUser, LoginDTO, RefreshResponse, RegisterDTO, safeUser } from "../types/auth.types.ts";
import envConfig from "../../../config/envConfig.ts";
import { getPlanAllowance } from "../../credits/services/plans.service.ts";
import { PlanTier } from "../../../generated/prisma/enums.ts";

export class UserAlreadyExistsError extends Error {}
export class InvalidCredentialsError extends Error {}
export class SessionExpiredError extends Error {}

const hashToken = (token: string): string => {
    return createHash("sha256").update(token).digest("hex");
};

const signToken = (payload: JWTUser) => {
    return jwt.sign(payload, envConfig.JWT_SECRET!, { expiresIn: envConfig.JWT_EXPIRES_IN } as jwt.SignOptions);
}

const signRefreshToken = (payload: JWTUser) => {
    return jwt.sign(
        { ...payload, jti: randomUUID() },
        envConfig.REFRESH_TOKEN_SECRET!,
        { expiresIn: envConfig.REFRESH_TOKEN_EXPIRES_IN } as jwt.SignOptions
    );
};

export const registerUser = async (data: RegisterDTO): Promise<AuthServiceResult> => {
    const existingUser = await findUserByEmail(data.email);
    if (existingUser) {
        throw new UserAlreadyExistsError("User already exists");
    }

    const SALT = 10;
    const passwordHash = await bcrypt.hash(data.password, SALT);

    let user;
    try {
        user = await createUser({ name: data.name, email: data.email, passwordHash, creditsBalance: await getPlanAllowance(PlanTier.FREE) });
    } catch (err) {
        // Another request may have registered the email after the initial lookup.
        if (typeof err === "object" && err !== null && "code" in err && err.code === "P2002") {
            throw new UserAlreadyExistsError("User already exists");
        }
        throw err;
    }

    const payload: JWTUser = { userId: user.id, email: user.email, tokenVersion: 0 };
    const token = signToken(payload);
    const refreshToken = signRefreshToken(payload);
    await updateUserRefreshToken(user.id, hashToken(refreshToken));

    return { user, token, refreshToken };
}

export const loginUser = async (data: LoginDTO): Promise<AuthServiceResult> => {
    const user = await findUserByEmail(data.email);

    if (!user) {
        throw new InvalidCredentialsError("Invalid email or password");
    }

    const isMatch = await bcrypt.compare(data.password, user.passwordHash);

    if (!isMatch) {
        throw new InvalidCredentialsError("Invalid email or password");
    }

    const { passwordHash: _, refreshTokenHash: _rt, tokenVersion, creditsResetAt: _cra, ...rest } = user;

    const payload: JWTUser = { userId: user.id, email: user.email, tokenVersion };
    const token = signToken(payload);
    const refreshToken = signRefreshToken(payload);
    await updateUserRefreshToken(user.id, hashToken(refreshToken));

    return { user: rest, token, refreshToken };
}

export const refreshUserToken = async (refreshToken: string): Promise<RefreshResponse> => {
    let decoded: JWTUser;
    try {
        decoded = jwt.verify(refreshToken, envConfig.REFRESH_TOKEN_SECRET!) as JWTUser;
    } catch {
        throw new SessionExpiredError("Refresh token expired or invalid. Please log in again.");
    }

    const user = await findUserWithRefreshTokenById(decoded.userId);
    if (
        !user ||
        !user.refreshTokenHash ||
        user.refreshTokenHash !== hashToken(refreshToken) ||
        user.tokenVersion !== decoded.tokenVersion
    ) {
        throw new SessionExpiredError("Session is no longer active. Please log in again.");
    }

    const payload: JWTUser = { userId: user.id, email: user.email, tokenVersion: user.tokenVersion };
    const newToken = signToken(payload);
    const newRefreshToken = signRefreshToken(payload);
    await updateUserRefreshToken(user.id, hashToken(newRefreshToken));

    return { token: newToken, refreshToken: newRefreshToken };
};

export const logoutUser = async (userId: string): Promise<void> => {
    await revokeUserSession(userId);
};

export const getCurrentUser = async (userId: string): Promise<safeUser> => {
    const user = await findUserId(userId);
    if (!user) {
        throw new Error("User not found");
    }
    return user;
};

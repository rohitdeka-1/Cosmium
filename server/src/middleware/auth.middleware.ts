import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken"
import envConfig from "../config/envConfig.ts";
import { UserRole } from "../generated/prisma/enums.ts";
import { findUserWithRefreshTokenById } from "../modules/auth/repositories/auth.respository.ts";
import type { JWTUser } from "../modules/auth/types/auth.types.ts";

export interface AuthRequest extends Request {
    user?: JWTUser & { role?: UserRole }
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({
            message: "Unauthorized: Missing Token"
        });
        return;
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
        res.status(401).json({
            message: "Unauthorized: Invalid Token"
        })
        return;
    }
    try {
        const decoded = jwt.verify(token, envConfig.JWT_SECRET!) as JWTUser
        const activeUser = await findUserWithRefreshTokenById(decoded.userId);
        if (
            !activeUser ||
            !activeUser.refreshTokenHash ||
            activeUser.tokenVersion !== decoded.tokenVersion
        ) {
            res.status(401).json({
                success: false,
                code: "SESSION_REVOKED",
                message: "Unauthorized: Session has been revoked"
            })
            return;
        }

        req.user = { ...decoded, role: activeUser.role };
        next();

    } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
            res.status(401).json({
                success: false,
                code: "TOKEN_EXPIRED",
                message: "Unauthorized: Token Expired"
            })
            return;
        }

        res.status(401).json({
            success: false,
            code: "INVALID_TOKEN",
            message: "Unauthorized: Invalid Token"
        })
        return;
    }
}

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
        res.status(403).json({
            success: false,
            message: "Forbidden: Admin access required"
        });
        return;
    }
    next();
};
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken"
import envConfig from "../config/envConfig.ts";
import type { JWTUser } from "../modules/auth/types/auth.types.ts";

export interface AuthRequest extends Request {
    user?: JWTUser
}

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction): void => {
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
        req.user = decoded;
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
import type { Request, Response } from "express"
import { loginSchema, registerSchema } from "../schemas/auth.schema.ts"
import { getCurrentUser, InvalidCredentialsError, loginUser, registerUser, UserAlreadyExistsError } from "../services/auth.services.ts";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";

export const register = async (req: Request, res: Response): Promise<void> => {

    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
        res.status(400).json({
            message: "validation Failed",
            errors: parsed.error.flatten().fieldErrors,
        })
        return;
    }

    try {

        const result = await registerUser(parsed.data);
        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result,
        })

    } catch (err) {
        if (err instanceof UserAlreadyExistsError) {
            res.status(409).json({ success: false, message: err.message });
            return;
        }
        console.error(err)
        res.status(500).json({
            success: false,
            message: "Internal server error",
        })
    }

};


export const login = async (req: Request, res: Response): Promise<void> => {

    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
        res.status(400).json({
            message: "validation Failed",
            errors: parsed.error.flatten().fieldErrors
        })
        return;
    }

    try {

        const result = await loginUser(parsed.data);
        res.status(200).json({
            success: true,
            message: "User logged in successfully",
            data: result,
        })

    } catch (err) {
        if (err instanceof InvalidCredentialsError) {
            res.status(401).json({ success: false, message: err.message });
            return;
        }
        console.error(err)
        res.status(500).json({
            success: false,
            message: "Internal server error",
        })
    }

}

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
        res.status(401).json({
            success: false,
            message: "Unauthorized",
        })
        return;
    }

    try {
        const user = await getCurrentUser(req.user.userId);
        res.status(200).json({
            success: true,
            message: "User fetched successfully",
            data: user,
        })
    } catch (err) {
        const message = err instanceof Error ? err.message : "User not found";

        res.status(404).json({
            success: true,
            message,
        })
    }
}

import type { Request, Response } from "express"
import { loginSchema, registerSchema } from "../schemas/auth.schema.ts"
import { loginUser, registerUser } from "../services/auth.services.ts";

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
        console.error(err);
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
        console.error(err)
    }

}

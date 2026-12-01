import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken";
import { createUser, findUserByEmail, findUserId } from "../repositories/auth.respository.ts";
import type { AuthResponse, JWTUser, LoginDTO, RegisterDTO, safeUser } from "../types/auth.types.ts";
import envConfig from "../../../config/envConfig.ts";

const signToken = (payload: JWTUser) => {
    return jwt.sign(payload, envConfig.JWT_SECRET!, { expiresIn: envConfig.JWT_EXPIRES_IN } as jwt.SignOptions);
}

export const registerUser = async (data: RegisterDTO): Promise<AuthResponse> => {
    const existingUser = await findUserByEmail(data.email);
    if (existingUser) {
        throw new Error("User already Exists");
    }

    const SALT = 10;
    const passwordHash = await bcrypt.hash(data.password, SALT);

    const user = await createUser({
        name: data.name,
        email: data.email,
        passwordHash: passwordHash,
    })

    const token = signToken({ userId: user.id, email: user.email });
    return { user, token };
}

export const loginUser = async (data: LoginDTO) => {
    const user = await findUserByEmail(data.email);

    if (!user) {
        throw new Error("Invalid Email or Password");
    }

    const isMatch = await bcrypt.compare(data.password, user.passwordHash);

    if (!isMatch) {
        throw new Error("Invalid Email or Password");
    }

    const { passwordHash: _, ...rest } = user;

    const token = signToken({ userId: user.id, email: user.email });
    return { user: rest, token };
}

export const getCurrentUser = async (userId: string): Promise<safeUser> => {
    const user = await findUserId(userId);
    if (!user) {
        throw new Error("User not found");
    }
    return user;
};
export interface safeUser {
    id: string;
    name: string;
    email: string;
    createdAt: Date;
    updatedAt: Date;
}

export type RegisterDTO = {
    name: string;
    email: string;
    password: string;
}

export type LoginDTO = {
    email: string;
    password: string;
}

export type JWTUser = {
    userId: string;
    email: string;
}

export interface AuthResponse {
    user: safeUser;
    token: string;
    refreshToken: string;
}

export interface RefreshResponse {
    token: string;
    refreshToken: string;
}
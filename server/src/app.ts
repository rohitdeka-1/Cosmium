import express, { type Express, type Request, type Response } from "express";
import prisma from "./config/database.ts";

const app: Express = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get("/", (req: Request, res: Response) => {
    res.json({
        status: "Server is Running Ok",
        message: "Welcome to Cosmium"
    })
})

app.get("/health/database", async (_req: Request, res: Response) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ status: "ok", database: "connected" });
    } catch {
        res.status(503).json({ status: "error", database: "unavailable" });
    }
});

export default app;

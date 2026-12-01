import app from "./app.ts"
import envConfig from "./config/envConfig.ts"
import prisma from "./config/database.ts"

const PORT: number = envConfig.PORT;


const startServer = async () => {
    try {
        await prisma.$connect();
        console.log("Prisma Connected");

        app.listen(PORT, () => {
            console.log(`Server Started at http://localhost:${PORT}`)
        })
    } catch (error) {
        console.log(error)
        process.exit(1)
    }
}

void startServer();

const shutdown = async () => {
    await prisma.$disconnect();
    process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
import envConfig from "./envConfig.ts";

const adapter = new PrismaPg({ connectionString: envConfig.DATABASE_URL });

const prisma = new PrismaClient({ adapter });

export default prisma;

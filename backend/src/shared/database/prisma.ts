import { PrismaClient, type Prisma } from "@prisma/client";

export const prisma = new PrismaClient();

/** Use as the type of `db` when a function must run inside a transaction. */
export type Db = PrismaClient | Prisma.TransactionClient;

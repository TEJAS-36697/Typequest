import { createSqlitePrismaAdapter } from './sqlitePrismaAdapter.js';

const globalForPrisma = globalThis;

function initPrismaClient() {
  return createSqlitePrismaAdapter();
}

export const prisma = globalForPrisma.__typequestPrisma || initPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__typequestPrisma = prisma;
}

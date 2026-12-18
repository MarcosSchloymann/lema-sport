const { PrismaClient } = require("@prisma/client");
const { applyLemaSchema } = require("./neon-schema");

applyLemaSchema();

/** Neon free se suspende tras unos minutos sin uso: despertar puede tardar varios segundos. */
function withRuntimeParams(url) {
  if (!url) return url;
  try {
    const next = new URL(url);
    if (!next.searchParams.has("connect_timeout")) next.searchParams.set("connect_timeout", "15");
    if (/-pooler\./i.test(next.hostname) && !next.searchParams.has("pgbouncer")) {
      next.searchParams.set("pgbouncer", "true");
    }
    return next.toString();
  } catch {
    return url;
  }
}

process.env.DATABASE_URL = withRuntimeParams(process.env.DATABASE_URL);

const CONNECTION_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024"]);

function isConnectionError(err) {
  if (CONNECTION_CODES.has(err?.code) || CONNECTION_CODES.has(err?.errorCode)) return true;
  return /closed the connection|can't reach database|connection terminated|ECONNRESET|ETIMEDOUT/i.test(
    String(err?.message || "")
  );
}

const MAX_RETRIES = 3;

const prisma = new PrismaClient().$extends({
  query: {
    async $allOperations({ args, query }) {
      for (let attempt = 0; ; attempt += 1) {
        try {
          return await query(args);
        } catch (err) {
          if (attempt >= MAX_RETRIES || !isConnectionError(err)) throw err;
          console.warn(`Postgres no respondió (${err.code || err.errorCode || "conexión"}). Reintento ${attempt + 1}...`);
          await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
        }
      }
    },
  },
});

module.exports = { prisma };

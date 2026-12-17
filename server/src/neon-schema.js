const LEMA_SCHEMA = "lemasport";

function databaseName(url) {
  try {
    return decodeURIComponent(new URL(url).pathname.replace(/^\//, "").split("/")[0] || "");
  } catch {
    return "";
  }
}

function schemaName(url) {
  try {
    return new URL(url).searchParams.get("schema") || "";
  } catch {
    return "";
  }
}

/** En el proyecto Neon compartido, la base se llama neondb. Las tablas de Mi Dulce Cata viven en public. */
function usesSharedNeonDatabase(url) {
  return databaseName(url) === "neondb";
}

function withLemaSchema(url) {
  if (!url || !usesSharedNeonDatabase(url)) return url;
  const current = schemaName(url);
  if (current && current !== "public") return url;
  const next = new URL(url);
  next.searchParams.set("schema", LEMA_SCHEMA);
  return next.toString();
}

function applyLemaSchema(env = process.env) {
  if (env.DATABASE_URL) env.DATABASE_URL = withLemaSchema(env.DATABASE_URL);
  if (env.DIRECT_URL) env.DIRECT_URL = withLemaSchema(env.DIRECT_URL);
  return env;
}

module.exports = {
  LEMA_SCHEMA,
  databaseName,
  schemaName,
  usesSharedNeonDatabase,
  withLemaSchema,
  applyLemaSchema,
};

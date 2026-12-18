const { execSync } = require("child_process");
const path = require("path");
const { applyLemaSchema, LEMA_SCHEMA, schemaName } = require("../server/src/neon-schema");

const root = path.resolve(__dirname, "..");
const serverDir = path.join(root, "server");
const clientDir = path.join(root, "client");

function run(command, cwd, env = process.env) {
  console.log(`\n> ${command}`);
  execSync(command, { cwd, stdio: "inherit", shell: true, env });
}

function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function withConnectTimeout(url) {
  if (!url) return url;
  const sep = url.includes("?") ? "&" : "?";
  if (/[?&]connect_timeout=/i.test(url)) return url;
  return `${url}${sep}connect_timeout=30`;
}

/** Neon pooler no soporta bien pg_advisory_lock; migrate necesita el host directo. */
function migrateEnv() {
  const env = applyLemaSchema({ ...process.env });
  env.PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK = "1";

  let url = env.DIRECT_URL || env.DATABASE_URL || "";
  if (env.DIRECT_URL) {
    console.log("prisma migrate deploy usa DIRECT_URL.");
  } else if (/-pooler\./i.test(url)) {
    url = url.replace(/-pooler\./gi, ".");
    console.log("Neon pooler detectado: migrate usa el endpoint directo.");
  }
  env.DATABASE_URL = withConnectTimeout(url);
  if (schemaName(env.DATABASE_URL) === LEMA_SCHEMA) {
    console.log(`Las tablas de Lema Sport van al esquema ${LEMA_SCHEMA}, separado de public.`);
  }
  return env;
}

// Prisma 6 exige --schema (o --url) en db execute. La URL sale de DATABASE_URL.
const DB_EXECUTE = "npx prisma db execute --stdin --schema prisma/schema.prisma";

function wakeDatabase(env) {
  console.log("\n> Despertando Postgres (Neon cold start)...");
  try {
    execSync(DB_EXECUTE, {
      cwd: serverDir,
      stdio: ["pipe", "inherit", "inherit"],
      shell: true,
      env,
      input: "SELECT 1;\n",
    });
  } catch {
    console.warn("Wake falló; se intenta migrate igual.");
  }
}

/** Si falla, migrate deploy crea el esquema igual al aplicar las migraciones. */
function ensureLemaSchema(env) {
  if (schemaName(env.DATABASE_URL) !== LEMA_SCHEMA) return;
  console.log(`\n> Creando el esquema ${LEMA_SCHEMA} si todavía no existe...`);
  try {
    execSync(DB_EXECUTE, {
      cwd: serverDir,
      stdio: ["pipe", "inherit", "inherit"],
      shell: true,
      env,
      input: `CREATE SCHEMA IF NOT EXISTS ${LEMA_SCHEMA};\n`,
    });
  } catch {
    console.warn("No se pudo crear el esquema antes de migrar; migrate deploy lo crea.");
  }
}

function migrateDeploy() {
  const env = migrateEnv();
  wakeDatabase(env);
  ensureLemaSchema(env);
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      run("npx prisma migrate deploy", serverDir, env);
      return;
    } catch (error) {
      lastError = error;
      if (attempt === 3) break;
      console.warn(`migrate deploy falló (intento ${attempt}/3). Reintento en 8s...`);
      sleep(8000);
      wakeDatabase(env);
    }
  }
  throw lastError;
}

const major = Number(process.versions.node.split(".")[0]);
if (major < 20) {
  console.error("Se necesita Node.js 20 o superior.");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL. Configurala en Render con la URL de Neon.");
  process.exit(1);
}

run("npm install", root);
run("npm install --include=dev", serverDir);
run("npm install --include=dev", clientDir);
run("npx prisma generate", serverDir);
migrateDeploy();
run("npm run build", clientDir);

console.log("\nBuild de Render listo.");

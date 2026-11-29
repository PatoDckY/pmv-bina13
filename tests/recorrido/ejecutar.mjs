// Recorre la aplicación (servicios y consultas reales) contra una base local desechable.
// Cada archivo de recorrido usa su propia base: así no dependen del orden.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { BASE, levantarBaseLocal, raiz } from "../db/servidor-local.mjs";

const archivos = readdirSync(join(raiz, "tests", "recorrido"))
  .filter((nombre) => nombre.endsWith(".recorrido.ts"))
  .sort();

async function recorrer(archivo) {
  const servidor = await levantarBaseLocal();
  try {
    probar(servidor, archivo);
  } finally {
    servidor.detener();
  }
}

function probar(servidor, archivo) {
  console.log(`\n=== ${archivo}`);

  // Estas variables tienen prioridad sobre .env.local: nada sale hacia Neon.
  const env = {
    ...process.env,
    DATABASE_URL: `postgresql://prueba:prueba@db.pmv-local.test/${BASE}`,
    SESSION_SECRET: randomBytes(32).toString("base64url"),
    PG_LOCAL_PUERTO: String(servidor.puerto),
  };
  const adaptador = pathToFileURL(join(raiz, "tests", "recorrido", "neon-local.mjs")).href;

  // El script de semilla crea los negocios y el usuario del equipo.
  const semilla = spawnSync(
    process.execPath,
    ["--import", adaptador, "--experimental-strip-types",
      "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", join(raiz, "scripts", "semilla.mts")],
    { cwd: raiz, env, encoding: "utf8" },
  );
  env.PRUEBA_CLAVE_EQUIPO = semilla.stdout.match(/Contraseña: (\S+)/)?.[1] ?? "";
  if (semilla.status !== 0 || !env.PRUEBA_CLAVE_EQUIPO) {
    throw new Error(`La semilla falló. ${semilla.stderr}`);
  }
  console.log("Semilla ejecutada en la base local.");

  const pruebas = spawnSync(
    process.execPath,
    [join(raiz, "node_modules", "vitest", "vitest.mjs"), "run", "--config",
      "vitest.recorrido.config.mts", archivo],
    { cwd: raiz, env, stdio: "inherit" },
  );
  if (pruebas.status !== 0) throw new Error(`${archivo} tiene fallas.`);
}

try {
  if (archivos.length === 0) throw new Error("No hay archivos de recorrido.");
  for (const archivo of archivos) await recorrer(archivo);
} catch (error) {
  console.error(`\nRecorrido FALLIDO: ${error.message}`);
  process.exitCode = 1;
}

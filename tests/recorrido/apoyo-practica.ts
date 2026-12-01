// Ejecuta scripts/practica.mts contra la base local desechable, con el adaptador de
// pruebas. Nunca usa .env.local: la dirección es local y ficticia.
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const ENDPOINT_PRUEBA = "ep-prueba-local";
// El driver la convierte en api.pmv-local.test, que atiende neon-local.mjs.
export const URL_PRUEBA = `postgresql://prueba:clave-de-prueba@${ENDPOINT_PRUEBA}.pmv-local.test/pmv_prueba_desechable`;

const raiz = process.cwd();
const adaptador = pathToFileURL(join(raiz, "tests", "recorrido", "neon-local.mjs")).href;

// databaseUrl null: la ventana no tiene DATABASE_URL.
export function correrPractica(argumentos: string[], databaseUrl: string | null = URL_PRUEBA) {
  const env: NodeJS.ProcessEnv = { ...process.env };
  if (databaseUrl === null) delete env.DATABASE_URL;
  else env.DATABASE_URL = databaseUrl;
  const r = spawnSync(
    process.execPath,
    ["--import", adaptador, "--experimental-strip-types",
      "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", join(raiz, "scripts", "practica.mts"),
      ...argumentos],
    { cwd: raiz, env, encoding: "utf8", timeout: 60_000 },
  );
  return { status: r.status, salida: `${r.stdout}${r.stderr}` };
}

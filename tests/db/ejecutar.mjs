// Prueba las restricciones de la base en un PostgreSQL local desechable.
import { join } from "node:path";

import { BASE, levantarBaseLocal, raiz } from "./servidor-local.mjs";

let servidor;
try {
  servidor = await levantarBaseLocal();
  const nulo = process.platform === "win32" ? "NUL" : "/dev/null";
  servidor.psql(BASE, ["-v", `nulo=${nulo}`, "-f", join(raiz, "tests", "db", "protecciones.sql")]);
} catch (error) {
  console.error(`\nPruebas de base FALLIDAS: ${error.message}`);
  process.exitCode = 1;
} finally {
  servidor?.detener();
}

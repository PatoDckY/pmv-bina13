import "server-only";

import { validarEntorno, type Entorno } from "./env-schema";

let entorno: Entorno | undefined;

// Se valida al primer uso y no al importar, para que `npm run build`
// funcione aunque todavía no exista .env.local.
export function obtenerEntorno(): Entorno {
  return (entorno ??= validarEntorno(process.env));
}

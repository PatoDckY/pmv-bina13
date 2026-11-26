import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { obtenerEntorno } from "../config/env";
import * as schema from "./schema";

function crearDb() {
  return drizzle({ client: neon(obtenerEntorno().DATABASE_URL), schema });
}

let db: ReturnType<typeof crearDb> | undefined;

// El driver HTTP no admite transacciones interactivas. Para varias escrituras
// que deban ocurrir juntas se usa db.batch([...]), con los UUID ya generados.
export function obtenerDb() {
  return (db ??= crearDb());
}

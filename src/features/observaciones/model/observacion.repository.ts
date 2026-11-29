import "server-only";

import { and, asc, eq, isNull, sql } from "drizzle-orm";

import { obtenerDb } from "@/core/db/client";
import { correccionesObservacion, jornadas, observaciones } from "@/core/db/schema";

import type { DatosObservacion } from "./reglas";

// Devuelve null si la jornada no existe.
export async function estadoDeJornada(jornadaId: string) {
  const [fila] = await obtenerDb()
    .select({ preparadaEn: jornadas.preparadaEn })
    .from(jornadas)
    .where(eq(jornadas.id, jornadaId));
  return fila ? { preparada: fila.preparadaEn !== null } : null;
}

export async function buscar(jornadaId: string) {
  const [fila] = await obtenerDb()
    .select()
    .from(observaciones)
    .where(eq(observaciones.jornadaId, jornadaId));
  return fila ?? null;
}

export async function listarCorrecciones(jornadaId: string) {
  return obtenerDb()
    .select()
    .from(correccionesObservacion)
    .where(eq(correccionesObservacion.jornadaId, jornadaId))
    .orderBy(asc(correccionesObservacion.numero));
}

// La hora real la pone un disparador; aquí solo se indica que se revisa.
const revision = (revisar: boolean) => (revisar ? sql`now()` : null);

// Devuelve false si la jornada ya tenía observación.
export async function crear(
  jornadaId: string,
  datos: DatosObservacion,
  revisar: boolean,
): Promise<boolean> {
  const filas = await obtenerDb()
    .insert(observaciones)
    .values({ jornadaId, ...datos, revisadaEn: revision(revisar) })
    .onConflictDoNothing({ target: observaciones.jornadaId })
    .returning({ id: observaciones.jornadaId });
  return filas.length > 0;
}

// Solo guarda sobre el borrador en la versión que se estaba editando.
export async function actualizarBorrador(
  jornadaId: string,
  version: Date,
  datos: DatosObservacion,
  revisar: boolean,
): Promise<boolean> {
  const filas = await obtenerDb()
    .update(observaciones)
    .set({ ...datos, revisadaEn: revision(revisar) })
    .where(
      and(
        eq(observaciones.jornadaId, jornadaId),
        eq(observaciones.actualizadaEn, version),
        isNull(observaciones.revisadaEn),
      ),
    )
    .returning({ id: observaciones.jornadaId });
  return filas.length > 0;
}

// Devuelve false si ese número de corrección ya existe.
export async function insertarCorreccion(
  datos: DatosObservacion & { jornadaId: string; numero: number; motivo: string },
): Promise<boolean> {
  const filas = await obtenerDb()
    .insert(correccionesObservacion)
    .values(datos)
    .onConflictDoNothing({
      target: [correccionesObservacion.jornadaId, correccionesObservacion.numero],
    })
    .returning({ id: correccionesObservacion.id });
  return filas.length > 0;
}

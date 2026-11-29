import "server-only";

import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";

import { obtenerDb } from "@/core/db/client";
import {
  correccionesElegibilidad,
  exclusionesJornada,
  jornadas,
  negocios,
} from "@/core/db/schema";

import type { JornadaRevisada } from "./reglas";

const columnas = {
  id: jornadas.id,
  negocio: negocios.codigo,
  fecha: jornadas.fecha,
  origen: jornadas.origen,
  elegible: jornadas.elegible,
  motivo: jornadas.motivo,
  registradaEn: jornadas.elegibilidadRegistradaEn,
  versionApp: jornadas.versionApp,
  preparadaEn: jornadas.preparadaEn,
  actualizadaEn: jornadas.actualizadaEn,
};

export async function listarNegocios() {
  return obtenerDb()
    .select({ id: negocios.id, codigo: negocios.codigo, esDemo: negocios.esDemo })
    .from(negocios)
    .orderBy(asc(negocios.codigo));
}

export async function listar() {
  return obtenerDb()
    .select(columnas)
    .from(jornadas)
    .innerJoin(negocios, eq(jornadas.negocioId, negocios.id))
    .orderBy(desc(jornadas.fecha), asc(negocios.codigo), asc(jornadas.origen));
}

export async function buscar(id: string) {
  const [fila] = await obtenerDb()
    .select(columnas)
    .from(jornadas)
    .innerJoin(negocios, eq(jornadas.negocioId, negocios.id))
    .where(eq(jornadas.id, id));
  return fila ?? null;
}

export async function buscarExistente(
  datos: Pick<JornadaRevisada, "negocioId" | "fecha" | "origen">,
): Promise<string | null> {
  const [fila] = await obtenerDb()
    .select({ id: jornadas.id })
    .from(jornadas)
    .where(
      and(
        eq(jornadas.negocioId, datos.negocioId),
        eq(jornadas.fecha, datos.fecha),
        eq(jornadas.origen, datos.origen),
      ),
    );
  return fila?.id ?? null;
}

// Devuelve null si ya había una jornada con ese negocio, fecha y origen.
export async function insertar(
  datos: JornadaRevisada & { versionApp: string },
): Promise<string | null> {
  const [fila] = await obtenerDb()
    .insert(jornadas)
    .values(datos)
    .onConflictDoNothing({ target: [jornadas.negocioId, jornadas.fecha, jornadas.origen] })
    .returning({ id: jornadas.id });
  return fila?.id ?? null;
}

export async function listarCorrecciones(jornadaId: string) {
  return obtenerDb()
    .select({
      id: correccionesElegibilidad.id,
      elegibleCorregido: correccionesElegibilidad.elegibleCorregido,
      motivo: correccionesElegibilidad.motivo,
      creadoEn: correccionesElegibilidad.creadoEn,
    })
    .from(correccionesElegibilidad)
    .where(eq(correccionesElegibilidad.jornadaId, jornadaId))
    .orderBy(asc(correccionesElegibilidad.creadoEn));
}

export async function insertarCorreccion(datos: {
  jornadaId: string;
  elegibleCorregido: boolean;
  motivo: string;
}): Promise<void> {
  await obtenerDb().insert(correccionesElegibilidad).values(datos);
}

export async function buscarExclusion(jornadaId: string) {
  const [fila] = await obtenerDb()
    .select({ motivo: exclusionesJornada.motivo, creadoEn: exclusionesJornada.creadoEn })
    .from(exclusionesJornada)
    .where(eq(exclusionesJornada.jornadaId, jornadaId));
  return fila ?? null;
}

// Devuelve false si ya estaba excluida.
export async function insertarExclusion(jornadaId: string, motivo: string): Promise<boolean> {
  const filas = await obtenerDb()
    .insert(exclusionesJornada)
    .values({ jornadaId, motivo })
    .onConflictDoNothing({ target: exclusionesJornada.jornadaId })
    .returning({ id: exclusionesJornada.jornadaId });
  return filas.length > 0;
}

// Devuelve false si no existe o ya estaba preparada.
export async function marcarPreparada(id: string): Promise<boolean> {
  const filas = await obtenerDb()
    .update(jornadas)
    .set({ preparadaEn: sql`now()` })
    .where(and(eq(jornadas.id, id), isNull(jornadas.preparadaEn)))
    .returning({ id: jornadas.id });
  return filas.length > 0;
}

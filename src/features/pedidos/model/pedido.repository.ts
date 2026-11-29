import "server-only";

import { and, asc, eq, exists, isNotNull, isNull, sql } from "drizzle-orm";

import { obtenerDb } from "@/core/db/client";
import { jornadas, pedidos } from "@/core/db/schema";

import type { DatosPedido } from "./reglas";

// Devuelve null si la jornada no existe.
export async function estadoDeJornada(jornadaId: string) {
  const [fila] = await obtenerDb()
    .select({ preparadaEn: jornadas.preparadaEn })
    .from(jornadas)
    .where(eq(jornadas.id, jornadaId));
  return fila ? { preparada: fila.preparadaEn !== null } : null;
}

export async function listar(jornadaId: string) {
  return obtenerDb()
    .select()
    .from(pedidos)
    .where(eq(pedidos.jornadaId, jornadaId))
    .orderBy(asc(pedidos.folio));
}

// El pedido debe pertenecer a esa jornada.
export async function buscar(jornadaId: string, pedidoId: string) {
  const [fila] = await obtenerDb()
    .select()
    .from(pedidos)
    .where(and(eq(pedidos.id, pedidoId), eq(pedidos.jornadaId, jornadaId)));
  return fila ?? null;
}

// Pone actualizada_en solo si la jornada ya está preparada y el pedido indicado
// quedó guardado en ella. Va en el mismo db.batch que la escritura del pedido.
function marcarActualizada(jornadaId: string, pedidoId: string) {
  const db = obtenerDb();
  return db
    .update(jornadas)
    .set({ actualizadaEn: sql`now()` })
    .where(
      and(
        eq(jornadas.id, jornadaId),
        isNotNull(jornadas.preparadaEn),
        exists(
          db
            .select({ uno: sql`1` })
            .from(pedidos)
            .where(and(eq(pedidos.id, pedidoId), eq(pedidos.jornadaId, jornadaId))),
        ),
      ),
    );
}

// Devuelve false si el folio ya existe en la jornada.
export async function insertar(jornadaId: string, datos: DatosPedido): Promise<boolean> {
  const db = obtenerDb();
  const id = crypto.randomUUID(); // se conoce antes de insertar
  const [filas] = await db.batch([
    db
      .insert(pedidos)
      .values({ id, jornadaId, ...datos })
      .onConflictDoNothing({ target: [pedidos.jornadaId, pedidos.folio] })
      .returning({ id: pedidos.id }),
    marcarActualizada(jornadaId, id),
  ]);
  return filas.length > 0;
}

export async function actualizar(
  jornadaId: string,
  pedidoId: string,
  datos: DatosPedido,
): Promise<boolean> {
  const db = obtenerDb();
  const [filas] = await db.batch([
    db
      .update(pedidos)
      .set(datos)
      .where(and(eq(pedidos.id, pedidoId), eq(pedidos.jornadaId, jornadaId)))
      .returning({ id: pedidos.id }),
    marcarActualizada(jornadaId, pedidoId),
  ]);
  return filas.length > 0;
}

// Solo borra si la jornada no está preparada.
export async function borrar(jornadaId: string, pedidoId: string): Promise<boolean> {
  const db = obtenerDb();
  const filas = await db
    .delete(pedidos)
    .where(
      and(
        eq(pedidos.id, pedidoId),
        eq(pedidos.jornadaId, jornadaId),
        exists(
          db
            .select({ uno: sql`1` })
            .from(jornadas)
            .where(and(eq(jornadas.id, jornadaId), isNull(jornadas.preparadaEn))),
        ),
      ),
    )
    .returning({ id: pedidos.id });
  return filas.length > 0;
}

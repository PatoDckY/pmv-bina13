import "server-only";

import { and, asc, eq, isNotNull, notExists, sql } from "drizzle-orm";

import { obtenerDb } from "@/core/db/client";
import {
  eventos,
  exclusionesJornada,
  jornadas,
  pedidos,
  seguimientos,
} from "@/core/db/schema";

import type { Responsable } from "./responsable";

const CONSULTA = "vista_consultada";

// Una jornada excluida no existe para el encargado.
export async function jornadasPreparadas(negocioId: string, fecha: string) {
  const db = obtenerDb();
  return db
    .select({ id: jornadas.id, origen: jornadas.origen })
    .from(jornadas)
    .where(
      and(
        eq(jornadas.negocioId, negocioId),
        eq(jornadas.fecha, fecha),
        isNotNull(jornadas.preparadaEn),
        notExists(
          db
            .select({ uno: sql`1` })
            .from(exclusionesJornada)
            .where(eq(exclusionesJornada.jornadaId, jornadas.id)),
        ),
      ),
    );
}

// Solo las columnas que puede ver el encargado: la nota no se consulta.
export async function pedidosDeJornada(jornadaId: string) {
  return obtenerDb()
    .select({
      id: pedidos.id,
      folio: pedidos.folio,
      cantidad: pedidos.cantidad,
      estado: pedidos.estado,
      actualizadoEn: pedidos.actualizadoEn,
    })
    .from(pedidos)
    .where(eq(pedidos.jornadaId, jornadaId))
    .orderBy(asc(pedidos.folio));
}

const columnas = {
  id: seguimientos.id,
  pedidoId: seguimientos.pedidoId,
  accion: seguimientos.accion,
  responsable: seguimientos.responsable,
  estadoPedido: seguimientos.estadoPedido,
  creadoEn: seguimientos.creadoEn,
};

export async function seguimientosDeJornada(jornadaId: string) {
  return obtenerDb()
    .select(columnas)
    .from(seguimientos)
    .innerJoin(pedidos, eq(seguimientos.pedidoId, pedidos.id))
    .where(eq(pedidos.jornadaId, jornadaId))
    .orderBy(asc(seguimientos.creadoEn));
}

// Solo encuentra el envío si pertenece a esa jornada.
export async function buscarEnvio(jornadaId: string, id: string) {
  const [fila] = await obtenerDb()
    .select(columnas)
    .from(seguimientos)
    .innerJoin(pedidos, eq(seguimientos.pedidoId, pedidos.id))
    .where(and(eq(seguimientos.id, id), eq(pedidos.jornadaId, jornadaId)));
  return fila ?? null;
}

// Una sola instrucción comprueba negocio, día, preparación y estado, y guarda. Si el
// identificador ya existe no inserta nada. El estado lo escribe un disparador.
export async function insertar(datos: {
  id: string;
  pedidoId: string;
  jornadaId: string;
  negocioId: string;
  fecha: string;
  accion: string;
  responsable: Responsable;
}): Promise<boolean> {
  const resultado = await obtenerDb().execute(sql`
    INSERT INTO ${seguimientos} (id, pedido_id, accion, responsable, estado_pedido)
    SELECT ${datos.id}::uuid, p.id, ${datos.accion}, ${datos.responsable}::responsable, p.estado
    FROM ${pedidos} p
    JOIN ${jornadas} j ON j.id = p.jornada_id
    WHERE p.id = ${datos.pedidoId}::uuid
      AND j.id = ${datos.jornadaId}::uuid
      AND j.negocio_id = ${datos.negocioId}::uuid
      AND j.fecha = ${datos.fecha}::date
      AND j.preparada_en IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM ${exclusionesJornada} x WHERE x.jornada_id = j.id)
      AND p.estado IN ('pendiente', 'sin_confirmar')
    ON CONFLICT (id) DO NOTHING
    RETURNING id`);
  return resultado.rows.length > 0;
}

// Guarda la primera consulta; las siguientes no hacen nada.
export async function registrarConsulta(jornadaId: string, versionApp: string): Promise<void> {
  await obtenerDb()
    .insert(eventos)
    .values({ jornadaId, tipo: CONSULTA, versionApp })
    .onConflictDoNothing({ target: eventos.jornadaId, where: sql`tipo = 'vista_consultada'` });
}

export async function primeraConsulta(jornadaId: string): Promise<Date | null> {
  const [fila] = await obtenerDb()
    .select({ creadoEn: eventos.creadoEn })
    .from(eventos)
    .where(and(eq(eventos.jornadaId, jornadaId), eq(eventos.tipo, CONSULTA)));
  return fila?.creadoEn ?? null;
}

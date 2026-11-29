import "server-only";

import { asc, eq } from "drizzle-orm";

import { obtenerDb } from "@/core/db/client";
import {
  correccionesElegibilidad,
  correccionesObservacion,
  eventos,
  exclusionesJornada,
  jornadas,
  negocios,
  observaciones,
  pedidos,
  seguimientos,
} from "@/core/db/schema";

// Todas las consultas filtran por origen piloto: demo y ensayo no llegan al cálculo.
const soloPiloto = eq(jornadas.origen, "piloto");

export async function datosDelPiloto() {
  const db = obtenerDb();
  const [filas, exclusiones, correcciones, observadas, corregidas, consultas, seguidos] =
    await Promise.all([
      db
        .select({
          id: jornadas.id,
          negocio: negocios.codigo,
          fecha: jornadas.fecha,
          elegible: jornadas.elegible,
          motivo: jornadas.motivo,
          registradaEn: jornadas.elegibilidadRegistradaEn,
          versionApp: jornadas.versionApp,
          preparadaEn: jornadas.preparadaEn,
        })
        .from(jornadas)
        .innerJoin(negocios, eq(jornadas.negocioId, negocios.id))
        .where(soloPiloto)
        .orderBy(asc(jornadas.fecha), asc(negocios.codigo)),
      db
        .select({
          jornadaId: exclusionesJornada.jornadaId,
          motivo: exclusionesJornada.motivo,
          creadoEn: exclusionesJornada.creadoEn,
        })
        .from(exclusionesJornada)
        .innerJoin(jornadas, eq(exclusionesJornada.jornadaId, jornadas.id))
        .where(soloPiloto),
      db
        .select({
          jornadaId: correccionesElegibilidad.jornadaId,
          elegibleCorregido: correccionesElegibilidad.elegibleCorregido,
          motivo: correccionesElegibilidad.motivo,
          creadoEn: correccionesElegibilidad.creadoEn,
        })
        .from(correccionesElegibilidad)
        .innerJoin(jornadas, eq(correccionesElegibilidad.jornadaId, jornadas.id))
        .where(soloPiloto)
        .orderBy(asc(correccionesElegibilidad.creadoEn)),
      db
        .select({ observacion: observaciones })
        .from(observaciones)
        .innerJoin(jornadas, eq(observaciones.jornadaId, jornadas.id))
        .where(soloPiloto),
      db
        .select({ correccion: correccionesObservacion })
        .from(correccionesObservacion)
        .innerJoin(jornadas, eq(correccionesObservacion.jornadaId, jornadas.id))
        .where(soloPiloto)
        .orderBy(asc(correccionesObservacion.numero)),
      db
        .select({ jornadaId: eventos.jornadaId, tipo: eventos.tipo, creadoEn: eventos.creadoEn })
        .from(eventos)
        .innerJoin(jornadas, eq(eventos.jornadaId, jornadas.id))
        .where(soloPiloto),
      db
        .select({
          jornadaId: pedidos.jornadaId,
          accion: seguimientos.accion,
          responsable: seguimientos.responsable,
          estadoPedido: seguimientos.estadoPedido,
        })
        .from(seguimientos)
        .innerJoin(pedidos, eq(seguimientos.pedidoId, pedidos.id))
        .innerJoin(jornadas, eq(pedidos.jornadaId, jornadas.id))
        .where(soloPiloto)
        .orderBy(asc(seguimientos.creadoEn)),
    ]);

  return {
    jornadas: filas,
    exclusiones,
    correcciones,
    observaciones: observadas.map((f) => f.observacion),
    correccionesObservacion: corregidas.map((f) => f.correccion),
    consultas: consultas.filter((e) => e.tipo === "vista_consultada"),
    seguimientos: seguidos,
  };
}

import "server-only";

import { exigirEquipo } from "@/features/acceso/model/permisos";
import type { Sesion } from "@/features/acceso/model/sesion";
import { soloDatos } from "@/features/observaciones/model/reglas";
import { fechaEnMexico, formatearFecha, instanteALocal } from "@/shared/lib/fecha";

import { calcular, type JornadaPiloto } from "./calculo";
import { generarCsv } from "./csv";
import * as repositorio from "./indicadores.repository";
import type { ReporteIndicadores, ReporteJornada } from "./vista";

// Hora de Ciudad de México, en un formato que Excel entiende: AAAA-MM-DD HH:mm.
const momento = (instante: Date) => instanteALocal(instante).replace("T", " ");

export async function obtenerReporte(actor: Sesion): Promise<ReporteIndicadores> {
  exigirEquipo(actor);
  const datos = await repositorio.datosDelPiloto();
  const hoy = fechaEnMexico(new Date());

  const filas = datos.jornadas.map((j) => {
    const deEsta = <T extends { jornadaId: string }>(lista: T[]) =>
      lista.filter((x) => x.jornadaId === j.id);
    const exclusion = deEsta(datos.exclusiones)[0];
    const original = deEsta(datos.observaciones)[0];
    const corregidas = deEsta(datos.correccionesObservacion);
    const consulta = deEsta(datos.consultas)[0];
    const seguidos = deEsta(datos.seguimientos);
    // Un borrador cuenta como faltante; de lo revisado vale la última corrección.
    const vigente = original?.revisadaEn ? (corregidas.at(-1) ?? original) : null;

    const entrada: JornadaPiloto = {
      id: j.id,
      negocio: j.negocio,
      fecha: j.fecha,
      elegible: j.elegible,
      excluida: Boolean(exclusion),
      observacion: vigente && soloDatos(vigente),
      consultaRegistrada: Boolean(consulta),
      seguimientos: seguidos,
    };
    const reporte: Omit<ReporteJornada, "situacion" | "uso" | "carga" | "navegacion"> = {
      id: j.id,
      negocio: j.negocio,
      fecha: j.fecha,
      fechaTexto: formatearFecha(j.fecha),
      versionApp: j.versionApp,
      elegible: j.elegible,
      registradaEn: momento(j.registradaEn),
      motivoNoElegible: j.motivo,
      correcciones: deEsta(datos.correcciones).map((c) => ({
        elegibleCorregido: c.elegibleCorregido,
        motivo: c.motivo,
        creadaEn: momento(c.creadoEn),
      })),
      exclusion: exclusion
        ? { motivo: exclusion.motivo, creadaEn: momento(exclusion.creadoEn) }
        : null,
      preparadaEn: j.preparadaEn && momento(j.preparadaEn),
      primeraConsultaEn: consulta ? momento(consulta.creadoEn) : null,
      seguimientos: seguidos.map((s) => ({ accion: s.accion, responsable: s.responsable })),
      estadoObservacion: !original ? "sin_registro" : original.revisadaEn ? "revisada" : "borrador",
      revisadaEn: original?.revisadaEn ? momento(original.revisadaEn) : null,
      correccionesObservacion: corregidas.length,
      observacion: entrada.observacion,
    };
    return { entrada, reporte };
  });

  const calculo = calcular(
    filas.map((f) => f.entrada),
    hoy,
  );

  return {
    hoyTexto: formatearFecha(hoy),
    global: calculo.global,
    negocios: calculo.negocios.map((n) => ({
      ...n,
      ventanaTexto:
        n.ventana &&
        `Del ${formatearFecha(n.ventana.inicio)} al ${formatearFecha(n.ventana.fin)} (${
          n.ventana.abierta ? "abierta" : "cerrada"
        })`,
    })),
    jornadas: filas.map(({ reporte }) => ({ ...reporte, ...calculo.jornadas.get(reporte.id)! })),
  };
}

export async function generarArchivo(
  actor: Sesion,
): Promise<{ nombre: string; contenido: string }> {
  const { jornadas } = await obtenerReporte(actor);
  return {
    nombre: `indicadores-piloto-${fechaEnMexico(new Date())}.csv`,
    contenido: generarCsv(jornadas),
  };
}

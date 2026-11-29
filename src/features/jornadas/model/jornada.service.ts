import "server-only";

import { z } from "zod";

import { VERSION_APP } from "@/core/config/app";
import { ErrorDeUso } from "@/core/errors/errores";
import { exigirEquipo } from "@/features/acceso/model/permisos";
import type { Sesion } from "@/features/acceso/model/sesion";
import { fechaEnMexico, formatearFecha, formatearMomento } from "@/shared/lib/fecha";

import * as repositorio from "./jornada.repository";
import { esquemaCorreccion, esquemaExclusion, revisarJornada } from "./reglas";
import type { JornadaDetalle, JornadaResumen, NegocioOpcion } from "./vista";

type Fila = Awaited<ReturnType<typeof repositorio.listar>>[number];

const aResumen = (f: Fila): JornadaResumen => ({
  id: f.id,
  negocio: f.negocio,
  fecha: f.fecha,
  fechaTexto: formatearFecha(f.fecha),
  origen: f.origen,
  elegible: f.elegible,
  preparada: f.preparadaEn !== null,
});

export async function listarJornadas(actor: Sesion): Promise<JornadaResumen[]> {
  exigirEquipo(actor);
  return (await repositorio.listar()).map(aResumen);
}

export async function datosParaNuevaJornada(
  actor: Sesion,
): Promise<{ negocios: NegocioOpcion[]; hoy: string }> {
  exigirEquipo(actor);
  return { negocios: await repositorio.listarNegocios(), hoy: fechaEnMexico(new Date()) };
}

// Devuelve null si la jornada no existe.
export async function obtenerJornada(actor: Sesion, id: string): Promise<JornadaDetalle | null> {
  exigirEquipo(actor);
  // El identificador llega de la dirección: puede no ser válido.
  if (!z.uuid().safeParse(id).success) return null;
  const fila = await repositorio.buscar(id);
  if (!fila) return null;
  const correcciones = await repositorio.listarCorrecciones(id);
  const exclusion = fila.origen === "piloto" ? await repositorio.buscarExclusion(id) : null;

  return {
    ...aResumen(fila),
    exclusion: exclusion && {
      motivo: exclusion.motivo,
      registradaTexto: formatearMomento(exclusion.creadoEn),
    },
    motivo: fila.motivo,
    registradaTexto: formatearMomento(fila.registradaEn),
    versionApp: fila.versionApp,
    preparadaTexto: fila.preparadaEn && formatearMomento(fila.preparadaEn),
    actualizadaTexto: fila.actualizadaEn && formatearMomento(fila.actualizadaEn),
    correcciones: correcciones.map((c) => ({
      id: c.id,
      elegibleCorregido: c.elegibleCorregido,
      motivo: c.motivo,
      registradaTexto: formatearMomento(c.creadoEn),
    })),
  };
}

export type AltaDeJornada = { creada: true; id: string } | { creada: false; existenteId: string };

export async function crearJornada(actor: Sesion, entrada: unknown): Promise<AltaDeJornada> {
  exigirEquipo(actor);

  // Todo se revisa de nuevo en el servidor, con la fecha del servidor.
  const revision = revisarJornada(
    entrada,
    await repositorio.listarNegocios(),
    fechaEnMexico(new Date()),
  );
  if (!revision.ok) throw new ErrorDeUso(revision.error);

  const { confirmaPiloto, ...datos } = revision.datos;
  if (datos.origen === "piloto" && !confirmaPiloto) {
    throw new ErrorDeUso("Confirma que entiendes que una jornada piloto no se puede borrar.");
  }

  const id = await repositorio.insertar({ ...datos, versionApp: VERSION_APP });
  if (id) return { creada: true, id };

  const existenteId = await repositorio.buscarExistente(datos);
  if (!existenteId) throw new ErrorDeUso("No se pudo crear la jornada. Intenta de nuevo.");
  return { creada: false, existenteId };
}

async function exigirJornada(id: string) {
  const jornada = await repositorio.buscar(id);
  if (!jornada) throw new ErrorDeUso("Esa jornada no existe.");
  return jornada;
}

export async function corregirElegibilidad(
  actor: Sesion,
  jornadaId: string,
  entrada: unknown,
): Promise<void> {
  exigirEquipo(actor);
  const leida = esquemaCorreccion.safeParse(entrada);
  if (!leida.success) throw new ErrorDeUso(leida.error.issues[0].message);

  await exigirJornada(jornadaId);
  await repositorio.insertarCorreccion({ jornadaId, ...leida.data });
}

// Para una piloto registrada por error: sale del cálculo sin borrarse.
export async function excluirJornada(
  actor: Sesion,
  jornadaId: string,
  entrada: unknown,
): Promise<void> {
  exigirEquipo(actor);
  const leida = esquemaExclusion.safeParse(entrada);
  if (!leida.success) throw new ErrorDeUso(leida.error.issues[0].message);
  const { motivo } = leida.data;

  const jornada = await exigirJornada(jornadaId);
  if (jornada.origen !== "piloto") {
    throw new ErrorDeUso("Solo se excluye una jornada piloto.");
  }
  if (await repositorio.insertarExclusion(jornadaId, motivo)) return;

  // El reintento de un envío que sí llegó cuenta como guardado.
  const previa = await repositorio.buscarExclusion(jornadaId);
  if (previa?.motivo !== motivo) throw new ErrorDeUso("La jornada ya estaba excluida.");
}

export async function prepararJornada(actor: Sesion, jornadaId: string): Promise<void> {
  exigirEquipo(actor);
  await exigirJornada(jornadaId);
  if (!(await repositorio.marcarPreparada(jornadaId))) {
    throw new ErrorDeUso("La jornada ya estaba preparada.");
  }
}

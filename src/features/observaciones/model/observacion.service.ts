import "server-only";

import { z } from "zod";

import { ErrorDeUso } from "@/core/errors/errores";
import { exigirEquipo } from "@/features/acceso/model/permisos";
import type { Sesion } from "@/features/acceso/model/sesion";
import { formatearMomento } from "@/shared/lib/fecha";

import * as repositorio from "./observacion.repository";
import {
  errorSinExplicar,
  esquemaCorreccionObservacion,
  esquemaGuardado,
  mismosDatos,
  revisarObservacion,
  type DatosObservacion,
} from "./reglas";
import type { ObservacionVista } from "./vista";

const OTRA_VERSION = "Se guardó otra versión mientras editabas. No se guardaron estos cambios.";
const YA_REVISADA = "La observación ya está revisada: solo admite correcciones.";

// Toma solo los datos del formato: ni identificadores ni horas.
const soloDatos = (f: DatosObservacion): DatosObservacion => ({
  consulta: f.consulta,
  folio: f.folio,
  ayuda: f.ayuda,
  pasoAyuda: f.pasoAyuda,
  minutosPreparacion: f.minutosPreparacion,
  minutosCorreccion: f.minutosCorreccion,
  minutosPermisos: f.minutosPermisos,
  fallaAcceso: f.fallaAcceso,
  incidente: f.incidente,
  explicacion: f.explicacion,
});

function datosValidos(entrada: unknown): DatosObservacion {
  const revision = revisarObservacion(entrada);
  if (!revision.ok) throw new ErrorDeUso(revision.error);
  return revision.datos;
}

async function exigirJornadaPreparada(jornadaId: string) {
  const jornada = await repositorio.estadoDeJornada(jornadaId);
  if (!jornada) throw new ErrorDeUso("Esa jornada no existe.");
  if (!jornada.preparada) {
    throw new ErrorDeUso("Primero prepara la jornada: después se registra la observación.");
  }
}

// Devuelve null si la jornada todavía no tiene observación.
export async function obtenerObservacion(
  actor: Sesion,
  jornadaId: string,
): Promise<ObservacionVista | null> {
  exigirEquipo(actor);
  if (!z.uuid().safeParse(jornadaId).success) return null;
  const fila = await repositorio.buscar(jornadaId);
  if (!fila) return null;
  const correcciones = await repositorio.listarCorrecciones(jornadaId);

  return {
    datos: soloDatos(fila),
    version: fila.actualizadaEn.toISOString(),
    guardadaTexto: formatearMomento(fila.actualizadaEn),
    revisadaTexto: fila.revisadaEn && formatearMomento(fila.revisadaEn),
    correcciones: correcciones.map((c) => ({
      numero: c.numero,
      datos: soloDatos(c),
      motivo: c.motivo,
      registradaTexto: formatearMomento(c.creadoEn),
    })),
  };
}

// Guarda el borrador o lo marca como revisado.
export async function guardarObservacion(
  actor: Sesion,
  jornadaId: string,
  entrada: unknown,
): Promise<void> {
  exigirEquipo(actor);
  const leida = esquemaGuardado.safeParse(entrada);
  if (!leida.success) throw new ErrorDeUso("La solicitud no es válida.");
  const { version, revisar } = leida.data;
  const datos = datosValidos(leida.data.valores);
  const sinExplicar = revisar ? errorSinExplicar(datos, "marcarla como revisada") : null;
  if (sinExplicar) throw new ErrorDeUso(sinExplicar);

  await exigirJornadaPreparada(jornadaId);
  // Sobre una observación revisada, las dos escrituras no hacen nada.
  const guardado =
    version === null
      ? await repositorio.crear(jornadaId, datos, revisar)
      : await repositorio.actualizarBorrador(jornadaId, new Date(version), datos, revisar);
  if (guardado) return;

  // Si lo guardado es igual a lo enviado, es el reintento de un envío que sí llegó.
  const actual = await repositorio.buscar(jornadaId);
  const revisada = Boolean(actual?.revisadaEn);
  if (actual && revisada === revisar && mismosDatos(soloDatos(actual), datos)) return;
  throw new ErrorDeUso(revisada ? YA_REVISADA : OTRA_VERSION);
}

export async function corregirObservacion(
  actor: Sesion,
  jornadaId: string,
  entrada: unknown,
): Promise<void> {
  exigirEquipo(actor);
  const leida = esquemaCorreccionObservacion.safeParse(entrada);
  if (!leida.success) throw new ErrorDeUso(leida.error.issues[0].message);
  const { numero, motivo } = leida.data;
  const datos = datosValidos(leida.data.valores);
  const sinExplicar = errorSinExplicar(datos, "guardar la corrección");
  if (sinExplicar) throw new ErrorDeUso(sinExplicar);

  const actual = await repositorio.buscar(jornadaId);
  if (!actual?.revisadaEn) {
    throw new ErrorDeUso("Solo se corrige una observación revisada.");
  }
  const siguiente = (await repositorio.listarCorrecciones(jornadaId)).length + 1;
  const guardada =
    numero === siguiente &&
    (await repositorio.insertarCorreccion({ ...datos, jornadaId, numero, motivo }));
  if (guardada) return;

  // No insertó: si la corrección con ese número es igual a la enviada, es el
  // reintento de un envío que sí llegó. No se agrega otra.
  const previa = (await repositorio.listarCorrecciones(jornadaId)).find(
    (c) => c.numero === numero,
  );
  if (previa && previa.motivo === motivo && mismosDatos(soloDatos(previa), datos)) return;
  throw new ErrorDeUso(OTRA_VERSION);
}

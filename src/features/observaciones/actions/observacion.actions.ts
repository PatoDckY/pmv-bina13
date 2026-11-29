"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { aFallo, SOLICITUD_INVALIDA, type Resultado } from "@/core/errors/resultado";
import { exigirRol } from "@/features/acceso/model/sesion.service";

import { corregirObservacion, guardarObservacion } from "../model/observacion.service";

const esquemaId = z.uuid();

export async function guardarObservacionAccion(
  jornadaId: unknown,
  entrada: unknown,
): Promise<Resultado> {
  const actor = await exigirRol("equipo");
  const jornada = esquemaId.safeParse(jornadaId);
  if (!jornada.success) return SOLICITUD_INVALIDA;

  try {
    await guardarObservacion(actor, jornada.data, entrada);
    refresh();
    return { ok: true };
  } catch (error) {
    // También al fallar: así la pantalla muestra lo que otra persona haya guardado.
    refresh();
    return aFallo("Fallo al guardar una observación:", error);
  }
}

export async function corregirObservacionAccion(
  jornadaId: unknown,
  entrada: unknown,
): Promise<Resultado> {
  const actor = await exigirRol("equipo");
  const jornada = esquemaId.safeParse(jornadaId);
  if (!jornada.success) return SOLICITUD_INVALIDA;

  try {
    await corregirObservacion(actor, jornada.data, entrada);
    refresh();
    return { ok: true };
  } catch (error) {
    refresh();
    return aFallo("Fallo al corregir una observación:", error);
  }
}

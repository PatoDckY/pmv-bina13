"use server";

import { refresh } from "next/cache";

import { ErrorDeUso } from "@/core/errors/errores";
import { registrarError } from "@/core/errors/registro";

import { cambiarEstadoAcceso, crearAccesoEncargado, restablecerClave } from "../model/acceso.service";
import { esquemaActivo, esquemaId } from "../model/esquemas";
import type { ResultadoCredencial, ResultadoOperacion } from "../model/panel";
import { exigirRol } from "../model/sesion.service";

// Cada acción es una dirección pública: comprueba el rol y valida lo que recibe,
// aunque el botón solo aparezca en el panel del equipo.

const SOLICITUD_INVALIDA = { ok: false, error: "La solicitud no es válida." } as const;

function aError(error: unknown) {
  if (error instanceof ErrorDeUso) return { ok: false, error: error.message } as const;
  registrarError("Fallo en el panel:", error);
  return { ok: false, error: "No se pudo completar. Intenta de nuevo." } as const;
}

export async function crearAccesoAccion(negocioId: unknown): Promise<ResultadoCredencial> {
  const actor = await exigirRol("equipo");
  const id = esquemaId.safeParse(negocioId);
  if (!id.success) return SOLICITUD_INVALIDA;

  try {
    const credencial = await crearAccesoEncargado(actor, id.data);
    refresh();
    return { ok: true, credencial };
  } catch (error) {
    return aError(error);
  }
}

export async function restablecerClaveAccion(accesoId: unknown): Promise<ResultadoCredencial> {
  const actor = await exigirRol("equipo");
  const id = esquemaId.safeParse(accesoId);
  if (!id.success) return SOLICITUD_INVALIDA;

  try {
    const credencial = await restablecerClave(actor, id.data);
    refresh();
    return { ok: true, credencial };
  } catch (error) {
    return aError(error);
  }
}

export async function cambiarEstadoAccion(
  accesoId: unknown,
  activo: unknown,
): Promise<ResultadoOperacion> {
  const actor = await exigirRol("equipo");
  const id = esquemaId.safeParse(accesoId);
  const estado = esquemaActivo.safeParse(activo);
  if (!id.success || !estado.success) return SOLICITUD_INVALIDA;

  try {
    await cambiarEstadoAcceso(actor, id.data, estado.data);
    refresh();
    return { ok: true };
  } catch (error) {
    return aError(error);
  }
}

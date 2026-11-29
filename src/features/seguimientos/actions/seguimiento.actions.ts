"use server";

import { refresh } from "next/cache";

import { aFallo, type Resultado } from "@/core/errors/resultado";
import { exigirRol } from "@/features/acceso/model/sesion.service";

import { registrarConsulta, registrarSeguimiento } from "../model/seguimiento.service";

// Cada acción es una dirección pública: exige el rol encargado, y el servicio
// comprueba que lo recibido sea de la jornada de hoy de su negocio.

export async function registrarSeguimientoAccion(entrada: unknown): Promise<Resultado> {
  const actor = await exigirRol("encargado");
  try {
    await registrarSeguimiento(actor, entrada);
    refresh();
    return { ok: true };
  } catch (error) {
    return aFallo("Fallo al registrar un seguimiento:", error);
  }
}

// La llama el navegador cuando la vista ya está a la vista.
export async function registrarConsultaAccion(jornadaId: unknown): Promise<Resultado> {
  const actor = await exigirRol("encargado");
  try {
    await registrarConsulta(actor, jornadaId);
    return { ok: true };
  } catch (error) {
    return aFallo("Fallo al registrar la consulta:", error);
  }
}

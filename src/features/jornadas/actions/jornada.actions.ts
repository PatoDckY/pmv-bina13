"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { aFallo, SOLICITUD_INVALIDA, type Resultado } from "@/core/errors/resultado";
import { exigirRol } from "@/features/acceso/model/sesion.service";

import {
  corregirElegibilidad,
  crearJornada,
  excluirJornada,
  prepararJornada,
  type AltaDeJornada,
} from "../model/jornada.service";
import type { ResultadoNuevaJornada } from "../model/vista";

const esquemaId = z.uuid();

// Si se crea, lleva a la jornada; si no, devuelve el motivo.
export async function crearJornadaAccion(entrada: unknown): Promise<ResultadoNuevaJornada> {
  const actor = await exigirRol("equipo");

  let alta: AltaDeJornada;
  try {
    alta = await crearJornada(actor, entrada);
  } catch (error) {
    return aFallo("Fallo al crear la jornada:", error);
  }

  if (!alta.creada) {
    return {
      ok: false,
      error: "Ya existe una jornada de ese negocio, con esa fecha y ese origen.",
      existenteId: alta.existenteId,
    };
  }
  redirect(`/equipo/jornadas/${alta.id}`);
}

export async function corregirElegibilidadAccion(
  jornadaId: unknown,
  entrada: unknown,
): Promise<Resultado> {
  const actor = await exigirRol("equipo");
  const id = esquemaId.safeParse(jornadaId);
  if (!id.success) return SOLICITUD_INVALIDA;

  try {
    await corregirElegibilidad(actor, id.data, entrada);
    refresh();
    return { ok: true };
  } catch (error) {
    return aFallo("Fallo al corregir la elegibilidad:", error);
  }
}

export async function excluirJornadaAccion(
  jornadaId: unknown,
  entrada: unknown,
): Promise<Resultado> {
  const actor = await exigirRol("equipo");
  const id = esquemaId.safeParse(jornadaId);
  if (!id.success) return SOLICITUD_INVALIDA;

  try {
    await excluirJornada(actor, id.data, entrada);
    refresh();
    return { ok: true };
  } catch (error) {
    return aFallo("Fallo al excluir una jornada:", error);
  }
}

export async function prepararJornadaAccion(jornadaId: unknown): Promise<Resultado> {
  const actor = await exigirRol("equipo");
  const id = esquemaId.safeParse(jornadaId);
  if (!id.success) return SOLICITUD_INVALIDA;

  try {
    await prepararJornada(actor, id.data);
    refresh();
    return { ok: true };
  } catch (error) {
    return aFallo("Fallo al preparar la jornada:", error);
  }
}

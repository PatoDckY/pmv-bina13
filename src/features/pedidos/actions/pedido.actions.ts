"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { aFallo, SOLICITUD_INVALIDA, type Resultado } from "@/core/errors/resultado";
import { exigirRol } from "@/features/acceso/model/sesion.service";

import { agregarPedido, borrarPedido, editarPedido } from "../model/pedido.service";

const esquemaId = z.uuid();

export async function agregarPedidoAccion(
  jornadaId: unknown,
  entrada: unknown,
): Promise<Resultado> {
  const actor = await exigirRol("equipo");
  const jornada = esquemaId.safeParse(jornadaId);
  if (!jornada.success) return SOLICITUD_INVALIDA;

  try {
    await agregarPedido(actor, jornada.data, entrada);
    refresh();
    return { ok: true };
  } catch (error) {
    return aFallo("Fallo al agregar un pedido:", error);
  }
}

export async function editarPedidoAccion(
  jornadaId: unknown,
  pedidoId: unknown,
  entrada: unknown,
): Promise<Resultado> {
  const actor = await exigirRol("equipo");
  const jornada = esquemaId.safeParse(jornadaId);
  const pedido = esquemaId.safeParse(pedidoId);
  if (!jornada.success || !pedido.success) return SOLICITUD_INVALIDA;

  try {
    await editarPedido(actor, jornada.data, pedido.data, entrada);
    refresh();
    return { ok: true };
  } catch (error) {
    return aFallo("Fallo al editar un pedido:", error);
  }
}

export async function borrarPedidoAccion(
  jornadaId: unknown,
  pedidoId: unknown,
): Promise<Resultado> {
  const actor = await exigirRol("equipo");
  const jornada = esquemaId.safeParse(jornadaId);
  const pedido = esquemaId.safeParse(pedidoId);
  if (!jornada.success || !pedido.success) return SOLICITUD_INVALIDA;

  try {
    await borrarPedido(actor, jornada.data, pedido.data);
    refresh();
    return { ok: true };
  } catch (error) {
    return aFallo("Fallo al borrar un pedido:", error);
  }
}

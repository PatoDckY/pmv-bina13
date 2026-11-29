import "server-only";

import { ErrorDeUso } from "@/core/errors/errores";
import { exigirEquipo } from "@/features/acceso/model/permisos";
import type { Sesion } from "@/features/acceso/model/sesion";
import { formatearMomento, instanteALocal } from "@/shared/lib/fecha";

import * as repositorio from "./pedido.repository";
import { revisarPedido } from "./reglas";
import type { PedidoVista } from "./vista";

const FOLIO_REPETIDO = "Ese folio ya está en esta jornada.";
const NO_EXISTE = "Ese pedido no existe en esta jornada.";

async function exigirJornada(jornadaId: string) {
  const jornada = await repositorio.estadoDeJornada(jornadaId);
  if (!jornada) throw new ErrorDeUso("Esa jornada no existe.");
  return jornada;
}

function datosValidos(entrada: unknown) {
  const revision = revisarPedido(entrada, new Date());
  if (!revision.ok) throw new ErrorDeUso(revision.error);
  return revision.datos;
}

export async function listarPedidos(actor: Sesion, jornadaId: string): Promise<PedidoVista[]> {
  exigirEquipo(actor);
  return (await repositorio.listar(jornadaId)).map((p) => ({
    id: p.id,
    folio: p.folio,
    cantidad: p.cantidad,
    estado: p.estado,
    nota: p.notaFaltante,
    actualizadoLocal: p.actualizadoEn ? instanteALocal(p.actualizadoEn) : "",
    actualizadoTexto: p.actualizadoEn && formatearMomento(p.actualizadoEn),
  }));
}

export async function agregarPedido(
  actor: Sesion,
  jornadaId: string,
  entrada: unknown,
): Promise<void> {
  exigirEquipo(actor);
  await exigirJornada(jornadaId);
  if (!(await repositorio.insertar(jornadaId, datosValidos(entrada)))) {
    throw new ErrorDeUso(FOLIO_REPETIDO);
  }
}

export async function editarPedido(
  actor: Sesion,
  jornadaId: string,
  pedidoId: string,
  entrada: unknown,
): Promise<void> {
  exigirEquipo(actor);
  const jornada = await exigirJornada(jornadaId);
  const actual = await repositorio.buscar(jornadaId, pedidoId);
  if (!actual) throw new ErrorDeUso(NO_EXISTE);
  const datos = datosValidos(entrada);

  if (datos.folio !== actual.folio) {
    if (jornada.preparada) {
      throw new ErrorDeUso("La jornada ya está preparada: el folio no se puede cambiar.");
    }
    const otros = await repositorio.listar(jornadaId);
    if (otros.some((p) => p.folio === datos.folio)) throw new ErrorDeUso(FOLIO_REPETIDO);
  }

  if (!(await repositorio.actualizar(jornadaId, pedidoId, datos))) {
    throw new ErrorDeUso(NO_EXISTE);
  }
}

export async function borrarPedido(
  actor: Sesion,
  jornadaId: string,
  pedidoId: string,
): Promise<void> {
  exigirEquipo(actor);
  const jornada = await exigirJornada(jornadaId);
  if (jornada.preparada) {
    throw new ErrorDeUso("La jornada ya está preparada: sus pedidos no se pueden borrar.");
  }
  if (!(await repositorio.borrar(jornadaId, pedidoId))) throw new ErrorDeUso(NO_EXISTE);
}

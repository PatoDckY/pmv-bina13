import "server-only";

import { VERSION_APP } from "@/core/config/app";
import { ErrorDeUso } from "@/core/errors/errores";
import { exigirEncargado, exigirEquipo } from "@/features/acceso/model/permisos";
import type { Sesion, SesionEncargado } from "@/features/acceso/model/sesion";
import { fechaEnMexico, formatearFecha, formatearMomento } from "@/shared/lib/fecha";

import { elegirJornada, esquemaSeguimiento, separarPedidos } from "./reglas";
import * as repositorio from "./seguimiento.repository";
import type { RevisionEquipo, SeguimientoVista, VistaEncargado } from "./vista";

// El negocio sale de la sesión y "hoy" se calcula en cada petición.
async function jornadaDeHoy(actor: SesionEncargado) {
  const hoy = fechaEnMexico(new Date());
  const jornada = elegirJornada(await repositorio.jornadasPreparadas(actor.negocio.id, hoy));
  return { hoy, jornada };
}

// Pedidos de la jornada con sus seguimientos.
async function pedidosConSeguimientos(jornadaId: string) {
  const [pedidos, seguimientos] = await Promise.all([
    repositorio.pedidosDeJornada(jornadaId),
    repositorio.seguimientosDeJornada(jornadaId),
  ]);

  return pedidos.map((p) => ({
    id: p.id,
    folio: p.folio,
    cantidad: p.cantidad,
    estado: p.estado,
    actualizadoTexto: p.actualizadoEn && formatearMomento(p.actualizadoEn),
    seguimientos: seguimientos
      .filter((s) => s.pedidoId === p.id)
      .map(
        (s): SeguimientoVista => ({
          id: s.id,
          accion: s.accion,
          responsable: s.responsable,
          estadoPedido: s.estadoPedido,
          registradoTexto: formatearMomento(s.creadoEn),
        }),
      ),
  }));
}

export async function obtenerVista(actor: Sesion): Promise<VistaEncargado> {
  exigirEncargado(actor);
  const { hoy, jornada } = await jornadaDeHoy(actor);
  const base = { negocio: actor.negocio.codigo, hoyTexto: formatearFecha(hoy) };
  if (!jornada) return { ...base, jornada: null };

  return {
    ...base,
    jornada: { ...jornada, ...separarPedidos(await pedidosConSeguimientos(jornada.id)) },
  };
}

const CAMBIO_DE_JORNADA = "Esa jornada ya no es la de hoy. Actualiza la lista.";

export async function registrarSeguimiento(actor: Sesion, entrada: unknown): Promise<void> {
  exigirEncargado(actor);
  const leida = esquemaSeguimiento.safeParse(entrada);
  if (!leida.success) throw new ErrorDeUso(leida.error.issues[0].message);
  const datos = leida.data;

  const { hoy, jornada } = await jornadaDeHoy(actor);
  if (!jornada || jornada.id !== datos.jornadaId) throw new ErrorDeUso(CAMBIO_DE_JORNADA);

  const guardado = await repositorio.insertar({
    ...datos,
    negocioId: actor.negocio.id,
    fecha: hoy,
  });
  if (guardado) return;

  // No insertó: o es el mismo envío repetido, o el pedido ya no admite seguimiento.
  const previo = await repositorio.buscarEnvio(jornada.id, datos.id);
  const esElMismo =
    previo?.pedidoId === datos.pedidoId &&
    previo.accion === datos.accion &&
    previo.responsable === datos.responsable;
  if (!esElMismo) {
    throw new ErrorDeUso("Ese pedido ya no admite seguimiento. Actualiza la lista.");
  }
}

// Solo cuenta si la jornada mostrada sigue siendo la de hoy de su negocio.
export async function registrarConsulta(actor: Sesion, jornadaId: unknown): Promise<void> {
  exigirEncargado(actor);
  const { jornada } = await jornadaDeHoy(actor);
  if (!jornada || jornada.id !== jornadaId) throw new ErrorDeUso(CAMBIO_DE_JORNADA);
  await repositorio.registrarConsulta(jornada.id, VERSION_APP);
}

// Para el equipo, solo lectura. La jornada ya fue validada por su servicio.
export async function revisionDeJornada(actor: Sesion, jornadaId: string): Promise<RevisionEquipo> {
  exigirEquipo(actor);
  const [pedidos, consulta] = await Promise.all([
    pedidosConSeguimientos(jornadaId),
    repositorio.primeraConsulta(jornadaId),
  ]);

  return {
    primeraConsultaTexto: consulta && formatearMomento(consulta),
    pedidos: pedidos
      .filter((p) => p.seguimientos.length > 0)
      .map(({ id, folio, seguimientos }) => ({ id, folio, seguimientos })),
  };
}

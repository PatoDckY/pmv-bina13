// Reglas puras del seguimiento y de lo que ve el encargado.
import { z } from "zod";

import { tieneContenido } from "../../../shared/lib/texto";
import type { Origen } from "../../jornadas/model/origen";
import type { EstadoPedido } from "../../pedidos/model/estado-pedido";
import { RESPONSABLES } from "./responsable";

// La misma regla está en la base (seguimientos_accion_valida).
export const LARGO_MAXIMO_ACCION = 300;

// Solo se registra seguimiento de lo que sigue abierto.
export const admiteSeguimiento = (estado: EstadoPedido | null) =>
  estado === "pendiente" || estado === "sin_confirmar";

// Cuenta caracteres como la base: un emoji es uno, no dos.
const largo = (texto: string) => [...texto].length;

export const esquemaSeguimiento = z.object({
  // Identifica el envío: repetirlo no crea otro registro.
  id: z.uuid("La solicitud no es válida."),
  jornadaId: z.uuid("La solicitud no es válida."),
  pedidoId: z.uuid("Elige un pedido."),
  accion: z
    .string("Escribe la acción.")
    .trim()
    .refine(tieneContenido, "Escribe la acción: al menos una letra o un número.")
    .refine(
      (texto) => largo(texto) <= LARGO_MAXIMO_ACCION,
      `La acción admite hasta ${LARGO_MAXIMO_ACCION} caracteres.`,
    ),
  responsable: z.enum(RESPONSABLES, "Elige quién es responsable."),
});
export type Seguimiento = z.infer<typeof esquemaSeguimiento>;

const PRIORIDAD: Record<Origen, number> = { piloto: 0, ensayo: 1, demo: 2 };

// Entre las jornadas preparadas de hoy: piloto, luego ensayo, luego demo.
export function elegirJornada<T extends { origen: Origen }>(preparadas: readonly T[]): T | null {
  return [...preparadas].sort((a, b) => PRIORIDAD[a.origen] - PRIORIDAD[b.origen])[0] ?? null;
}

// Los cerrados no se muestran. Sin estado van aparte y sin seguimiento.
export function separarPedidos<T extends { estado: EstadoPedido | null }>(pedidos: readonly T[]) {
  return {
    porSeguir: pedidos.filter((p) => admiteSeguimiento(p.estado)),
    sinEstado: pedidos.filter((p) => p.estado === null),
  };
}

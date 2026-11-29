// Reglas puras del pedido capturado. Un dato que falta queda en null, nunca en cero.
import { z } from "zod";

import { localAInstante } from "../../../shared/lib/fecha";
import { LARGO_MAXIMO_TEXTO, tieneContenido } from "../../../shared/lib/texto";
import { ESTADOS_PEDIDO, type EstadoPedido } from "./estado-pedido";

// La misma regla está en la base (pedidos_folio_valido).
export const PATRON_FOLIO = /^[A-Z0-9-]{1,20}$/;
export const CANTIDAD_MAXIMA = 9999;

// Solo convierte letras sin acento: así "ñ" o "ß" no se transforman en algo válido.
export const aMayusculas = (folio: string) => folio.replace(/[a-z]/g, (l) => l.toUpperCase());

// Lo que se escribe en el formulario; vacío significa "sin dato". Los límites son
// amplios para que un valor largo reciba el mensaje de su campo, no uno genérico.
export const esquemaEntradaPedido = z.object({
  folio: z.string().max(1000),
  cantidad: z.string().max(1000),
  estado: z.union([z.literal(""), z.enum(ESTADOS_PEDIDO)]),
  actualizado: z.string().max(16), // AAAA-MM-DDTHH:mm en Ciudad de México
  nota: z.string().max(100_000),
});
export type EntradaPedido = z.infer<typeof esquemaEntradaPedido>;

export type DatosPedido = {
  folio: string;
  cantidad: number | null;
  estado: EstadoPedido | null;
  actualizadoEn: Date | null;
  notaFaltante: string | null;
};

export const faltaAlgunDato = (d: {
  cantidad: unknown;
  estado: unknown;
  actualizado: unknown;
}) => [d.cantidad, d.estado, d.actualizado].some((v) => v === "" || v === null);

export function revisarPedido(
  entrada: unknown,
  ahora: Date,
): { ok: true; datos: DatosPedido } | { ok: false; error: string } {
  const mal = (error: string) => ({ ok: false, error }) as const;
  const leida = esquemaEntradaPedido.safeParse(entrada);
  if (!leida.success) return mal("Revisa los datos del pedido.");
  const d = leida.data;

  const folio = aMayusculas(d.folio);
  if (!PATRON_FOLIO.test(folio)) {
    return mal("El folio lleva de 1 a 20 caracteres: letras A a Z, números y guion, sin espacios.");
  }

  let cantidad: number | null = null;
  if (d.cantidad !== "") {
    cantidad = /^\d+$/.test(d.cantidad) ? Number(d.cantidad) : NaN;
    if (!(cantidad >= 1 && cantidad <= CANTIDAD_MAXIMA)) {
      return mal(
        `La cantidad es un número entero de 1 a ${CANTIDAD_MAXIMA}. Si no la sabes, déjala vacía.`,
      );
    }
  }

  let actualizadoEn: Date | null = null;
  if (d.actualizado !== "") {
    actualizadoEn = localAInstante(d.actualizado);
    if (!actualizadoEn) return mal("Escribe una fecha y hora de actualización válidas.");
    if (actualizadoEn > ahora) return mal("La hora de actualización no puede ser futura.");
  }

  const estado = d.estado === "" ? null : d.estado;
  const nota = d.nota.trim();
  let notaFaltante: string | null = null;

  // La nota solo existe para explicar lo que falta.
  if (faltaAlgunDato({ cantidad, estado, actualizado: actualizadoEn })) {
    if (!tieneContenido(nota)) return mal("Falta un dato: explica en la nota por qué.");
    if (nota.length > LARGO_MAXIMO_TEXTO) return mal(`La nota admite hasta ${LARGO_MAXIMO_TEXTO} caracteres.`);
    notaFaltante = nota;
  }

  return { ok: true, datos: { folio, cantidad, estado, actualizadoEn, notaFaltante } };
}

// Aviso al preparar: la jornada se declaró elegible pero no hay nada por seguir.
// No cambia la elegibilidad registrada.
export function avisoSinPendientes(
  elegible: boolean,
  pedidos: readonly { estado: EstadoPedido | null }[],
): string | null {
  const hayAbiertos = pedidos.some(
    (p) => p.estado === "pendiente" || p.estado === "sin_confirmar",
  );
  if (!elegible || hayAbiertos) return null;

  const sinEstado = pedidos.filter((p) => p.estado === null).length;
  return (
    "La jornada es elegible, pero no hay pedidos pendientes ni sin confirmar." +
    (sinEstado > 0 ? ` Pedidos sin estado capturado: ${sinEstado}.` : "") +
    " La elegibilidad no cambia."
  );
}

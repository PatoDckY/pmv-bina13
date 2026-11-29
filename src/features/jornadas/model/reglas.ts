// Reglas puras de la jornada. Se usan en el formulario y otra vez en el servidor.
import { z } from "zod";

import { esFecha } from "../../../shared/lib/fecha";
import { LARGO_MAXIMO_TEXTO, tieneContenido } from "../../../shared/lib/texto";
import { ORIGENES } from "./origen";

export type Respuestas = {
  opera: boolean;
  hayPendientes: boolean;
  decisionPrevista: boolean;
};

// Elegible: el negocio opera, hay un pedido abierto o sin confirmar y está
// prevista una decisión de seguimiento.
export function esElegible({ opera, hayPendientes, decisionPrevista }: Respuestas): boolean {
  return opera && hayPendientes && decisionPrevista;
}

export const esquemaNuevaJornada = z.object({
  negocioId: z.uuid("Elige un negocio."),
  fecha: z.string().refine(esFecha, "Escribe una fecha válida."),
  origen: z.enum(ORIGENES, "Elige el origen."),
  opera: z.boolean("Responde si el negocio opera."),
  hayPendientes: z.boolean("Responde si hay pedidos abiertos o sin confirmar."),
  decisionPrevista: z.boolean("Responde si está prevista una decisión de seguimiento."),
  motivo: z.string().trim().max(LARGO_MAXIMO_TEXTO, `El motivo admite hasta ${LARGO_MAXIMO_TEXTO} caracteres.`),
  confirmaPiloto: z.boolean(),
});
export type NuevaJornada = z.infer<typeof esquemaNuevaJornada>;

export type JornadaRevisada = {
  negocioId: string;
  fecha: string;
  origen: NuevaJornada["origen"];
  elegible: boolean;
  motivo: string | null;
};

export type Revision<T> = { ok: true; datos: T } | { ok: false; error: string };

const mal = (error: string) => ({ ok: false, error }) as const;

// "hoy" es la fecha en Ciudad de México. confirmaPiloto se exige aparte porque la
// confirmación llega después del resumen.
export function revisarJornada(
  entrada: unknown,
  negocios: readonly { id: string; esDemo: boolean }[],
  hoy: string,
): Revision<JornadaRevisada & { confirmaPiloto: boolean }> {
  const leida = esquemaNuevaJornada.safeParse(entrada);
  if (!leida.success) return mal(leida.error.issues[0].message);
  const d = leida.data;

  const negocio = negocios.find((n) => n.id === d.negocioId);
  if (!negocio) return mal("Ese negocio no existe.");
  if (d.fecha > hoy) return mal("La fecha no puede ser futura.");

  if (d.origen === "piloto") {
    if (negocio.esDemo) return mal("El negocio DEMO no admite jornadas piloto.");
    if (d.fecha !== hoy) return mal("Una jornada piloto solo puede ser de hoy.");
  }

  const elegible = esElegible(d);
  if (!elegible && !tieneContenido(d.motivo)) {
    return mal("Escribe el motivo por el que no es elegible.");
  }

  return {
    ok: true,
    datos: {
      negocioId: d.negocioId,
      fecha: d.fecha,
      origen: d.origen,
      elegible,
      motivo: elegible ? null : d.motivo,
      confirmaPiloto: d.confirmaPiloto,
    },
  };
}

export const esquemaCorreccion = z.object({
  elegibleCorregido: z.boolean("Indica qué debió registrarse."),
  motivo: z
    .string()
    .trim()
    .max(LARGO_MAXIMO_TEXTO, `El motivo admite hasta ${LARGO_MAXIMO_TEXTO} caracteres.`)
    .refine(tieneContenido, "Escribe el motivo de la corrección."),
});
export type Correccion = z.infer<typeof esquemaCorreccion>;

export const esquemaExclusion = z.object({
  motivo: z
    .string("Escribe el motivo de la exclusión.")
    .trim()
    .max(LARGO_MAXIMO_TEXTO, `El motivo admite hasta ${LARGO_MAXIMO_TEXTO} caracteres.`)
    .refine(tieneContenido, "Escribe el motivo de la exclusión."),
});

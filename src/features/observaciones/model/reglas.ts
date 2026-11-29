// Reglas puras de la observación diaria (X01). Un dato vacío queda en null
// ("faltante"): nunca "no" ni cero. El cero escrito sí es un valor.
import { z } from "zod";

import { LARGO_MAXIMO_TEXTO, tieneContenido } from "../../../shared/lib/texto";
import { TIPOS_AYUDA, type TipoAyuda } from "./ayuda";

// La misma regla está en la base (observaciones_minutos_en_rango).
export const MINUTOS_MAXIMOS = 1440;

export const admitePaso = (ayuda: TipoAyuda | "" | null) =>
  ayuda === "navegacion" || ayuda === "decision_dictada";

// Lo que se escribe en el formulario; null o "" significa "sin dato". Los límites
// son amplios para que un valor largo reciba el mensaje de su campo.
const texto = z.string().max(100_000);
export const esquemaValores = z.object({
  consulta: z.boolean().nullable(),
  folio: z.boolean().nullable(),
  ayuda: z.union([z.literal(""), z.enum(TIPOS_AYUDA)]),
  pasoAyuda: texto,
  minutosPreparacion: texto,
  minutosCorreccion: texto,
  minutosPermisos: texto,
  fallaAcceso: z.boolean().nullable(),
  incidente: texto,
  explicacion: texto,
});
export type ValoresObservacion = z.infer<typeof esquemaValores>;

export const SIN_RESPUESTAS: ValoresObservacion = {
  consulta: null,
  folio: null,
  ayuda: "",
  pasoAyuda: "",
  minutosPreparacion: "",
  minutosCorreccion: "",
  minutosPermisos: "",
  fallaAcceso: null,
  incidente: "",
  explicacion: "",
};

export type DatosObservacion = {
  consulta: boolean | null;
  folio: boolean | null;
  ayuda: TipoAyuda | null;
  pasoAyuda: string | null;
  minutosPreparacion: number | null;
  minutosCorreccion: number | null;
  minutosPermisos: number | null;
  fallaAcceso: boolean | null;
  incidente: string | null;
  explicacion: string | null;
};

// Toma solo los datos del formato: ni identificadores ni horas.
export const soloDatos = (f: DatosObservacion): DatosObservacion => ({
  consulta: f.consulta,
  folio: f.folio,
  ayuda: f.ayuda,
  pasoAyuda: f.pasoAyuda,
  minutosPreparacion: f.minutosPreparacion,
  minutosCorreccion: f.minutosCorreccion,
  minutosPermisos: f.minutosPermisos,
  fallaAcceso: f.fallaAcceso,
  incidente: f.incidente,
  explicacion: f.explicacion,
});

export function aValores(d: DatosObservacion): ValoresObservacion {
  const numero = (n: number | null) => (n === null ? "" : String(n));
  return {
    consulta: d.consulta,
    folio: d.folio,
    ayuda: d.ayuda ?? "",
    pasoAyuda: d.pasoAyuda ?? "",
    minutosPreparacion: numero(d.minutosPreparacion),
    minutosCorreccion: numero(d.minutosCorreccion),
    minutosPermisos: numero(d.minutosPermisos),
    fallaAcceso: d.fallaAcceso,
    incidente: d.incidente ?? "",
    explicacion: d.explicacion ?? "",
  };
}

// Datos que, si faltan, hay que explicar al revisar. La base exige lo mismo
// (observaciones_revision_explicada). El paso, el incidente y la explicación no cuentan.
const OBLIGATORIOS = [
  ["consulta", "Consultó la vista"],
  ["folio", "Identificó un folio pendiente"],
  ["ayuda", "Tipo de ayuda"],
  ["minutosPreparacion", "Minutos de preparación"],
  ["minutosCorreccion", "Minutos de corrección"],
  ["minutosPermisos", "Minutos de permisos"],
  ["fallaAcceso", "Falla de acceso"],
] as const;

// Sirve para lo escrito (vacío = "") y para lo guardado (vacío = null).
export const faltantes = (
  d: Record<(typeof OBLIGATORIOS)[number][0], unknown>,
): string[] =>
  OBLIGATORIOS.filter(([campo]) => d[campo] === null || String(d[campo]).trim() === "").map(
    ([, nombre]) => nombre,
  );

type Revision<T> = { ok: true; datos: T } | { ok: false; error: string };
const mal = (error: string) => ({ ok: false, error }) as const;

// Cuenta caracteres como la base: un emoji es uno, no dos.
const largo = (t: string) => [...t].length;

const MINUTOS = [
  ["minutosPreparacion", "de preparación"],
  ["minutosCorreccion", "de corrección"],
  ["minutosPermisos", "de permisos"],
] as const;

const TEXTOS = [
  ["pasoAyuda", "El paso donde se ayudó"],
  ["incidente", "El incidente"],
  ["explicacion", "La explicación"],
] as const;

export function revisarObservacion(entrada: unknown): Revision<DatosObservacion> {
  const leida = esquemaValores.safeParse(entrada);
  if (!leida.success) return mal("Revisa los datos de la observación.");
  const v = leida.data;
  const ayuda = v.ayuda === "" ? null : v.ayuda;

  const minutos = { minutosPreparacion: null, minutosCorreccion: null, minutosPermisos: null } as {
    [K in (typeof MINUTOS)[number][0]]: number | null;
  };
  for (const [campo, nombre] of MINUTOS) {
    const escrito = v[campo].trim();
    if (escrito === "") continue;
    const n = /^\d+$/.test(escrito) ? Number(escrito) : NaN;
    if (!(n <= MINUTOS_MAXIMOS)) {
      return mal(
        `Los minutos ${nombre} son un número entero de 0 a ${MINUTOS_MAXIMOS}. Si no los sabes, déjalos vacíos.`,
      );
    }
    minutos[campo] = n;
  }

  const textos = { pasoAyuda: null, incidente: null, explicacion: null } as {
    [K in (typeof TEXTOS)[number][0]]: string | null;
  };
  for (const [campo, nombre] of TEXTOS) {
    // El paso solo existe si hubo ayuda: si no la hubo, su campo no se muestra.
    if (campo === "pasoAyuda" && !admitePaso(ayuda)) continue;
    const escrito = v[campo].trim();
    if (escrito === "") continue;
    if (!tieneContenido(escrito)) {
      return mal(`${nombre} necesita al menos una letra o un número, o déjalo vacío.`);
    }
    if (largo(escrito) > LARGO_MAXIMO_TEXTO) {
      return mal(`${nombre} admite hasta ${LARGO_MAXIMO_TEXTO} caracteres.`);
    }
    textos[campo] = escrito;
  }

  return {
    ok: true,
    datos: {
      consulta: v.consulta,
      folio: v.folio,
      ayuda,
      fallaAcceso: v.fallaAcceso,
      ...minutos,
      ...textos,
    },
  };
}

// "version" es la versión guardada que se estaba editando; null si no había ninguna.
export const esquemaGuardado = z.object({
  valores: z.unknown(),
  version: z.iso.datetime().nullable(),
  revisar: z.boolean(),
});

// Al revisar y al corregir: lo que falte debe quedar explicado. La base exige lo
// mismo (*_revision_explicada y correcciones_observacion_explicada).
export function errorSinExplicar(datos: DatosObservacion, antesDe: string): string | null {
  const sinDato = faltantes(datos);
  if (sinDato.length === 0 || datos.explicacion) return null;
  return `Faltan datos (${sinDato.join(", ")}): explica por qué antes de ${antesDe}.`;
}

// ¿Lo escrito, ya normalizado, es exactamente lo guardado?
export function mismosDatos(a: DatosObservacion, b: DatosObservacion): boolean {
  return (Object.keys(SIN_RESPUESTAS) as (keyof DatosObservacion)[]).every(
    (campo) => a[campo] === b[campo],
  );
}

export function coincide(valores: ValoresObservacion, guardados: DatosObservacion): boolean {
  const revision = revisarObservacion(valores);
  return revision.ok && mismosDatos(revision.datos, guardados);
}

export const esquemaCorreccionObservacion = z.object({
  valores: z.unknown(),
  // Número que tendrá la corrección: si otra persona guardó antes, ya está usado.
  numero: z.int().min(1),
  motivo: z
    .string("Escribe el motivo de la corrección.")
    .trim()
    .refine(tieneContenido, "Escribe el motivo de la corrección.")
    .refine(
      (t) => largo(t) <= LARGO_MAXIMO_TEXTO,
      `El motivo admite hasta ${LARGO_MAXIMO_TEXTO} caracteres.`,
    ),
});

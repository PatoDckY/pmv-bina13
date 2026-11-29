// CSV para Excel: UTF-8 con marca de orden de bytes, comas, líneas CRLF y todo entre
// comillas. Un dato que falta se escribe «faltante», nunca 0.
import { ETIQUETAS_RESPONSABLE } from "../../seguimientos/model/vista";
import type { ReporteJornada } from "./vista";

export const FALTANTE = "faltante";
const NO_APLICA = "no aplica";

// Excel ejecuta como fórmula lo que empieza así (también en ancho completo).
const PARECE_FORMULA = /^[\s]*[=+\-@＝＋－＠]|^[\t\r\n]/;

export function celda(valor: string | number): string {
  let texto = String(valor);
  // El apóstrofo obliga a leerlo como texto.
  if (typeof valor === "string" && PARECE_FORMULA.test(texto)) texto = `'${texto}`;
  return `"${texto.replaceAll('"', '""')}"`;
}

const siNo = (v: boolean | null) => (v === null ? FALTANTE : v ? "si" : "no");
const dato = (v: string | number | null) => v ?? FALTANTE;

type Columna = [string, (j: ReporteJornada) => string | number];

// Solo cuentan los resultados de las jornadas que entran al cálculo.
const resultado = (j: ReporteJornada, valor: () => string) =>
  j.situacion === "cuenta" ? valor() : NO_APLICA;

const COLUMNAS: Columna[] = [
  ["negocio", (j) => j.negocio],
  ["fecha", (j) => j.fecha],
  ["origen", () => "piloto"],
  ["version_app", (j) => j.versionApp],
  ["cuenta", (j) => siNo(j.situacion === "cuenta")],
  ["situacion", (j) => j.situacion],
  ["elegibilidad_registrada", (j) => siNo(j.elegible)],
  ["elegibilidad_registrada_en", (j) => j.registradaEn],
  ["motivo_no_elegible", (j) => j.motivoNoElegible ?? ""],
  ["correcciones_elegibilidad", (j) => j.correcciones.length],
  [
    "elegibilidad_corregida",
    (j) => {
      const ultima = j.correcciones.at(-1);
      return ultima ? siNo(ultima.elegibleCorregido) : "";
    },
  ],
  ["motivo_correccion_elegibilidad", (j) => j.correcciones.at(-1)?.motivo ?? ""],
  ["excluida", (j) => siNo(j.exclusion !== null)],
  ["motivo_exclusion", (j) => j.exclusion?.motivo ?? ""],
  ["excluida_en", (j) => j.exclusion?.creadaEn ?? ""],
  ["preparada_en", (j) => dato(j.preparadaEn)],
  ["primera_consulta_en", (j) => dato(j.primeraConsultaEn)],
  ["seguimientos", (j) => j.seguimientos.length],
  ["acciones", (j) => j.seguimientos.map((s) => s.accion).join(" | ")],
  [
    "responsables",
    (j) => j.seguimientos.map((s) => ETIQUETAS_RESPONSABLE[s.responsable]).join(" | "),
  ],
  ["observacion", (j) => j.estadoObservacion],
  ["observacion_revisada_en", (j) => dato(j.revisadaEn)],
  ["correcciones_observacion", (j) => j.correccionesObservacion],
  ["consulto", (j) => siNo(j.observacion?.consulta ?? null)],
  ["identifico_folio", (j) => siNo(j.observacion?.folio ?? null)],
  ["tipo_ayuda", (j) => dato(j.observacion?.ayuda ?? null)],
  [
    "paso_ayuda",
    (j) => {
      const ayuda = j.observacion?.ayuda;
      return ayuda === "ninguna" ? NO_APLICA : dato(j.observacion?.pasoAyuda ?? null);
    },
  ],
  ["minutos_preparacion", (j) => dato(j.observacion?.minutosPreparacion ?? null)],
  ["minutos_correccion", (j) => dato(j.observacion?.minutosCorreccion ?? null)],
  ["minutos_permisos", (j) => dato(j.observacion?.minutosPermisos ?? null)],
  ["minutos_total", (j) => dato(j.carga.total)],
  ["falla_acceso", (j) => siNo(j.observacion?.fallaAcceso ?? null)],
  ["incidente", (j) => dato(j.observacion?.incidente ?? null)],
  ["explicacion", (j) => j.observacion?.explicacion ?? ""],
  ["contradicciones", (j) => j.uso.contradicciones.join(" | ")],
  ["uso_completo", (j) => resultado(j, () => j.uso.resultado)],
  [
    "carga_hasta_20_minutos",
    (j) =>
      resultado(j, () =>
        j.carga.resultado === "falta" ? FALTANTE : siNo(j.carga.resultado === "cumple"),
      ),
  ],
  [
    "ayuda_de_navegacion",
    (j) => resultado(j, () => (j.navegacion === "falta" ? FALTANTE : j.navegacion)),
  ],
];

export const ENCABEZADOS = COLUMNAS.map(([nombre]) => nombre);

export function generarCsv(jornadas: readonly ReporteJornada[]): string {
  const filas = [
    ENCABEZADOS.map(celda),
    ...jornadas.map((j) => COLUMNAS.map(([, valor]) => celda(valor(j)))),
  ];
  return `﻿${filas.map((f) => f.join(",")).join("\r\n")}\r\n`;
}

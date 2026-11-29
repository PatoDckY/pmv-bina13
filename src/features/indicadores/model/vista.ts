// Datos para la pantalla y el CSV del equipo. El encargado nunca los recibe.
import type { DatosObservacion } from "../../observaciones/model/reglas";
import type { Responsable } from "../../seguimientos/model/responsable";
import type {
  Condicion,
  EstadoIndicador,
  EvaluacionJornada,
  Indicadores,
  ResultadoNegocio,
  Situacion,
  Uso,
} from "./calculo";

export const ETIQUETAS_ESTADO_INDICADOR: Record<EstadoIndicador, string> = {
  no_calculable: "No calculable",
  no_concluyente: "No concluyente",
  provisional: "Provisional",
  cumple: "Cumple la meta",
  no_cumple: "No cumple la meta",
  sin_meta: "Sin veredicto",
};

export const ETIQUETAS_SITUACION: Record<Situacion, string> = {
  cuenta: "Cuenta",
  excluida: "No cuenta: excluida",
  no_elegible: "No cuenta: no elegible",
  fuera_de_ventana: "No cuenta: fuera de la ventana",
  despues_de_la_quinta: "No cuenta: ya hay 5 anteriores",
};

export const ETIQUETAS_USO: Record<Uso["resultado"], string> = {
  completo: "Completo",
  incompleto: "Incompleto",
  faltante: "Faltante",
};

export const ETIQUETAS_CARGA: Record<EvaluacionJornada["carga"]["resultado"], string> = {
  cumple: "Cumple",
  no_cumple: "No cumple",
  falta: "Faltante",
};

export const ETIQUETAS_CONDICION: Record<Condicion, string> = {
  si: "Sí",
  no: "No",
  falta: "Faltante",
};

// Fechas ya escritas en hora de Ciudad de México (AAAA-MM-DD HH:mm).
export type ReporteJornada = EvaluacionJornada & {
  id: string;
  negocio: string;
  fecha: string;
  fechaTexto: string;
  versionApp: string;
  elegible: boolean;
  registradaEn: string;
  motivoNoElegible: string | null;
  correcciones: { elegibleCorregido: boolean; motivo: string; creadaEn: string }[];
  exclusion: { motivo: string; creadaEn: string } | null;
  preparadaEn: string | null;
  primeraConsultaEn: string | null;
  seguimientos: { accion: string; responsable: Responsable }[];
  estadoObservacion: "sin_registro" | "borrador" | "revisada";
  revisadaEn: string | null;
  correccionesObservacion: number;
  // Última versión revisada; null si no hay o sigue en borrador.
  observacion: DatosObservacion | null;
};

export type ReporteIndicadores = {
  hoyTexto: string;
  global: Indicadores;
  negocios: (ResultadoNegocio & { ventanaTexto: string | null })[];
  jornadas: ReporteJornada[];
};

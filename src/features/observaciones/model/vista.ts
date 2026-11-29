// Datos que llegan a la pantalla del equipo. El encargado nunca los recibe.
import type { TipoAyuda } from "./ayuda";
import type { DatosObservacion } from "./reglas";

export const ETIQUETAS_AYUDA: Record<TipoAyuda, string> = {
  ninguna: "Ninguna",
  navegacion: "De navegación",
  decision_dictada: "Decisión dictada",
};

export type CorreccionObservacionVista = {
  numero: number;
  datos: DatosObservacion;
  motivo: string;
  registradaTexto: string;
};

export type ObservacionVista = {
  datos: DatosObservacion;
  // Versión guardada; cambia con cada guardado del borrador.
  version: string;
  guardadaTexto: string;
  revisadaTexto: string | null; // null mientras es borrador
  correcciones: CorreccionObservacionVista[];
};

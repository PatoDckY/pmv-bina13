// Datos que reciben las pantallas de jornadas. Las fechas ya vienen como texto.
import type { Origen } from "./origen";

export type NegocioOpcion = { id: string; codigo: string; esDemo: boolean };

export type JornadaResumen = {
  id: string;
  negocio: string;
  fecha: string; // AAAA-MM-DD
  fechaTexto: string;
  origen: Origen;
  elegible: boolean;
  preparada: boolean;
};

export type CorreccionVista = {
  id: string;
  elegibleCorregido: boolean;
  motivo: string;
  registradaTexto: string;
};

export type ExclusionVista = { motivo: string; registradaTexto: string };

export type JornadaDetalle = JornadaResumen & {
  exclusion: ExclusionVista | null;
  motivo: string | null;
  registradaTexto: string;
  versionApp: string;
  preparadaTexto: string | null;
  actualizadaTexto: string | null;
  correcciones: CorreccionVista[];
};

export type ResultadoNuevaJornada = { ok: false; error: string; existenteId?: string };

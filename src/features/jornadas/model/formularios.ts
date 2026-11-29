// Estado de los formularios de jornadas. null o "" significa "sin responder":
// nada viene marcado de antemano.
import type { Origen } from "./origen";

export type ValoresJornada = {
  negocioId: string;
  fecha: string;
  origen: Origen | "";
  opera: boolean | null;
  hayPendientes: boolean | null;
  decisionPrevista: boolean | null;
  motivo: string;
};

export type ControlesNuevaJornada = {
  valores: ValoresJornada;
  elegible: boolean | null; // null mientras falte una respuesta
  error: string | null;
  existenteId: string | null;
  guardando: boolean;
  confirmaPiloto: boolean;
  cambiar: (cambios: Partial<ValoresJornada>) => void;
  confirmarPiloto: (valor: boolean) => void;
  revisar: () => void;
  volver: () => void;
  guardar: () => void;
};

export type ControlesCorreccion = {
  abierta: boolean;
  elegibleCorregido: boolean | null;
  motivo: string;
  error: string | null;
  guardando: boolean;
  abrir: () => void;
  cancelar: () => void;
  elegir: (valor: boolean) => void;
  escribirMotivo: (motivo: string) => void;
  guardar: () => void;
};

export type ControlesExclusion = {
  abierta: boolean;
  motivo: string;
  error: string | null;
  guardando: boolean;
  abrir: () => void;
  cancelar: () => void;
  escribirMotivo: (motivo: string) => void;
  guardar: () => void;
};

export type ControlesPreparar = {
  confirmando: boolean;
  error: string | null;
  guardando: boolean;
  pedir: () => void;
  cancelar: () => void;
  confirmar: () => void;
};

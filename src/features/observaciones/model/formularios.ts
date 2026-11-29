import type { ValoresObservacion } from "./reglas";

type ControlesCampos = {
  valores: ValoresObservacion;
  error: string | null;
  guardando: boolean;
  cambiar: (cambios: Partial<ValoresObservacion>) => void;
};

export type ControlesBorrador = ControlesCampos & {
  sinGuardar: boolean;
  // Otra persona guardó después de empezar a editar.
  desactualizado: boolean;
  confirmando: boolean;
  guardar: () => void;
  pedirRevision: () => void;
  cancelarRevision: () => void;
  confirmarRevision: () => void;
  cargarGuardado: () => void;
};

export type ControlesCorreccionObservacion = ControlesCampos & {
  abierta: boolean;
  desactualizado: boolean;
  motivo: string;
  abrir: () => void;
  cancelar: () => void;
  escribirMotivo: (motivo: string) => void;
  guardar: () => void;
};

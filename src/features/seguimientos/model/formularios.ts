import type { Responsable } from "./responsable";

export type ControlesSeguimiento = {
  seleccionado: string | null; // id del pedido elegido; nada al empezar
  accion: string;
  responsable: Responsable | "";
  error: string | null;
  registrado: boolean;
  guardando: boolean;
  elegir: (pedidoId: string) => void;
  escribirAccion: (accion: string) => void;
  elegirResponsable: (responsable: Responsable) => void;
  registrar: () => void;
};

export type ControlesLista = { actualizando: boolean; actualizar: () => void };

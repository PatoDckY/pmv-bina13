// Datos que llegan a las pantallas. Lo del encargado nunca incluye notas, motivos,
// correcciones ni observaciones.
import type { Origen } from "../../jornadas/model/origen";
import type { EstadoPedido } from "../../pedidos/model/estado-pedido";
import type { Responsable } from "./responsable";

export const ETIQUETAS_RESPONSABLE: Record<Responsable, string> = {
  encargado: "Encargado",
  mostrador: "Mostrador",
  repartidor: "Repartidor",
};

export type SeguimientoVista = {
  id: string;
  accion: string;
  responsable: Responsable;
  estadoPedido: EstadoPedido; // el que tenía el pedido al registrar
  registradoTexto: string;
};

export type PedidoEncargado = {
  id: string;
  folio: string;
  cantidad: number | null;
  estado: EstadoPedido | null;
  actualizadoTexto: string | null;
  seguimientos: SeguimientoVista[];
};

export type VistaEncargado = {
  negocio: string;
  hoyTexto: string;
  jornada: {
    id: string;
    origen: Origen;
    porSeguir: PedidoEncargado[];
    sinEstado: PedidoEncargado[];
  } | null;
};

export type RevisionEquipo = {
  primeraConsultaTexto: string | null;
  pedidos: { id: string; folio: string; seguimientos: SeguimientoVista[] }[];
};

import type { EstadoPedido } from "./estado-pedido";

export const ETIQUETAS_ESTADO: Record<EstadoPedido, string> = {
  pendiente: "Pendiente",
  sin_confirmar: "Sin confirmar",
  cerrado: "Cerrado",
};

export type PedidoVista = {
  id: string;
  folio: string;
  cantidad: number | null;
  estado: EstadoPedido | null;
  nota: string | null;
  actualizadoLocal: string; // para el formulario; "" si falta
  actualizadoTexto: string | null;
};

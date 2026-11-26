// "cerrado" significa que el negocio ya verificó el pedido.
export const ESTADOS_PEDIDO = ["pendiente", "sin_confirmar", "cerrado"] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

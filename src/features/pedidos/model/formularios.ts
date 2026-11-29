import type { EntradaPedido } from "./reglas";
import type { PedidoVista } from "./vista";

export type ControlesPedidos = {
  // "nuevo", el id del pedido en edición, o null si no hay formulario abierto.
  editando: string | null;
  valores: EntradaPedido;
  pideNota: boolean;
  porBorrar: string | null;
  error: string | null;
  guardando: boolean;
  nuevo: () => void;
  editar: (pedido: PedidoVista) => void;
  cambiar: (cambios: Partial<EntradaPedido>) => void;
  guardar: () => void;
  cancelar: () => void;
  pedirBorrado: (pedidoId: string) => void;
  borrar: (pedidoId: string) => void;
};

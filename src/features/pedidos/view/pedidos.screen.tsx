"use client";

import type { PedidoVista } from "../model/vista";
import { usePedidos } from "../viewmodel/use-pedidos";
import { FormularioPedido } from "./components/formulario-pedido";
import { ListaPedidos } from "./components/lista-pedidos";

type Props = { jornadaId: string; preparada: boolean; pedidos: PedidoVista[] };

export function PedidosScreen({ jornadaId, preparada, pedidos }: Props) {
  const controles = usePedidos(jornadaId);

  return (
    <section aria-labelledby="pedidos-titulo" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="pedidos-titulo" className="text-xl font-bold">
          Pedidos
        </h2>
        {controles.editando !== "nuevo" && (
          <button type="button" onClick={controles.nuevo} className="boton boton-primario">
            Agregar pedido
          </button>
        )}
      </div>

      {controles.editando && (
        <FormularioPedido
          key={controles.editando}
          preparada={preparada}
          controles={controles}
        />
      )}
      {/* Errores de borrado: con el formulario abierto se muestran dentro de él. */}
      {!controles.editando && controles.error && (
        <p role="alert" className="aviso-error">
          {controles.error}
        </p>
      )}
      <ListaPedidos pedidos={pedidos} preparada={preparada} controles={controles} />
    </section>
  );
}

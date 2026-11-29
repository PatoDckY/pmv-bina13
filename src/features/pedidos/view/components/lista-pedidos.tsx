import type { ControlesPedidos } from "../../model/formularios";
import { ETIQUETAS_ESTADO, type PedidoVista } from "../../model/vista";

const COLUMNAS = "sm:grid-cols-[minmax(0,1fr)_6rem_8rem_11rem]";

const Falta = () => <span className="text-peligro font-semibold">Falta</span>;

// En celular cada dato lleva su nombre; en escritorio lo dice el encabezado.
function Celda({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <span>
      <span className="mr-2 text-sm sm:sr-only">{nombre}:</span>
      {children}
    </span>
  );
}

type Props = { pedidos: PedidoVista[]; preparada: boolean; controles: ControlesPedidos };

export function ListaPedidos({ pedidos, preparada, controles }: Props) {
  if (pedidos.length === 0) {
    return <p className="superficie px-4 py-4">Todavía no hay pedidos capturados.</p>;
  }

  return (
    <div className="superficie">
      <div
        aria-hidden="true"
        className={`border-linea hidden gap-x-3 border-b px-4 py-2 text-sm font-semibold sm:grid ${COLUMNAS}`}
      >
        <span>Folio</span>
        <span>Cantidad</span>
        <span>Estado</span>
        <span>Actualizado</span>
      </div>
      <ul className="divide-linea divide-y">
        {pedidos.map((p) => (
          <li key={p.id} className={`grid items-center gap-x-3 gap-y-2 px-4 py-3 ${COLUMNAS}`}>
            <span className="font-mono text-lg font-semibold break-all">{p.folio}</span>
            <Celda nombre="Cantidad">{p.cantidad ?? <Falta />}</Celda>
            <Celda nombre="Estado">{p.estado ? ETIQUETAS_ESTADO[p.estado] : <Falta />}</Celda>
            <Celda nombre="Actualizado">{p.actualizadoTexto ?? <Falta />}</Celda>
            {p.nota && <p className="col-span-full text-sm wrap-anywhere">Nota: {p.nota}</p>}
            <div className="col-span-full flex flex-wrap items-center gap-2 sm:justify-end">
              {controles.porBorrar === p.id ? (
                <>
                  <span className="text-sm font-semibold">¿Borrar el pedido {p.folio}?</span>
                  <button
                    type="button"
                    disabled={controles.guardando}
                    onClick={() => controles.borrar(p.id)}
                    className="boton boton-peligro"
                  >
                    Sí, borrar
                  </button>
                  <button
                    type="button"
                    onClick={controles.cancelar}
                    className="boton boton-secundario"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={controles.guardando}
                    onClick={() => controles.editar(p)}
                    aria-label={`Editar pedido ${p.folio}`}
                    className="boton boton-secundario"
                  >
                    Editar
                  </button>
                  {!preparada && (
                    <button
                      type="button"
                      disabled={controles.guardando}
                      onClick={() => controles.pedirBorrado(p.id)}
                      aria-label={`Borrar pedido ${p.folio}`}
                      className="boton boton-secundario"
                    >
                      Borrar
                    </button>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

import type { ControlesPedidos } from "../../model/formularios";
import { ETIQUETAS_ESTADO, type PedidoVista } from "../../model/vista";

// La última columna es para los botones: dos mientras se puede borrar, uno después.
// Se decide según el ancho de la lista, no el de la ventana.
const DISPOSICION = {
  sinPreparar: {
    encabezado: "@3xl:grid",
    fila: "@3xl:grid-cols-[minmax(0,1fr)_5rem_7.5rem_9.5rem_11.5rem]",
    oculta: "@3xl:sr-only",
    acciones: "@3xl:col-span-1 @3xl:justify-end",
    nota: "@3xl:order-last",
  },
  preparada: {
    encabezado: "@2xl:grid",
    fila: "@2xl:grid-cols-[minmax(0,1fr)_5rem_7.5rem_9.5rem_5.5rem]",
    oculta: "@2xl:sr-only",
    acciones: "@2xl:col-span-1 @2xl:justify-end",
    nota: "@2xl:order-last",
  },
};

const Falta = () => <span className="text-peligro font-extrabold">Falta</span>;

type PropsCelda = { nombre: string; oculta: string; children: React.ReactNode };

// En celular cada dato lleva su nombre; en escritorio lo dice el encabezado.
function Celda({ nombre, oculta, children }: PropsCelda) {
  return (
    <span className="min-w-0">
      <span className={`text-suave mr-2 text-sm font-normal ${oculta}`}>{nombre}:</span>
      {children}
    </span>
  );
}

type Props = { pedidos: PedidoVista[]; preparada: boolean; controles: ControlesPedidos };

export function ListaPedidos({ pedidos, preparada, controles }: Props) {
  if (pedidos.length === 0) {
    return <p className="superficie px-5 py-4">Todavía no hay pedidos capturados.</p>;
  }
  const d = preparada ? DISPOSICION.preparada : DISPOSICION.sinPreparar;

  return (
    <div className="@container">
      <div className="superficie">
        <div
          aria-hidden="true"
          className={`border-linea text-suave hidden gap-x-3 border-b px-5 py-2.5 text-sm font-semibold ${d.encabezado} ${d.fila}`}
        >
          <span>Folio</span>
          <span>Cantidad</span>
          <span>Estado</span>
          <span>Actualizado</span>
        </div>
        <ul className="divide-linea divide-y">
          {pedidos.map((p) => {
            const borrando = controles.porBorrar === p.id;
            return (
              <li
                key={p.id}
                className={`grid items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5 ${d.fila}`}
              >
                <span className="font-mono text-xl font-bold break-all">{p.folio}</span>
                <Celda nombre="Cantidad" oculta={d.oculta}>
                  {p.cantidad === null ? (
                    <Falta />
                  ) : (
                    <span className="text-xl font-extrabold">{p.cantidad}</span>
                  )}
                </Celda>
                <Celda nombre="Estado" oculta={d.oculta}>
                  {p.estado ? ETIQUETAS_ESTADO[p.estado] : <Falta />}
                </Celda>
                <Celda nombre="Actualizado" oculta={d.oculta}>
                  {p.actualizadoTexto ?? <Falta />}
                </Celda>
                {p.nota && (
                  <p className={`apoyo col-span-full wrap-anywhere ${d.nota}`}>Nota: {p.nota}</p>
                )}
                {/* La confirmación de borrado ocupa un renglón completo. */}
                <div
                  className={`col-span-full flex flex-wrap items-center gap-2 ${borrando ? "order-last justify-end" : d.acciones}`}
                >
                  {borrando ? (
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
                        className="boton boton-neutro"
                      >
                        Editar
                      </button>
                      {!preparada && (
                        <button
                          type="button"
                          disabled={controles.guardando}
                          onClick={() => controles.pedirBorrado(p.id)}
                          aria-label={`Borrar pedido ${p.folio}`}
                          className="boton boton-peligro-borde border"
                        >
                          Borrar
                        </button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

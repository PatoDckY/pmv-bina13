import { ETIQUETAS_ESTADO } from "../../../pedidos/model/vista";
import type { ControlesSeguimiento } from "../../model/formularios";
import type { PedidoEncargado } from "../../model/vista";

const COLUMNAS = "sm:grid-cols-[minmax(0,1fr)_5.5rem_8rem_10.5rem_8.5rem]";

const SinDato = () => <span className="italic">Sin dato</span>;

// En celular cada dato lleva su nombre; en escritorio lo dice el encabezado.
function Celda({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <span>
      <span className="mr-2 text-sm sm:sr-only">{nombre}:</span>
      {children}
    </span>
  );
}

function Encabezados({ ultima }: { ultima: string }) {
  return (
    <div
      aria-hidden="true"
      className={`border-linea hidden gap-x-3 border-b px-4 py-2 text-sm font-semibold sm:grid ${COLUMNAS}`}
    >
      <span>Folio</span>
      <span>Cantidad</span>
      <span>Estado</span>
      <span>Actualizado</span>
      <span>{ultima}</span>
    </div>
  );
}

function Datos({ pedido }: { pedido: PedidoEncargado }) {
  return (
    <>
      <span className="font-mono text-lg font-semibold break-all">{pedido.folio}</span>
      <Celda nombre="Cantidad">{pedido.cantidad ?? <SinDato />}</Celda>
      <Celda nombre="Estado">
        {pedido.estado ? ETIQUETAS_ESTADO[pedido.estado] : <SinDato />}
      </Celda>
      <Celda nombre="Actualizado">{pedido.actualizadoTexto ?? <SinDato />}</Celda>
    </>
  );
}

type Props = { pedidos: PedidoEncargado[]; controles: ControlesSeguimiento };

export function PorSeguir({ pedidos, controles }: Props) {
  return (
    <section aria-labelledby="por-seguir">
      <h2 id="por-seguir" className="text-xl font-bold">
        Pendientes y sin confirmar
      </h2>
      {pedidos.length === 0 ? (
        <p className="superficie mt-3 px-4 py-4">No hay pedidos pendientes ni sin confirmar.</p>
      ) : (
        <div className="superficie mt-3">
          <Encabezados ultima="Seguimiento" />
          <ul className="divide-linea divide-y">
            {pedidos.map((p) => {
              const elegido = controles.seleccionado === p.id;
              return (
                <li
                  key={p.id}
                  className={`grid items-center gap-x-3 gap-y-1 px-4 py-3 ${COLUMNAS} ${elegido ? "bg-hielo" : ""}`}
                >
                  <Datos pedido={p} />
                  <span className="flex flex-col items-start gap-1">
                    <button
                      type="button"
                      aria-pressed={elegido}
                      aria-label={`Elegir el pedido ${p.folio}`}
                      onClick={() => controles.elegir(p.id)}
                      className={`boton ${elegido ? "boton-primario" : "boton-secundario"}`}
                    >
                      {elegido ? "Elegido" : "Elegir"}
                    </button>
                    <span className="text-sm">
                      {p.seguimientos.length === 0
                        ? "Sin registrar"
                        : `Registrados: ${p.seguimientos.length}`}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

export function SinEstado({ pedidos }: { pedidos: PedidoEncargado[] }) {
  if (pedidos.length === 0) return null;

  return (
    <section aria-labelledby="sin-estado">
      <h2 id="sin-estado" className="text-xl font-bold">
        Sin estado
      </h2>
      <p className="mt-1">Falta saber cómo van. No admiten seguimiento.</p>
      <div className="superficie mt-3">
        <Encabezados ultima="" />
        <ul className="divide-linea divide-y">
          {pedidos.map((p) => (
            <li key={p.id} className={`grid items-center gap-x-3 gap-y-1 px-4 py-3 ${COLUMNAS}`}>
              <Datos pedido={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import { Garrafon } from "../../../../shared/ui/garrafon";
import { ETIQUETAS_ESTADO } from "../../../pedidos/model/vista";
import type { ControlesSeguimiento } from "../../model/formularios";
import type { PedidoEncargado } from "../../model/vista";

// Según el ancho de la lista, no el de la ventana: junto al panel queda menos espacio.
const COLUMNAS = "@2xl:grid-cols-[6.5rem_11rem_minmax(0,1fr)_minmax(0,1fr)_7rem]";
const FILA = `grid items-center gap-x-3 gap-y-2 px-4 py-4 sm:px-5 ${COLUMNAS}`;
const MAXIMO_DIBUJOS = 6;

const SinDato = () => <span className="italic">Sin dato</span>;

// En celular cada dato lleva su nombre; en escritorio lo dice el encabezado.
function Celda({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <span className="min-w-0">
      <span className="text-suave mr-2 text-sm @2xl:sr-only">{nombre}:</span>
      {children}
    </span>
  );
}

function Encabezados({ ultima }: { ultima: string }) {
  return (
    <div
      aria-hidden="true"
      className={`border-linea text-suave hidden gap-x-3 border-b px-5 py-2.5 text-sm font-semibold @2xl:grid ${COLUMNAS}`}
    >
      <span>Folio</span>
      <span>Cantidad</span>
      <span>Estado</span>
      <span>Actualizado</span>
      <span>{ultima}</span>
    </div>
  );
}

// El número es el dato; los dibujos (hasta 6) solo lo acompañan.
function Cantidad({ valor }: { valor: number }) {
  return (
    <span className="inline-flex items-center gap-3 align-middle">
      <span className="min-w-7 text-[1.75rem] leading-none font-extrabold">{valor}</span>
      <span aria-hidden="true" className="flex gap-[3px]">
        {Array.from({ length: Math.min(valor, MAXIMO_DIBUJOS) }, (_, i) => (
          <Garrafon key={i} className="h-[1.625rem] w-[1.125rem]" />
        ))}
      </span>
    </span>
  );
}

// El estado se lee en el texto. El punto relleno o hueco usa siempre el mismo
// color, para no señalar ningún pedido como urgente.
function Estado({ estado }: { estado: NonNullable<PedidoEncargado["estado"]> }) {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-semibold">
      <span
        aria-hidden="true"
        className={`border-tinta size-2.5 shrink-0 rounded-full border-2 ${estado === "pendiente" ? "bg-tinta" : ""}`}
      />
      {ETIQUETAS_ESTADO[estado]}
    </span>
  );
}

function Datos({ pedido }: { pedido: PedidoEncargado }) {
  return (
    <>
      <span className="font-mono text-[1.75rem] leading-tight font-bold break-all">
        {pedido.folio}
      </span>
      <Celda nombre="Cantidad">
        {pedido.cantidad === null ? <SinDato /> : <Cantidad valor={pedido.cantidad} />}
      </Celda>
      <Celda nombre="Estado">
        {pedido.estado ? <Estado estado={pedido.estado} /> : <SinDato />}
      </Celda>
      <Celda nombre="Actualizado">{pedido.actualizadoTexto ?? <SinDato />}</Celda>
    </>
  );
}

type Props = { pedidos: PedidoEncargado[]; controles: ControlesSeguimiento };

export function PorSeguir({ pedidos, controles }: Props) {
  return (
    <section aria-labelledby="por-seguir" className="@container">
      <h2 id="por-seguir" className="titulo-seccion">
        Pendientes y sin confirmar
      </h2>
      {pedidos.length === 0 ? (
        <p className="superficie mt-3 px-5 py-4">No hay pedidos pendientes ni sin confirmar.</p>
      ) : (
        <div className="superficie mt-3 overflow-hidden">
          <Encabezados ultima="Seguimiento" />
          <ul className="divide-linea divide-y">
            {pedidos.map((p) => {
              const elegido = controles.seleccionado === p.id;
              return (
                <li key={p.id} className={`${FILA} ${elegido ? "bg-seleccion" : ""}`}>
                  <Datos pedido={p} />
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 @2xl:flex-col @2xl:items-end">
                    <button
                      type="button"
                      aria-pressed={elegido}
                      aria-label={`Elegir el pedido ${p.folio}`}
                      onClick={() => controles.elegir(p.id)}
                      className={`boton min-w-28 ${elegido ? "boton-primario" : "boton-secundario"}`}
                    >
                      {elegido ? "Elegido" : "Elegir"}
                    </button>
                    <span className="text-suave text-sm">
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
    <section aria-labelledby="sin-estado" className="@container">
      <h2 id="sin-estado" className="titulo-seccion">
        Sin estado
      </h2>
      <p className="text-suave mt-1">Falta saber cómo van. No admiten seguimiento.</p>
      <div className="border-borde mt-3 rounded-lg border-2 border-dashed">
        <Encabezados ultima="" />
        <ul className="divide-linea divide-y">
          {pedidos.map((p) => (
            <li key={p.id} className={FILA}>
              <Datos pedido={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

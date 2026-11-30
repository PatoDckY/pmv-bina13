import type { ControlesLista, ControlesSeguimiento } from "../../model/formularios";
import type { VistaEncargado } from "../../model/vista";
import { PanelSeguimiento } from "./panel-seguimiento";
import { PorSeguir, SinEstado } from "./pedidos-encargado";

type Props = {
  vista: VistaEncargado;
  lista: ControlesLista;
  seguimiento: ControlesSeguimiento;
};

export function VistaDelEncargado({ vista, lista, seguimiento }: Props) {
  const { jornada } = vista;
  const elegido = jornada?.porSeguir.find((p) => p.id === seguimiento.seleccionado) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="titulo">
          <span className="font-mono">{vista.negocio}</span>, {vista.hoyTexto}
        </h1>
        <button
          type="button"
          disabled={lista.actualizando}
          onClick={lista.actualizar}
          className="boton boton-secundario"
        >
          {lista.actualizando ? "Actualizando…" : "Actualizar"}
        </button>
      </div>

      {!jornada ? (
        <p className="superficie px-5 py-6">
          Todavía no hay una jornada preparada para hoy. Cuando el equipo la prepare, pulsa
          Actualizar.
        </p>
      ) : (
        <>
          {jornada.origen !== "piloto" && (
            <p className="aviso-atencion">
              Datos de {jornada.origen}: esta jornada no es piloto.
            </p>
          )}
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_23.75rem]">
            <div className="flex flex-col gap-8">
              <PorSeguir pedidos={jornada.porSeguir} controles={seguimiento} />
              <SinEstado pedidos={jornada.sinEstado} />
            </div>
            {/* En escritorio acompaña al desplazar la lista. */}
            <div className="lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
              <PanelSeguimiento key={elegido?.id ?? "ninguno"} pedido={elegido} controles={seguimiento} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

import { AVISO_DATOS_PERSONALES } from "../../../../shared/lib/texto";
import type { ControlesSeguimiento } from "../../model/formularios";
import { LARGO_MAXIMO_ACCION } from "../../model/reglas";
import { RESPONSABLES } from "../../model/responsable";
import { ETIQUETAS_RESPONSABLE, type PedidoEncargado } from "../../model/vista";
import { Historial } from "./historial";

type Props = { pedido: PedidoEncargado | null; controles: ControlesSeguimiento };

// En pantallas angostas el panel queda debajo de la lista: al elegir un pedido se
// lleva a la vista. Fuera del componente para que no se repita en cada dibujo.
function mostrarEnPantallaAngosta(panel: HTMLElement | null) {
  if (panel && window.matchMedia("(max-width: 63.99rem)").matches) {
    panel.scrollIntoView({ block: "start" });
  }
}

export function PanelSeguimiento({ pedido, controles }: Props) {
  if (!pedido) {
    return (
      <section aria-label="Seguimiento" className="superficie border-t-garrafon border-t-6 p-4 sm:p-6">
        <h2 className="titulo-seccion">Seguimiento</h2>
        <p className="mt-2">Elige un pedido de la lista para registrar su seguimiento.</p>
      </section>
    );
  }

  return (
    <section
      ref={mostrarEnPantallaAngosta}
      aria-label="Seguimiento"
      className="superficie border-t-garrafon flex scroll-mt-4 flex-col gap-5 border-t-6 p-4 sm:p-6"
    >
      <div>
        <h2 className="text-[1.625rem] leading-snug font-extrabold break-all">
          Pedido <span className="font-mono">{pedido.folio}</span>
        </h2>
        <p className="text-suave mt-1.5">
          Registrar un seguimiento no cambia el pedido: sigue pendiente hasta que el negocio
          verifique.
        </p>
      </div>

      <form
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault();
          controles.registrar();
        }}
        className="flex flex-col gap-5"
      >
        <label className="flex flex-col gap-1.5 font-semibold">
          Acción
          {/* Sin maxLength: recortaría lo pegado sin avisar. */}
          <textarea
            value={controles.accion}
            rows={4}
            onChange={(e) => controles.escribirAccion(e.target.value)}
            className="campo font-normal"
          />
          <span className="text-suave text-sm font-normal">
            Hasta {LARGO_MAXIMO_ACCION} caracteres. {AVISO_DATOS_PERSONALES}
          </span>
        </label>

        <fieldset>
          <legend className="font-semibold">Responsable</legend>
          <div className="segmentos mt-1.5">
            {RESPONSABLES.map((valor) => (
              <label key={valor} className="segmento">
                <input
                  type="radio"
                  name="responsable"
                  checked={controles.responsable === valor}
                  onChange={() => controles.elegirResponsable(valor)}
                />
                {ETIQUETAS_RESPONSABLE[valor]}
              </label>
            ))}
          </div>
        </fieldset>

        {controles.error && (
          <p role="alert" className="aviso-error">
            {controles.error}
          </p>
        )}
        <button
          type="submit"
          disabled={controles.guardando}
          className="boton boton-primario boton-grande"
        >
          {controles.guardando ? "Registrando…" : "Registrar seguimiento"}
        </button>
        <p role="status" className="text-activo font-semibold">
          {controles.registrado && "Seguimiento registrado. El pedido sigue pendiente."}
        </p>
      </form>

      {pedido.seguimientos.length > 0 && (
        <div className="border-linea border-t pt-4">
          <h3 className="text-lg font-extrabold">Registrados</h3>
          <Historial seguimientos={pedido.seguimientos} />
        </div>
      )}
    </section>
  );
}

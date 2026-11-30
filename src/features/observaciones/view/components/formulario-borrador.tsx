import type { ControlesBorrador } from "../../model/formularios";
import { faltantes } from "../../model/reglas";
import { CamposObservacion } from "./campos-observacion";

const enfocarAlAparecer = (nodo: HTMLElement | null) => nodo?.focus();

type Props = { guardadaTexto: string | null; controles: ControlesBorrador };

export function FormularioBorrador({ guardadaTexto, controles }: Props) {
  const sinDato = faltantes(controles.valores);
  const estado = controles.sinGuardar
    ? "Hay cambios sin guardar."
    : guardadaTexto
      ? `Borrador guardado: ${guardadaTexto}.`
      : "Todavía no hay observación guardada.";

  return (
    <form
      noValidate
      aria-label="Observación diaria"
      onSubmit={(evento) => {
        evento.preventDefault();
        controles.guardar();
      }}
      className="superficie @container flex flex-col"
    >
      <p role="status" className="border-linea border-b px-4 py-4 font-extrabold sm:px-6">
        {estado}
      </p>
      {/* Mientras se guarda no se cambia lo enviado. */}
      <fieldset disabled={controles.guardando} className="flex min-w-0 flex-col">
        <CamposObservacion valores={controles.valores} cambiar={controles.cambiar} />
      </fieldset>

      <div className="franja-acciones">
      <p className="text-sm">
        {sinDato.length === 0
          ? "No falta ningún dato."
          : `Quedan como faltante: ${sinDato.join(", ")}.`}
      </p>
      {controles.error && (
        <p role="alert" className="aviso-error">
          {controles.error}
        </p>
      )}
      {controles.desactualizado && (
        <div className="aviso-atencion flex flex-col items-start gap-3">
          <p>
            Hay una versión guardada más reciente. Copia lo que quieras conservar y carga lo
            guardado.
          </p>
          <button
            type="button"
            onClick={controles.cargarGuardado}
            className="boton boton-secundario"
          >
            Cargar lo guardado
          </button>
        </div>
      )}

      {controles.confirmando ? (
        <div className="aviso-atencion flex flex-col gap-3">
          <p>
            Una observación revisada no se puede editar; solo se le agregan correcciones.
            {sinDato.length > 0 && " Como faltan datos, la explicación es obligatoria."}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              ref={enfocarAlAparecer}
              type="button"
              disabled={controles.guardando || controles.desactualizado}
              onClick={controles.confirmarRevision}
              className="boton boton-primario"
            >
              {controles.guardando ? "Guardando…" : "Sí, marcar como revisada"}
            </button>
            <button
              type="button"
              onClick={controles.cancelarRevision}
              className="boton boton-secundario"
            >
              Seguir editando
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={controles.guardando || controles.desactualizado}
            className="boton boton-primario min-h-12 px-6 font-extrabold"
          >
            {controles.guardando ? "Guardando…" : "Guardar borrador"}
          </button>
          <button
            type="button"
            disabled={controles.guardando || controles.desactualizado}
            onClick={controles.pedirRevision}
            className="boton boton-secundario min-h-12 px-6"
          >
            Marcar como revisada
          </button>
        </div>
      )}
      </div>
    </form>
  );
}

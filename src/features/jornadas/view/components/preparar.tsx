import type { ControlesPreparar } from "../../model/formularios";

type Props = { aviso: string | null; controles: ControlesPreparar };

export function Preparar({ aviso, controles }: Props) {
  return (
    <section aria-labelledby="preparar-titulo" className="superficie border-t-garrafon flex flex-col gap-4 border-t-6 p-5 sm:p-6">
      <div>
        <h2 id="preparar-titulo" className="titulo-seccion">
          Preparar la jornada
        </h2>
        <p className="text-suave mt-1">
          Al prepararla ya no se podrán borrar pedidos ni cambiar folios. Sí podrás agregar
          pedidos y cambiar cantidad, estado, hora y nota. No se puede deshacer.
        </p>
      </div>
      {controles.error && (
        <p role="alert" className="aviso-error">
          {controles.error}
        </p>
      )}
      {controles.confirmando ? (
        <>
          {aviso && (
            <p role="alert" className="aviso-atencion">
              {aviso}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={controles.guardando}
              onClick={controles.confirmar}
              className="boton boton-primario"
            >
              {controles.guardando ? "Preparando…" : "Sí, marcar como preparada"}
            </button>
            <button type="button" onClick={controles.cancelar} className="boton boton-secundario">
              Cancelar
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={controles.pedir} className="boton boton-primario self-start">
          Marcar como preparada
        </button>
      )}
    </section>
  );
}

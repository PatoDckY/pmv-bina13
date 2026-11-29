import { AVISO_DATOS_PERSONALES } from "../../../../shared/lib/texto";
import type { ControlesExclusion } from "../../model/formularios";
import type { ExclusionVista } from "../../model/vista";

type Props = { exclusion: ExclusionVista | null; controles: ControlesExclusion };

export function Exclusion({ exclusion, controles }: Props) {
  return (
    <section aria-labelledby="exclusion-titulo" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="exclusion-titulo" className="text-xl font-bold">
          Exclusión del cálculo
        </h2>
        {!exclusion && !controles.abierta && (
          <button type="button" onClick={controles.abrir} className="boton boton-secundario">
            Excluir del cálculo
          </button>
        )}
      </div>

      {exclusion ? (
        <div className="aviso-atencion">
          <p>
            Excluida el {exclusion.registradaTexto}. No cuenta en los indicadores y el encargado
            no la ve. No se puede deshacer.
          </p>
          <p className="wrap-anywhere">Motivo: {exclusion.motivo}</p>
        </div>
      ) : controles.abierta ? (
        <form
          noValidate
          aria-label="Excluir del cálculo"
          onSubmit={(evento) => {
            evento.preventDefault();
            controles.guardar();
          }}
          className="superficie flex flex-col gap-4 p-5"
        >
          <p>
            Úsalo solo si la jornada se registró como piloto por error. <strong>No se puede
            deshacer</strong>: deja de contar, el encargado ya no la verá y no podrás crear otra
            piloto de este negocio en esta fecha.
          </p>
          <label className="flex flex-col gap-1.5 font-semibold">
            Motivo de la exclusión
            <textarea
              value={controles.motivo}
              // Sin maxLength: recortaría lo pegado sin avisar.
              rows={3}
              onChange={(e) => controles.escribirMotivo(e.target.value)}
              className="campo font-normal"
            />
            <span className="text-sm font-normal">{AVISO_DATOS_PERSONALES}</span>
          </label>
          {controles.error && (
            <p role="alert" className="aviso-error">
              {controles.error}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={controles.guardando} className="boton boton-peligro">
              {controles.guardando ? "Guardando…" : "Sí, excluir esta jornada"}
            </button>
            <button type="button" onClick={controles.cancelar} className="boton boton-secundario">
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <p className="superficie px-4 py-4">Cuenta según las reglas de los indicadores.</p>
      )}
    </section>
  );
}

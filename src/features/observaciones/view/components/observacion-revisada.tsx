import { AVISO_DATOS_PERSONALES } from "../../../../shared/lib/texto";
import type { ControlesCorreccionObservacion } from "../../model/formularios";
import { faltantes } from "../../model/reglas";
import type { ObservacionVista } from "../../model/vista";
import { CamposObservacion } from "./campos-observacion";
import { DatosObservacion } from "./datos-observacion";

type Props = { observacion: ObservacionVista; controles: ControlesCorreccionObservacion };

export function ObservacionRevisada({ observacion, controles }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="original-titulo" className="superficie flex flex-col gap-5 p-4 sm:p-6">
        <div>
          <h2 id="original-titulo" className="titulo-seccion">
            Registro revisado
          </h2>
          <p className="text-suave mt-1">Revisada: {observacion.revisadaTexto}. Ya no se puede editar.</p>
        </div>
        <DatosObservacion datos={observacion.datos} />
      </section>

      <section aria-labelledby="correcciones-obs-titulo" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="correcciones-obs-titulo" className="titulo-seccion">
            Correcciones
          </h2>
          {!controles.abierta && (
            <button type="button" onClick={controles.abrir} className="boton boton-secundario">
              Agregar corrección
            </button>
          )}
        </div>

        {controles.abierta && (
          <form
            noValidate
            aria-label="Nueva corrección"
            onSubmit={(evento) => {
              evento.preventDefault();
              controles.guardar();
            }}
            className="superficie border-t-garrafon @container flex flex-col border-t-6"
          >
            <p className="border-linea border-b px-4 py-5 font-semibold sm:px-6">
              Parte de los últimos datos: cambia solo lo equivocado. El registro revisado no cambia
              y la corrección no se puede editar ni borrar.
            </p>
            {/* Mientras se guarda no se cambia lo enviado. */}
            <fieldset disabled={controles.guardando} className="flex min-w-0 flex-col">
              <CamposObservacion
                valores={controles.valores}
                cambiar={controles.cambiar}
                Titulo="h3"
              />
              <label className="flex flex-col gap-1.5 px-4 py-6 font-semibold sm:px-6">
                Motivo de la corrección
                <textarea
                  value={controles.motivo}
                  // Sin maxLength: recortaría lo pegado sin avisar.
                  rows={3}
                  onChange={(e) => controles.escribirMotivo(e.target.value)}
                  className="campo font-normal"
                />
                <span className="apoyo">{AVISO_DATOS_PERSONALES}</span>
              </label>
            </fieldset>
            <div className="franja-acciones">
            {faltantes(controles.valores).length > 0 && (
              <p className="text-sm">
                Quedan como faltante: {faltantes(controles.valores).join(", ")}.
              </p>
            )}
            {controles.error && (
              <p role="alert" className="aviso-error">
                {controles.error}
              </p>
            )}
            {controles.desactualizado && (
              <p className="aviso-atencion">
                Se agregó otra corrección. Copia tu motivo, cancela y vuelve a empezar.
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={controles.guardando || controles.desactualizado}
                className="boton boton-primario"
              >
                {controles.guardando ? "Guardando…" : "Guardar corrección"}
              </button>
              <button type="button" onClick={controles.cancelar} className="boton boton-secundario">
                Cancelar
              </button>
            </div>
            </div>
          </form>
        )}

        {observacion.correcciones.length === 0 ? (
          <p className="superficie px-5 py-4">Sin correcciones.</p>
        ) : (
          <ol className="superficie divide-linea divide-y">
            {observacion.correcciones.map((c) => (
              <li key={c.numero} className="flex flex-col gap-3 p-5">
                <div>
                  <h3 className="text-lg font-extrabold">
                    Corrección {c.numero}, {c.registradaTexto}
                  </h3>
                  <p className="wrap-anywhere whitespace-pre-line">Motivo: {c.motivo}</p>
                </div>
                <DatosObservacion datos={c.datos} />
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

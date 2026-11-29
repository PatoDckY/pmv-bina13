import { AVISO_DATOS_PERSONALES } from "../../../../shared/lib/texto";
import { OpcionesSiNo } from "../../../../shared/ui/opciones-si-no";
import type { ControlesCorreccion } from "../../model/formularios";
import type { CorreccionVista } from "../../model/vista";
import { Elegibilidad } from "./estados";

type Props = { historial: CorreccionVista[]; controles: ControlesCorreccion };

export function Correcciones({ historial, controles }: Props) {
  return (
    <section aria-labelledby="correcciones-titulo">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="correcciones-titulo" className="text-xl font-bold">
          Correcciones de elegibilidad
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
          onSubmit={(evento) => {
            evento.preventDefault();
            controles.guardar();
          }}
          className="superficie mt-3 flex flex-col gap-4 p-5"
        >
          <p>El registro original no cambia. Una corrección no se puede editar ni borrar.</p>
          <OpcionesSiNo
            pregunta="¿Debió registrarse como elegible?"
            nombre="elegibleCorregido"
            valor={controles.elegibleCorregido}
            elegir={controles.elegir}
          />
          <label className="flex flex-col gap-1.5 font-semibold">
            Motivo de la corrección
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
            <button type="submit" disabled={controles.guardando} className="boton boton-primario">
              {controles.guardando ? "Guardando…" : "Guardar corrección"}
            </button>
            <button type="button" onClick={controles.cancelar} className="boton boton-secundario">
              Cancelar
            </button>
          </div>
        </form>
      )}

      {historial.length === 0 ? (
        <p className="superficie mt-3 px-4 py-4">Sin correcciones.</p>
      ) : (
        <ol className="superficie divide-linea mt-3 divide-y">
          {historial.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 px-4 py-3">
              <p className="flex flex-wrap items-center gap-3">
                <span>{c.registradaTexto}</span>
                <span>Debió ser:</span>
                <Elegibilidad elegible={c.elegibleCorregido} />
              </p>
              <p className="wrap-anywhere">{c.motivo}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

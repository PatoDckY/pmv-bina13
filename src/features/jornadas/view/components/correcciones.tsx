import { AVISO_DATOS_PERSONALES } from "../../../../shared/lib/texto";
import { OpcionesSiNo } from "../../../../shared/ui/opciones-si-no";
import type { ControlesCorreccion } from "../../model/formularios";
import type { CorreccionVista } from "../../model/vista";
import { Elegibilidad } from "./estados";

type Props = { historial: CorreccionVista[]; controles: ControlesCorreccion };

export function Correcciones({ historial, controles }: Props) {
  return (
    <section aria-labelledby="correcciones-titulo" className="superficie flex flex-col gap-3 p-5">
      <div className="flex flex-col gap-3">
        <h2 id="correcciones-titulo" className="titulo-bloque">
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
          className="border-linea flex flex-col gap-4 border-t pt-4"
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
            <span className="apoyo">{AVISO_DATOS_PERSONALES}</span>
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
        <p className="text-suave">Sin correcciones.</p>
      ) : (
        <ol className="divide-linea border-linea divide-y border-t">
          {historial.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 py-3">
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

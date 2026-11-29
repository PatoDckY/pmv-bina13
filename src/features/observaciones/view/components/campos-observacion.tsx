import { AVISO_DATOS_PERSONALES } from "../../../../shared/lib/texto";
import { OpcionesSiNo } from "../../../../shared/ui/opciones-si-no";
import { TIPOS_AYUDA } from "../../model/ayuda";
import { admitePaso, type ValoresObservacion } from "../../model/reglas";
import { ETIQUETAS_AYUDA } from "../../model/vista";

type Props = {
  valores: ValoresObservacion;
  cambiar: (cambios: Partial<ValoresObservacion>) => void;
};

const MINUTOS = [
  ["minutosPreparacion", "Preparación"],
  ["minutosCorreccion", "Corrección"],
  ["minutosPermisos", "Permisos"],
] as const;

type PropsTexto = {
  nombre: string;
  ayuda?: string;
  valor: string;
  escribir: (valor: string) => void;
};

function Texto({ nombre, ayuda, valor, escribir }: PropsTexto) {
  return (
    <label className="flex flex-col gap-1.5 font-semibold">
      {nombre}
      <textarea
        value={valor}
        // Sin maxLength: recortaría lo pegado sin avisar. El Model lo rechaza.
        rows={2}
        onChange={(e) => escribir(e.target.value)}
        className="campo font-normal"
      />
      {ayuda && <span className="text-sm font-normal">{ayuda}</span>}
    </label>
  );
}

export function CamposObservacion({ valores, cambiar }: Props) {
  return (
    <>
      <p className="text-sm">
        Lo que dejes sin responder queda como faltante: no es «no» ni cero.{" "}
        {AVISO_DATOS_PERSONALES}
      </p>
      <OpcionesSiNo
        pregunta="¿Consultó la vista?"
        nombre="consulta"
        valor={valores.consulta}
        elegir={(consulta) => cambiar({ consulta })}
        quitar={() => cambiar({ consulta: null })}
      />
      <OpcionesSiNo
        pregunta="¿Identificó un folio pendiente?"
        nombre="folio"
        valor={valores.folio}
        elegir={(folio) => cambiar({ folio })}
        quitar={() => cambiar({ folio: null })}
      />
      <fieldset>
        <legend className="mb-2 font-semibold">Tipo de ayuda</legend>
        <div className="flex flex-wrap items-center gap-2">
          {TIPOS_AYUDA.map((tipo) => (
            <label key={tipo} className="opcion">
              <input
                type="radio"
                name="ayuda"
                checked={valores.ayuda === tipo}
                onChange={() => cambiar({ ayuda: tipo })}
              />
              {ETIQUETAS_AYUDA[tipo]}
            </label>
          ))}
          {valores.ayuda !== "" && (
            <button
              type="button"
              onClick={() => cambiar({ ayuda: "" })}
              aria-label="Quitar respuesta: tipo de ayuda"
              className="boton boton-secundario"
            >
              Quitar
            </button>
          )}
        </div>
      </fieldset>
      {admitePaso(valores.ayuda) && (
        <Texto
          nombre="Paso donde se ayudó"
          valor={valores.pasoAyuda}
          escribir={(pasoAyuda) => cambiar({ pasoAyuda })}
        />
      )}
      <fieldset>
        <legend className="mb-2 font-semibold">Minutos-persona</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {MINUTOS.map(([campo, nombre]) => (
            <label key={campo} className="flex flex-col gap-1.5 font-semibold">
              {nombre}
              <input
                value={valores[campo]}
                inputMode="numeric"
                autoComplete="off"
                onChange={(e) => cambiar({ [campo]: e.target.value })}
                className="campo font-normal"
              />
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-sm">Cero es un dato válido. Si no se midió, déjalo vacío.</p>
      </fieldset>
      <OpcionesSiNo
        pregunta="¿Hubo falla de acceso?"
        nombre="fallaAcceso"
        valor={valores.fallaAcceso}
        elegir={(fallaAcceso) => cambiar({ fallaAcceso })}
        quitar={() => cambiar({ fallaAcceso: null })}
      />
      <Texto
        nombre="Incidente"
        ayuda="Vacío significa sin dato. Si no hubo incidente, escribe «Ninguno»."
        valor={valores.incidente}
        escribir={(incidente) => cambiar({ incidente })}
      />
      <Texto
        nombre="Explicación"
        ayuda="Obligatoria si falta algún dato al marcar como revisada o al corregir."
        valor={valores.explicacion}
        escribir={(explicacion) => cambiar({ explicacion })}
      />
    </>
  );
}

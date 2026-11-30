import { AVISO_DATOS_PERSONALES } from "../../../../shared/lib/texto";
import { OpcionesSiNo } from "../../../../shared/ui/opciones-si-no";
import { TIPOS_AYUDA } from "../../model/ayuda";
import { admitePaso, type ValoresObservacion } from "../../model/reglas";
import { ETIQUETAS_AYUDA } from "../../model/vista";

type Props = {
  valores: ValoresObservacion;
  cambiar: (cambios: Partial<ValoresObservacion>) => void;
  // Nivel de los títulos: dentro de las correcciones ya hay un h2.
  Titulo?: "h2" | "h3";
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
      {ayuda && <span className="apoyo">{ayuda}</span>}
    </label>
  );
}

// Tres bloques: uso, minutos y acceso con incidentes.
export function CamposObservacion({ valores, cambiar, Titulo = "h2" }: Props) {
  return (
    <>
      <p className="border-linea border-b px-4 py-5 sm:px-6">
        Lo que dejes sin responder queda como faltante: no es «no» ni cero.{" "}
        {AVISO_DATOS_PERSONALES}
      </p>

      <div className="bloque">
        <Titulo className="titulo-bloque">Uso de la vista</Titulo>
        <div className="flex min-w-0 flex-col gap-5">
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
          <fieldset className="min-w-0">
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
                  className="boton boton-neutro min-h-12"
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
        </div>
      </div>

      <fieldset className="bloque">
        {/* float-left: la leyenda ocupa su columna como los demás títulos. */}
        <legend className="titulo-bloque float-left">Minutos-persona</legend>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="grid gap-3 sm:grid-cols-3">
            {MINUTOS.map(([campo, nombre]) => (
              <label key={campo} className="flex min-w-0 flex-col gap-1.5 font-semibold">
                {nombre}
                <input
                  value={valores[campo]}
                  inputMode="numeric"
                  autoComplete="off"
                  onChange={(e) => cambiar({ [campo]: e.target.value })}
                  className="campo min-h-14 text-2xl font-extrabold"
                />
              </label>
            ))}
          </div>
          <p className="apoyo">Cero es un dato válido. Si no se midió, déjalo vacío.</p>
        </div>
      </fieldset>

      <div className="bloque">
        <Titulo className="titulo-bloque">Acceso e incidentes</Titulo>
        <div className="flex min-w-0 flex-col gap-5">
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
        </div>
      </div>
    </>
  );
}

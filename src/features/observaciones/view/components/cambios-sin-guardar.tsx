import { admitePaso, type ValoresObservacion } from "../../model/reglas";
import { ETIQUETAS_AYUDA } from "../../model/vista";

const siNo = (valor: boolean | null) => (valor === null ? "" : valor ? "Sí" : "No");

// Lo escrito tal cual, para copiarlo: aquí no se valida ni se recorta.
const filas = (v: ValoresObservacion): [string, string][] => [
  ["Consultó la vista", siNo(v.consulta)],
  ["Identificó un folio pendiente", siNo(v.folio)],
  ["Tipo de ayuda", v.ayuda === "" ? "" : ETIQUETAS_AYUDA[v.ayuda]],
  ["Paso donde se ayudó", admitePaso(v.ayuda) ? v.pasoAyuda : ""],
  ["Minutos de preparación", v.minutosPreparacion],
  ["Minutos de corrección", v.minutosCorreccion],
  ["Minutos de permisos", v.minutosPermisos],
  ["Falla de acceso", siNo(v.fallaAcceso)],
  ["Incidente", v.incidente],
  ["Explicación", v.explicacion],
];

type Props = { valores: ValoresObservacion; descartar: () => void };

// Cuando otra persona revisó la observación y quedaban cambios sin guardar.
export function CambiosSinGuardar({ valores, descartar }: Props) {
  return (
    <section
      aria-labelledby="sin-guardar-titulo"
      className="border-atencion flex flex-col items-start gap-4 rounded-lg border-2 bg-white p-4 sm:p-6"
    >
      <div>
        <h2 id="sin-guardar-titulo" className="titulo-seccion">
          Tus cambios sin guardar
        </h2>
        <p className="text-suave mt-1">
          La observación ya está revisada, así que no se pueden guardar. Copia lo que quieras
          conservar; si hace falta, agrégalo como corrección.
        </p>
      </div>
      <dl className="flex w-full min-w-0 flex-col gap-3">
        {filas(valores)
          .filter(([, valor]) => valor !== "")
          .map(([nombre, valor]) => (
            <div key={nombre} className="min-w-0">
              <dt className="apoyo">{nombre}</dt>
              <dd className="font-semibold wrap-anywhere whitespace-pre-wrap">{valor}</dd>
            </div>
          ))}
      </dl>
      <button type="button" onClick={descartar} className="boton boton-secundario">
        Descartar mis cambios
      </button>
    </section>
  );
}

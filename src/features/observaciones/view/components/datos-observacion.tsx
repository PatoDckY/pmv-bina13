import { admitePaso, type DatosObservacion as Datos } from "../../model/reglas";
import { ETIQUETAS_AYUDA } from "../../model/vista";

const Faltante = () => <span className="text-peligro font-extrabold">Faltante</span>;

const siNo = (valor: boolean | null) => (valor === null ? <Faltante /> : valor ? "Sí" : "No");

type PropsDato = { nombre: string; ancho?: boolean; children: React.ReactNode };

function Dato({ nombre, ancho, children }: PropsDato) {
  return (
    // min-w-0 y wrap-anywhere: una palabra larga no ensancha la rejilla.
    <div className={ancho ? "col-span-full min-w-0" : "min-w-0"}>
      <dt className="apoyo">{nombre}</dt>
      <dd className="font-semibold wrap-anywhere whitespace-pre-line">{children}</dd>
    </div>
  );
}

// Solo lectura.
export function DatosObservacion({ datos }: { datos: Datos }) {
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <Dato nombre="Consultó la vista">{siNo(datos.consulta)}</Dato>
      <Dato nombre="Identificó un folio pendiente">{siNo(datos.folio)}</Dato>
      <Dato nombre="Tipo de ayuda">
        {datos.ayuda === null ? <Faltante /> : ETIQUETAS_AYUDA[datos.ayuda]}
      </Dato>
      <Dato nombre="Minutos de preparación">{datos.minutosPreparacion ?? <Faltante />}</Dato>
      <Dato nombre="Minutos de corrección">{datos.minutosCorreccion ?? <Faltante />}</Dato>
      <Dato nombre="Minutos de permisos">{datos.minutosPermisos ?? <Faltante />}</Dato>
      <Dato nombre="Falla de acceso">{siNo(datos.fallaAcceso)}</Dato>
      {admitePaso(datos.ayuda) && (
        <Dato nombre="Paso donde se ayudó" ancho>
          {datos.pasoAyuda ?? "Sin dato"}
        </Dato>
      )}
      <Dato nombre="Incidente" ancho>
        {datos.incidente ?? "Sin dato"}
      </Dato>
      <Dato nombre="Explicación" ancho>
        {datos.explicacion ?? "Sin dato"}
      </Dato>
    </dl>
  );
}

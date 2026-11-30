import type { JornadaDetalle } from "../../model/vista";
import { Elegibilidad, Preparacion } from "./estados";

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="apoyo">{nombre}</dt>
      <dd className="font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}

export function FichaJornada({ jornada }: { jornada: JornadaDetalle }) {
  return (
    <dl className="border-t-barra border-b-linea grid grid-cols-2 gap-x-10 gap-y-4 border-t-2 border-b py-4 sm:flex sm:flex-wrap">
      <Dato nombre="Origen">{jornada.origen}</Dato>
      <Dato nombre="Elegibilidad registrada">
        <Elegibilidad elegible={jornada.elegible} />
      </Dato>
      <Dato nombre="Preparación">
        <Preparacion preparada={jornada.preparada} />
      </Dato>
      <Dato nombre="Registrada">{jornada.registradaTexto}</Dato>
      <Dato nombre="Versión de la aplicación">{jornada.versionApp}</Dato>
      {jornada.preparadaTexto && <Dato nombre="Preparada">{jornada.preparadaTexto}</Dato>}
      {jornada.actualizadaTexto && (
        <Dato nombre="Pedidos actualizados">{jornada.actualizadaTexto}</Dato>
      )}
      {jornada.motivo && (
        <div className="col-span-full sm:basis-full">
          <Dato nombre="Motivo">{jornada.motivo}</Dato>
        </div>
      )}
    </dl>
  );
}

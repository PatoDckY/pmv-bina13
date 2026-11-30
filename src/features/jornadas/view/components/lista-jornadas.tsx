import Link from "next/link";

import type { JornadaResumen } from "../../model/vista";
import { Elegibilidad, Preparacion } from "./estados";

// Según el ancho disponible, no el de la ventana: el menú lateral ocupa parte.
const COLUMNAS = "@3xl:grid-cols-[6rem_8.5rem_5rem_8rem_8rem_minmax(0,1fr)]";

export function ListaJornadas({ jornadas }: { jornadas: JornadaResumen[] }) {
  if (jornadas.length === 0) {
    return <p className="superficie px-5 py-4">Todavía no hay jornadas.</p>;
  }

  return (
    <div className="@container">
    <div className="superficie">
      <div
        aria-hidden="true"
        className={`border-linea text-suave hidden gap-x-4 border-b px-5 py-2.5 text-sm font-semibold @3xl:grid ${COLUMNAS}`}
      >
        <span>Negocio</span>
        <span>Fecha</span>
        <span>Origen</span>
        <span>Elegibilidad</span>
        <span>Preparación</span>
      </div>
      <ul className="divide-linea divide-y">
        {jornadas.map((j) => (
          <li
            key={j.id}
            className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-5 @3xl:grid ${COLUMNAS}`}
          >
            <span className="font-mono text-xl font-bold">{j.negocio}</span>
            <span className="text-xl font-extrabold @3xl:text-lg">{j.fechaTexto}</span>
            <span>{j.origen}</span>
            <span>
              <Elegibilidad elegible={j.elegible} />
            </span>
            <span>
              <Preparacion preparada={j.preparada} />
            </span>
            <Link
              href={`/equipo/jornadas/${j.id}`}
              aria-label={`Abrir la jornada de ${j.negocio} del ${j.fechaTexto}, ${j.origen}`}
              className="boton boton-secundario ml-auto min-w-24 @3xl:justify-self-end"
            >
              Abrir
            </Link>
          </li>
        ))}
      </ul>
    </div>
    </div>
  );
}

import Link from "next/link";

import type { JornadaResumen } from "../../model/vista";
import { Elegibilidad, Preparacion } from "./estados";

const COLUMNAS = "sm:grid-cols-[5rem_8rem_5rem_8.5rem_8rem_1fr]";

export function ListaJornadas({ jornadas }: { jornadas: JornadaResumen[] }) {
  if (jornadas.length === 0) {
    return <p className="superficie px-4 py-4">Todavía no hay jornadas.</p>;
  }

  return (
    <div className="superficie">
      <div
        aria-hidden="true"
        className={`border-linea hidden gap-x-3 border-b px-4 py-2 text-sm font-semibold sm:grid ${COLUMNAS}`}
      >
        <span>Negocio</span>
        <span>Fecha</span>
        <span>Origen</span>
        <span>Elegibilidad</span>
        <span>Preparación</span>
      </div>
      <ul className="divide-linea divide-y">
        {jornadas.map((j) => (
          <li key={j.id} className={`grid items-center gap-x-3 gap-y-1 px-4 py-3 ${COLUMNAS}`}>
            <span className="font-mono font-semibold">{j.negocio}</span>
            <span>{j.fechaTexto}</span>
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
              className="boton boton-secundario justify-self-start sm:justify-self-end"
            >
              Abrir
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

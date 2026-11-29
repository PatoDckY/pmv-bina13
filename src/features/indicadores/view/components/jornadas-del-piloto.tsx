import Link from "next/link";

import {
  ETIQUETAS_CARGA,
  ETIQUETAS_CONDICION,
  ETIQUETAS_SITUACION,
  ETIQUETAS_USO,
  type ReporteJornada,
} from "../../model/vista";

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm">{nombre}</dt>
      <dd className="font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}

function Jornada({ jornada: j }: { jornada: ReporteJornada }) {
  const { uso } = j;
  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Link
          href={`/equipo/jornadas/${j.id}`}
          className="text-garrafon-oscuro font-semibold underline"
        >
          <span className="font-mono">{j.negocio}</span>, {j.fechaTexto}
        </Link>
        <span className="font-semibold">{ETIQUETAS_SITUACION[j.situacion]}</span>
      </div>
      {j.exclusion && (
        <p className="text-sm wrap-anywhere">Motivo de la exclusión: {j.exclusion.motivo}</p>
      )}
      {j.situacion === "cuenta" && (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Dato nombre="Uso completo">{ETIQUETAS_USO[uso.resultado]}</Dato>
            <Dato nombre="Carga">
              {ETIQUETAS_CARGA[j.carga.resultado]}
              {j.carga.total !== null && ` (${j.carga.total} min)`}
            </Dato>
            <Dato nombre="Navegación">{ETIQUETAS_CONDICION[j.navegacion]}</Dato>
          </dl>
          <p className="text-sm">
            Consultó: {ETIQUETAS_CONDICION[uso.consulta]}. Folio:{" "}
            {ETIQUETAS_CONDICION[uso.folio]}. Acción y responsable:{" "}
            {ETIQUETAS_CONDICION[uso.seguimiento]}. Sin decisión dictada:{" "}
            {ETIQUETAS_CONDICION[uso.noDictada]}.
            {j.estadoObservacion === "borrador" && " La observación sigue en borrador."}
            {j.estadoObservacion === "sin_registro" && " Sin observación."}
          </p>
          {uso.contradicciones.map((texto) => (
            <p key={texto} className="aviso-atencion text-sm">
              {texto}
            </p>
          ))}
        </>
      )}
    </li>
  );
}

export function JornadasDelPiloto({ jornadas }: { jornadas: ReporteJornada[] }) {
  const corregidas = jornadas.filter((j) => j.correcciones.length > 0);

  return (
    <>
      <section aria-labelledby="jornadas-piloto-titulo">
        <h2 id="jornadas-piloto-titulo" className="text-xl font-bold">
          Jornadas piloto
        </h2>
        {jornadas.length === 0 ? (
          <p className="superficie mt-3 px-4 py-4">Todavía no hay jornadas piloto.</p>
        ) : (
          <ul className="superficie divide-linea mt-3 divide-y">
            {jornadas.map((j) => (
              <Jornada key={j.id} jornada={j} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="corregidas-titulo">
        <h2 id="corregidas-titulo" className="text-xl font-bold">
          Correcciones de elegibilidad
        </h2>
        <p className="mt-1 text-sm">El cálculo usa el registro original.</p>
        {corregidas.length === 0 ? (
          <p className="superficie mt-3 px-4 py-4">Sin correcciones en jornadas piloto.</p>
        ) : (
          <ul className="superficie divide-linea mt-3 divide-y">
            {corregidas.flatMap((j) =>
              j.correcciones.map((c, i) => (
                <li key={`${j.id}-${i}`} className="px-4 py-3">
                  <p className="font-semibold">
                    <span className="font-mono">{j.negocio}</span>, {j.fechaTexto}. Original:{" "}
                    {j.elegible ? "elegible" : "no elegible"}. Debió ser:{" "}
                    {c.elegibleCorregido ? "elegible" : "no elegible"}.
                  </p>
                  <p className="wrap-anywhere">{c.motivo}</p>
                </li>
              )),
            )}
          </ul>
        )}
      </section>
    </>
  );
}

import type { RevisionEquipo } from "../../model/vista";
import { Historial } from "./historial";

// Solo lectura para el equipo.
export function RevisionDelEquipo({ revision }: { revision: RevisionEquipo }) {
  return (
    <section aria-labelledby="revision-titulo">
      <h2 id="revision-titulo" className="titulo-seccion">
        Consulta y seguimientos del encargado
      </h2>
      <p className="text-suave mt-1">
        Primera consulta: {revision.primeraConsultaTexto ?? "sin registro"}.
      </p>
      {revision.pedidos.length === 0 ? (
        <p className="superficie mt-3 px-5 py-4">Sin seguimientos registrados.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {revision.pedidos.map((p) => (
            <li key={p.id} className="superficie flex flex-wrap items-baseline gap-x-6 gap-y-1 px-5 py-3">
              <h3 className="font-mono text-xl font-bold break-all">{p.folio}</h3>
              <div className="min-w-0 flex-[1_1_14rem]">
                <Historial seguimientos={p.seguimientos} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

import type { RevisionEquipo } from "../../model/vista";
import { Historial } from "./historial";

// Solo lectura para el equipo.
export function RevisionDelEquipo({ revision }: { revision: RevisionEquipo }) {
  return (
    <section aria-labelledby="revision-titulo">
      <h2 id="revision-titulo" className="text-xl font-bold">
        Consulta y seguimientos del encargado
      </h2>
      <p className="mt-1">
        Primera consulta: {revision.primeraConsultaTexto ?? "sin registro"}.
      </p>
      {revision.pedidos.length === 0 ? (
        <p className="superficie mt-3 px-4 py-4">Sin seguimientos registrados.</p>
      ) : (
        <ul className="superficie divide-linea mt-3 divide-y">
          {revision.pedidos.map((p) => (
            <li key={p.id} className="px-4 py-3">
              <h3 className="font-mono text-lg font-semibold">{p.folio}</h3>
              <Historial seguimientos={p.seguimientos} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

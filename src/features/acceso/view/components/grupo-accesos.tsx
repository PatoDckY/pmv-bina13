import type { ControlesPanel, GrupoDeAccesos } from "../../model/panel";
import { FilaAcceso } from "./fila-acceso";

export function GrupoAccesos({ grupo, panel }: { grupo: GrupoDeAccesos; panel: ControlesPanel }) {
  const { negocio } = grupo;
  const titulo = negocio ? negocio.codigo : "Equipo";

  return (
    <section aria-label={titulo}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-bold">
          {titulo}
          {negocio?.esDemo && <span className="ml-2 text-base font-normal">(datos ficticios)</span>}
        </h2>
        {negocio ? (
          <button
            type="button"
            disabled={panel.ocupado || panel.talonAbierto}
            onClick={() => panel.crear(negocio.id)}
            className="boton boton-primario"
          >
            Crear acceso para {negocio.codigo}
          </button>
        ) : (
          <p className="text-sm">Los usuarios del equipo se crean con el script.</p>
        )}
      </div>

      {grupo.accesos.length === 0 ? (
        <p className="superficie mt-3 px-4 py-4">Todavía no tiene accesos.</p>
      ) : (
        <ul className="superficie divide-linea mt-3 divide-y">
          {grupo.accesos.map((acceso) => (
            <FilaAcceso key={acceso.id} acceso={acceso} panel={panel} />
          ))}
        </ul>
      )}
    </section>
  );
}

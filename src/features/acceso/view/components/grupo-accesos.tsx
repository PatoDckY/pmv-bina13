import type { ControlesPanel, GrupoDeAccesos } from "../../model/panel";
import { FilaAcceso } from "./fila-acceso";

export function GrupoAccesos({ grupo, panel }: { grupo: GrupoDeAccesos; panel: ControlesPanel }) {
  const { negocio } = grupo;
  const titulo = negocio ? negocio.codigo : "Equipo";

  return (
    <section aria-label={titulo} className="@container p-4 sm:p-6">
      <div className="grid items-start gap-4 @3xl:grid-cols-[15rem_minmax(0,1fr)] @3xl:gap-8">
        <div className="flex flex-col items-start gap-3">
          <h2 className="text-2xl font-extrabold">
            {titulo}
            {negocio?.esDemo && <span className="apoyo block">(datos ficticios)</span>}
          </h2>
          {negocio ? (
            <button
              type="button"
              disabled={panel.ocupado || panel.talonAbierto}
              onClick={() => panel.crear(negocio.id)}
              className="boton boton-secundario"
            >
              Crear acceso para {negocio.codigo}
            </button>
          ) : (
            <p className="apoyo">Los usuarios del equipo se crean con el script.</p>
          )}
        </div>

        {grupo.accesos.length === 0 ? (
          <p className="text-suave py-2">Todavía no tiene accesos.</p>
        ) : (
          <ul className="flex min-w-0 flex-col gap-2">
            {grupo.accesos.map((acceso) => (
              <FilaAcceso key={acceso.id} acceso={acceso} panel={panel} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

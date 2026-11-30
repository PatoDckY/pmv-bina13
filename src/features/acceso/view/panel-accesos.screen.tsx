"use client";

import type { GrupoDeAccesos } from "../model/panel";
import { usePanelAccesos } from "../viewmodel/use-panel-accesos";
import { GrupoAccesos } from "./components/grupo-accesos";
import { TalonCredencial } from "./components/talon-credencial";

export function PanelAccesosScreen({ grupos }: { grupos: GrupoDeAccesos[] }) {
  const panel = usePanelAccesos(grupos);
  const sinNegocios = grupos.every((grupo) => grupo.negocio === null);

  return (
    <div className="flex flex-col gap-8">
      {/* Fijo arriba para que se vea aunque se cree desde el final de la lista. */}
      {(panel.credencial || panel.error) && (
        <div className="sticky top-3 z-10 flex flex-col gap-3">
          {panel.error && (
            <p role="alert" className="aviso-error">
              {panel.error}
            </p>
          )}
          {panel.credencial && (
            <TalonCredencial
              key={panel.credencial.clave}
              credencial={panel.credencial}
              sinAcceso={panel.credencialSinAcceso}
              descartar={panel.descartarCredencial}
            />
          )}
        </div>
      )}

      {sinNegocios && (
        <p className="aviso-error">
          No hay negocios registrados. Ejecuta <span className="font-mono">npm run semilla</span>.
        </p>
      )}

      <div className="superficie divide-linea divide-y">
        {grupos.map((grupo) => (
          <GrupoAccesos key={grupo.negocio?.id ?? "equipo"} grupo={grupo} panel={panel.controles} />
        ))}
      </div>
    </div>
  );
}

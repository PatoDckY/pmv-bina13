"use client";

import type { ObservacionVista } from "../model/vista";
import { useBorrador } from "../viewmodel/use-borrador";
import { useCorreccionObservacion } from "../viewmodel/use-correccion-observacion";
import { FormularioBorrador } from "./components/formulario-borrador";
import { ObservacionRevisada } from "./components/observacion-revisada";

type Props = { jornadaId: string; observacion: ObservacionVista | null };

export function ObservacionScreen({ jornadaId, observacion }: Props) {
  const borrador = useBorrador(jornadaId, observacion);
  const correccion = useCorreccionObservacion(jornadaId, observacion);

  if (!observacion?.revisadaTexto) {
    return (
      <FormularioBorrador
        guardadaTexto={observacion?.guardadaTexto ?? null}
        controles={borrador}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Si otra persona la revisó mientras se editaba, se explica aquí. */}
      {borrador.error && (
        <p role="alert" className="aviso-error">
          {borrador.error}
        </p>
      )}
      <ObservacionRevisada observacion={observacion} controles={correccion} />
    </div>
  );
}

"use client";

import { useLayoutEffect, useState } from "react";

import { useEnvio } from "../../../shared/lib/use-envio";
import { corregirObservacionAccion } from "../actions/observacion.actions";
import type { ControlesCorreccionObservacion } from "../model/formularios";
import { aValores, SIN_RESPUESTAS, type ValoresObservacion } from "../model/reglas";
import type { ObservacionVista } from "../model/vista";

export function useCorreccionObservacion(
  jornadaId: string,
  guardada: ObservacionVista | null,
): ControlesCorreccionObservacion {
  const [edicion, setEdicion] = useState<{
    valores: ValoresObservacion;
    motivo: string;
    numero: number;
  } | null>(null);
  const { error, setError, guardando, enviar } = useEnvio();

  const numero = (guardada?.correcciones.length ?? 0) + 1;
  // Una corrección parte de los últimos datos, para cambiar solo lo equivocado.
  const ultimos = guardada?.correcciones.at(-1)?.datos ?? guardada?.datos;

  function cerrar() {
    setEdicion(null);
    setError(null);
  }

  useLayoutEffect(() => () => setEdicion(null), []);

  return {
    abierta: edicion !== null,
    valores: edicion?.valores ?? SIN_RESPUESTAS,
    motivo: edicion?.motivo ?? "",
    error,
    guardando,
    desactualizado: edicion !== null && edicion.numero !== numero,
    abrir: () => {
      setError(null);
      setEdicion({ valores: ultimos ? aValores(ultimos) : SIN_RESPUESTAS, motivo: "", numero });
    },
    cancelar: cerrar,
    cambiar: (cambios) =>
      setEdicion((e) => e && { ...e, valores: { ...e.valores, ...cambios } }),
    escribirMotivo: (motivo) => setEdicion((e) => e && { ...e, motivo }),
    guardar: () => {
      if (!edicion) return;
      enviar(
        () => corregirObservacionAccion(jornadaId, edicion),
        (resultado) => {
          if (resultado.ok) cerrar();
        },
      );
    },
  };
}

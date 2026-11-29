"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { useSinGuardar } from "../../../shared/lib/sin-guardar";
import { useEnvio } from "../../../shared/lib/use-envio";
import { corregirObservacionAccion } from "../actions/observacion.actions";
import type { ControlesCorreccionObservacion } from "../model/formularios";
import {
  aValores,
  coincide,
  SIN_RESPUESTAS,
  type ValoresObservacion,
} from "../model/reglas";
import type { ObservacionVista } from "../model/vista";

type Edicion = { valores: ValoresObservacion; motivo: string; numero: number };

export function useCorreccionObservacion(
  jornadaId: string,
  guardada: ObservacionVista | null,
): ControlesCorreccionObservacion {
  // Se conserva al cambiar de página.
  const [edicion, setEdicion] = useSinGuardar<Edicion>(`correccion:${jornadaId}`);
  const { error, setError, guardando, enviar } = useEnvio();

  const numero = (guardada?.correcciones.length ?? 0) + 1;
  // Una corrección parte de los últimos datos, para cambiar solo lo equivocado.
  const ultimos = guardada?.correcciones.at(-1)?.datos ?? guardada?.datos;
  // Si ya está guardada con ese número (aunque se perdiera la respuesta), se cierra.
  const conEseNumero = edicion && guardada?.correcciones[edicion.numero - 1];
  const yaGuardada = Boolean(
    conEseNumero &&
      conEseNumero.motivo === edicion.motivo.trim() &&
      coincide(edicion.valores, conEseNumero.datos),
  );
  const pendiente = yaGuardada ? null : edicion;

  useEffect(() => {
    if (yaGuardada) setEdicion(null);
  }, [yaGuardada, setEdicion]);

  const visible = useRef(true);
  useLayoutEffect(() => {
    visible.current = true;
    return () => {
      visible.current = false;
    };
  }, []);

  function cerrar() {
    setEdicion(null);
    setError(null);
  }

  return {
    abierta: pendiente !== null,
    valores: pendiente?.valores ?? SIN_RESPUESTAS,
    motivo: pendiente?.motivo ?? "",
    error,
    guardando,
    desactualizado: pendiente !== null && pendiente.numero !== numero,
    abrir: () => {
      setError(null);
      setEdicion({ valores: ultimos ? aValores(ultimos) : SIN_RESPUESTAS, motivo: "", numero });
    },
    cancelar: cerrar,
    cambiar: (cambios) =>
      setEdicion((e) => e && { ...e, valores: { ...e.valores, ...cambios } }),
    escribirMotivo: (motivo) => setEdicion((e) => e && { ...e, motivo }),
    guardar: () => {
      const enviada = pendiente;
      if (!enviada) return;
      enviar(async () => {
        const resultado = await corregirObservacionAccion(jornadaId, enviada);
        // Si la persona ya salió de la página, se descarta aquí.
        if (resultado?.ok && !visible.current) {
          setEdicion((actual) => (actual === enviada ? null : actual));
        }
        return resultado;
      });
    },
  };
}

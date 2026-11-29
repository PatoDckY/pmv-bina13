"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useSinGuardar } from "../../../shared/lib/sin-guardar";
import { useEnvio } from "../../../shared/lib/use-envio";
import { guardarObservacionAccion } from "../actions/observacion.actions";
import type { ControlesBorrador } from "../model/formularios";
import {
  aValores,
  coincide,
  SIN_RESPUESTAS,
  type ValoresObservacion,
} from "../model/reglas";
import type { ObservacionVista } from "../model/vista";

type Edicion = { valores: ValoresObservacion; version: string | null };

export function useBorrador(
  jornadaId: string,
  guardada: ObservacionVista | null,
): ControlesBorrador {
  // null: se muestra lo guardado. Lo editado se conserva al cambiar de página y
  // recuerda de qué versión se partió.
  const [edicion, setEdicion] = useSinGuardar<Edicion>(`observacion:${jornadaId}`);
  const [confirmando, setConfirmando] = useState(false);
  const { error, setError, guardando, enviar } = useEnvio();

  const version = guardada?.version ?? null;
  const delServidor = guardada ? aValores(guardada.datos) : SIN_RESPUESTAS;
  // Si lo editado ya es lo guardado (llegó, aunque se perdiera la respuesta), no
  // queda nada pendiente. Solo se mira cuando cambió la versión: así no se tocan los
  // espacios mientras se escribe.
  const yaGuardado =
    edicion !== null &&
    guardada !== null &&
    edicion.version !== version &&
    coincide(edicion.valores, guardada.datos);
  const pendiente = yaGuardado ? null : edicion;
  const valores = pendiente?.valores ?? delServidor;

  useEffect(() => {
    if (yaGuardado) setEdicion(null);
  }, [yaGuardado, setEdicion]);

  const visible = useRef(true);
  useLayoutEffect(() => {
    visible.current = true;
    return () => {
      visible.current = false;
      setConfirmando(false);
    };
  }, []);

  function enviarBorrador(revisar: boolean) {
    const enviada = pendiente;
    enviar(
      async () => {
        const resultado = await guardarObservacionAccion(jornadaId, {
          valores,
          version: enviada ? enviada.version : version,
          revisar,
        });
        // Con la página a la vista, lo descarta la regla de arriba al llegar lo
        // guardado; si la persona ya salió, se descarta aquí.
        if (resultado?.ok && !visible.current) {
          setEdicion((actual) => (actual === enviada ? null : actual));
        }
        return resultado;
      },
      () => setConfirmando(false),
    );
  }

  return {
    valores,
    error,
    guardando,
    sinGuardar: pendiente !== null,
    desactualizado: pendiente !== null && pendiente.version !== version,
    confirmando,
    cambiar: (cambios) => {
      setConfirmando(false);
      setEdicion((e) => ({
        valores: { ...(e?.valores ?? delServidor), ...cambios },
        version: e ? e.version : version,
      }));
    },
    guardar: () => enviarBorrador(false),
    pedirRevision: () => {
      setError(null);
      setConfirmando(true);
    },
    cancelarRevision: () => setConfirmando(false),
    confirmarRevision: () => enviarBorrador(true),
    cargarGuardado: () => {
      setEdicion(null);
      setConfirmando(false);
      setError(null);
    },
  };
}

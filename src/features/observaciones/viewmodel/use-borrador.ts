"use client";

import { useLayoutEffect, useState } from "react";

import { useEnvio } from "../../../shared/lib/use-envio";
import { guardarObservacionAccion } from "../actions/observacion.actions";
import type { ControlesBorrador } from "../model/formularios";
import { aValores, SIN_RESPUESTAS, type ValoresObservacion } from "../model/reglas";
import type { ObservacionVista } from "../model/vista";

export function useBorrador(
  jornadaId: string,
  guardada: ObservacionVista | null,
): ControlesBorrador {
  // null: se muestra lo guardado. Al editar se recuerda de qué versión se partió.
  const [edicion, setEdicion] = useState<{
    valores: ValoresObservacion;
    version: string | null;
  } | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const { error, setError, guardando, enviar } = useEnvio();

  const version = guardada?.version ?? null;
  const delServidor = guardada ? aValores(guardada.datos) : SIN_RESPUESTAS;
  const valores = edicion?.valores ?? delServidor;

  useLayoutEffect(
    () => () => {
      setEdicion(null);
      setConfirmando(false);
    },
    [],
  );

  function enviarBorrador(revisar: boolean) {
    enviar(
      () =>
        guardarObservacionAccion(jornadaId, {
          valores,
          version: edicion ? edicion.version : version,
          revisar,
        }),
      (resultado) => {
        setConfirmando(false);
        if (resultado.ok) setEdicion(null);
      },
    );
  }

  return {
    valores,
    error,
    guardando,
    sinGuardar: edicion !== null,
    desactualizado: edicion !== null && edicion.version !== version,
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

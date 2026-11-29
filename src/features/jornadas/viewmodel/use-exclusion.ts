"use client";

import { useLayoutEffect, useState } from "react";

import { useEnvio } from "../../../shared/lib/use-envio";
import { excluirJornadaAccion } from "../actions/jornada.actions";
import type { ControlesExclusion } from "../model/formularios";

export function useExclusion(jornadaId: string): ControlesExclusion {
  const [abierta, setAbierta] = useState(false);
  const [motivo, setMotivo] = useState("");
  const { error, setError, guardando, enviar } = useEnvio();

  function cerrar() {
    setAbierta(false);
    setMotivo("");
    setError(null);
  }

  useLayoutEffect(
    () => () => {
      setAbierta(false);
      setMotivo("");
    },
    [],
  );

  return {
    abierta,
    motivo,
    error,
    guardando,
    abrir: () => setAbierta(true),
    cancelar: cerrar,
    escribirMotivo: setMotivo,
    guardar: () =>
      enviar(
        () => excluirJornadaAccion(jornadaId, { motivo }),
        (resultado) => {
          if (resultado.ok) cerrar();
        },
      ),
  };
}

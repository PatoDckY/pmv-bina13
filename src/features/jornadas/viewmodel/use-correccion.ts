"use client";

import { useLayoutEffect, useState } from "react";

import { useEnvio } from "../../../shared/lib/use-envio";
import { corregirElegibilidadAccion } from "../actions/jornada.actions";
import type { ControlesCorreccion } from "../model/formularios";

export function useCorreccion(jornadaId: string): ControlesCorreccion {
  const [abierta, setAbierta] = useState(false);
  const [elegibleCorregido, setElegible] = useState<boolean | null>(null);
  const [motivo, setMotivo] = useState("");
  const { error, setError, guardando, enviar } = useEnvio();

  function cerrar() {
    setAbierta(false);
    setElegible(null);
    setMotivo("");
    setError(null);
  }

  useLayoutEffect(
    () => () => {
      setAbierta(false);
      setElegible(null);
      setMotivo("");
    },
    [],
  );

  return {
    abierta,
    elegibleCorregido,
    motivo,
    error,
    guardando,
    abrir: () => setAbierta(true),
    cancelar: cerrar,
    elegir: setElegible,
    escribirMotivo: setMotivo,
    guardar: () =>
      enviar(
        () => corregirElegibilidadAccion(jornadaId, { elegibleCorregido, motivo }),
        (resultado) => {
          if (resultado.ok) cerrar();
        },
      ),
  };
}

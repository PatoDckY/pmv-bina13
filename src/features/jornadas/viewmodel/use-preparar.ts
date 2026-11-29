"use client";

import { useLayoutEffect, useState } from "react";

import { useEnvio } from "../../../shared/lib/use-envio";
import { prepararJornadaAccion } from "../actions/jornada.actions";
import type { ControlesPreparar } from "../model/formularios";

export function usePreparar(jornadaId: string): ControlesPreparar {
  const [confirmando, setConfirmando] = useState(false);
  const { error, guardando, enviar } = useEnvio();

  useLayoutEffect(() => () => setConfirmando(false), []);

  return {
    confirmando,
    error,
    guardando,
    pedir: () => setConfirmando(true),
    cancelar: () => setConfirmando(false),
    confirmar: () => enviar(() => prepararJornadaAccion(jornadaId), () => setConfirmando(false)),
  };
}

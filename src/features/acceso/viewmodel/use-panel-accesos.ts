"use client";

import { unstable_rethrow } from "next/navigation";
import { useLayoutEffect, useState, useTransition } from "react";

import {
  cambiarEstadoAccion,
  crearAccesoAccion,
  restablecerClaveAccion,
} from "../actions/panel.actions";
import {
  estaDesactivado,
  type Confirmacion,
  type ControlesPanel,
  type Credencial,
  type GrupoDeAccesos,
  type ResultadoCredencial,
  type ResultadoOperacion,
} from "../model/panel";

const SIN_CONEXION = "No se pudo completar. Revisa tu conexión e intenta de nuevo.";

export function usePanelAccesos(grupos: GrupoDeAccesos[]) {
  const [credencial, setCredencial] = useState<Credencial | null>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  // Next.js conserva las páginas ocultas al navegar: se borra la contraseña al salir.
  useLayoutEffect(
    () => () => {
      setCredencial(null);
      setConfirmacion(null);
      setError(null);
    },
    [],
  );

  function ejecutar<T extends ResultadoCredencial | ResultadoOperacion>(
    accion: () => Promise<T>,
  ) {
    setError(null);
    setConfirmacion(null);
    iniciar(async () => {
      try {
        const resultado = await accion();
        if (!resultado.ok) setError(resultado.error);
        else if ("credencial" in resultado) setCredencial(resultado.credencial);
      } catch (fallo) {
        unstable_rethrow(fallo); // deja pasar las redirecciones de Next.js
        setError(SIN_CONEXION);
      }
    });
  }

  const talonAbierto = credencial !== null;

  const controles: ControlesPanel = {
    confirmacion,
    ocupado,
    talonAbierto,
    crear: (negocioId: string) => {
      if (!talonAbierto) ejecutar(() => crearAccesoAccion(negocioId));
    },
    restablecer: (accesoId: string) => {
      if (!talonAbierto) ejecutar(() => restablecerClaveAccion(accesoId));
    },
    activar: (accesoId: string) => ejecutar(() => cambiarEstadoAccion(accesoId, true)),
    desactivar: (accesoId: string) => ejecutar(() => cambiarEstadoAccion(accesoId, false)),
    pedirConfirmacion: setConfirmacion,
    cancelar: () => setConfirmacion(null),
  };

  return {
    credencial,
    // Se calcula con la lista actual: el aviso desaparece al activar el acceso.
    credencialSinAcceso: credencial !== null && estaDesactivado(grupos, credencial.usuario),
    error,
    controles,
    descartarCredencial: () => setCredencial(null),
  };
}

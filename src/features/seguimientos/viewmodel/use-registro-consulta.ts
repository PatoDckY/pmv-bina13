"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useEffect } from "react";

import { registrarConsultaAccion } from "../actions/seguimiento.actions";

// Avisa al servidor cuando la vista ya se está mostrando. Los efectos no se
// ejecutan al precargar ni al preparar la página en el servidor; además se espera a
// que la pestaña esté visible. El servidor guarda solo la primera vez.
export function useRegistroConsulta(jornadaId: string | null): void {
  useEffect(() => {
    if (!jornadaId) return;
    let cuadro = 0;

    function registrar() {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", registrar);
      // Tras el siguiente cuadro pintado.
      cuadro = requestAnimationFrame(() =>
        startTransition(async () => {
          try {
            await registrarConsultaAccion(jornadaId);
          } catch (fallo) {
            // Sin conexión el dato queda faltante; se reintenta al volver a la vista.
            unstable_rethrow(fallo);
          }
        }),
      );
    }

    document.addEventListener("visibilitychange", registrar);
    registrar();
    return () => {
      document.removeEventListener("visibilitychange", registrar);
      cancelAnimationFrame(cuadro);
    };
  }, [jornadaId]);
}

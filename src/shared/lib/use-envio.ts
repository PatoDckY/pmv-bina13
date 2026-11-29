"use client";

import { unstable_rethrow } from "next/navigation";
import { useLayoutEffect, useRef, useState, useTransition } from "react";

import type { Fallo } from "../../core/errors/resultado";

const SIN_CONEXION = "No se pudo completar. Revisa tu conexión e intenta de nuevo.";

// Ejecuta una Server Action y guarda su error y su estado de carga.
export function useEnvio() {
  const [error, setError] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();
  const visita = useRef(0);

  // Next.js conserva las páginas ocultas: al salir se olvida el error, y una
  // respuesta que llegue después ya no se muestra al volver.
  useLayoutEffect(
    () => () => {
      visita.current += 1;
      setError(null);
    },
    [],
  );

  function enviar<T extends { ok: true } | Fallo>(
    accion: () => Promise<T>,
    alTerminar?: (resultado: T) => void,
  ) {
    setError(null);
    const enviadaEn = visita.current;
    iniciar(async () => {
      try {
        const resultado = await accion();
        // Las acciones que redirigen no devuelven nada.
        if (!resultado || enviadaEn !== visita.current) return;
        if (!resultado.ok) setError(resultado.error);
        alTerminar?.(resultado);
      } catch (fallo) {
        unstable_rethrow(fallo); // deja pasar las redirecciones de Next.js
        if (enviadaEn === visita.current) setError(SIN_CONEXION);
      }
    });
  }

  return { error, setError, guardando, enviar };
}

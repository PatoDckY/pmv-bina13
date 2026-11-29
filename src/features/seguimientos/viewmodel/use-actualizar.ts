"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import type { ControlesLista } from "../model/formularios";

// Vuelve a pedir la página al servidor.
export function useActualizar(): ControlesLista {
  const router = useRouter();
  const [actualizando, iniciar] = useTransition();
  return { actualizando, actualizar: () => iniciar(() => router.refresh()) };
}

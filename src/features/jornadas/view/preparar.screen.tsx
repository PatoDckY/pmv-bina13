"use client";

import { usePreparar } from "../viewmodel/use-preparar";
import { Preparar } from "./components/preparar";

export function PrepararScreen({ jornadaId, aviso }: { jornadaId: string; aviso: string | null }) {
  return <Preparar aviso={aviso} controles={usePreparar(jornadaId)} />;
}

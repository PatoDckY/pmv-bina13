"use client";

import type { CorreccionVista } from "../model/vista";
import { useCorreccion } from "../viewmodel/use-correccion";
import { Correcciones } from "./components/correcciones";

type Props = { jornadaId: string; historial: CorreccionVista[] };

export function CorreccionesScreen({ jornadaId, historial }: Props) {
  return <Correcciones historial={historial} controles={useCorreccion(jornadaId)} />;
}

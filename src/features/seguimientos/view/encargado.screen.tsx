"use client";

import type { VistaEncargado } from "../model/vista";
import { useActualizar } from "../viewmodel/use-actualizar";
import { useRegistroConsulta } from "../viewmodel/use-registro-consulta";
import { useSeguimiento } from "../viewmodel/use-seguimiento";
import { VistaDelEncargado } from "./components/vista-encargado";

export function EncargadoScreen({ vista }: { vista: VistaEncargado }) {
  const jornadaId = vista.jornada?.id ?? null;
  useRegistroConsulta(jornadaId);
  const seguimiento = useSeguimiento(
    jornadaId ?? "",
    vista.jornada?.porSeguir.map((p) => p.id) ?? [],
  );

  return <VistaDelEncargado vista={vista} lista={useActualizar()} seguimiento={seguimiento} />;
}

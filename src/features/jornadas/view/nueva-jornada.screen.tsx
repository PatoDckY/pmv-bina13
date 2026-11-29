"use client";

import type { NegocioOpcion } from "../model/vista";
import { useNuevaJornada } from "../viewmodel/use-nueva-jornada";
import { FormularioJornada } from "./components/formulario-jornada";
import { ResumenJornada } from "./components/resumen-jornada";

export function NuevaJornadaScreen({ negocios, hoy }: { negocios: NegocioOpcion[]; hoy: string }) {
  const { paso, controles } = useNuevaJornada(negocios, hoy);

  return paso === "formulario" ? (
    <FormularioJornada negocios={negocios} hoy={hoy} controles={controles} />
  ) : (
    <ResumenJornada negocios={negocios} controles={controles} />
  );
}

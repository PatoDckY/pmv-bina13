"use client";

import { useInicioSesion } from "../viewmodel/use-inicio-sesion";
import { FormularioInicio } from "./components/formulario-inicio";

export function InicioSesionScreen() {
  return <FormularioInicio {...useInicioSesion()} />;
}

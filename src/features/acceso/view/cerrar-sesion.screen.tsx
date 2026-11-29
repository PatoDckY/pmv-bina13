"use client";

import { useCerrarSesion } from "../viewmodel/use-cerrar-sesion";
import { BotonCerrarSesion } from "./components/boton-cerrar-sesion";

export function CerrarSesionScreen() {
  const { cerrar } = useCerrarSesion();
  return <BotonCerrarSesion cerrar={cerrar} />;
}

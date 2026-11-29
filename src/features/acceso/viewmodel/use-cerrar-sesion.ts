"use client";

import { olvidarTodo } from "../../../shared/lib/sin-guardar";
import { cerrarSesionAccion } from "../actions/sesion.actions";

export function useCerrarSesion() {
  async function cerrar() {
    try {
      await cerrarSesionAccion();
    } finally {
      // Primero se olvida lo no guardado: así la recarga no pregunta si salir.
      olvidarTodo();
      // Siempre vuelve al inicio, aunque la acción falle. La recarga completa evita
      // que queden datos de esta sesión en la memoria del navegador.
      window.location.replace("/");
    }
  }
  return { cerrar };
}

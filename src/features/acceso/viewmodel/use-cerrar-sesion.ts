"use client";

import { cerrarSesionAccion } from "../actions/sesion.actions";

export function useCerrarSesion() {
  async function cerrar() {
    try {
      await cerrarSesionAccion();
    } finally {
      // Siempre vuelve al inicio, aunque la acción falle. La recarga completa evita
      // que queden datos de esta sesión en la memoria del navegador.
      window.location.replace("/");
    }
  }
  return { cerrar };
}

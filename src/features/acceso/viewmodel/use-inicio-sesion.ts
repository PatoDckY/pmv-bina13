"use client";

import { useActionState, useEffect } from "react";

import { olvidarTodo } from "../../../shared/lib/sin-guardar";
import { iniciarSesionAccion } from "../actions/sesion.actions";

export function useInicioSesion() {
  // Si la sesión caducó sin pasar por «Cerrar sesión», aquí no queda nada de ella.
  useEffect(() => olvidarTodo(), []);
  const [estado, enviar, enviando] = useActionState(iniciarSesionAccion, {
    error: null,
    usuario: "",
  });
  return { estado, enviar, enviando };
}

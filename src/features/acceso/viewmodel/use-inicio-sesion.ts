"use client";

import { useActionState } from "react";

import { iniciarSesionAccion } from "../actions/sesion.actions";

export function useInicioSesion() {
  const [estado, enviar, enviando] = useActionState(iniciarSesionAccion, {
    error: null,
    usuario: "",
  });
  return { estado, enviar, enviando };
}

"use server";

import { redirect } from "next/navigation";

import { registrarError } from "@/core/errors/registro";

import { esquemaCredenciales } from "../model/esquemas";
import type { EstadoInicioSesion } from "../model/panel";
import { cerrarSesion, iniciarSesion } from "../model/sesion.service";

// El mismo mensaje para usuario inexistente, contraseña mala, acceso inactivo o
// bloqueado: no revela cuál fue el caso.
const ERROR_CREDENCIALES =
  "Usuario o contraseña incorrectos. Después de varios intentos fallidos hay que esperar 15 minutos.";
const ERROR_SERVIDOR = "No se pudo iniciar sesión. Revisa tu conexión e intenta de nuevo.";

export async function iniciarSesionAccion(
  _previo: EstadoInicioSesion,
  formulario: FormData,
): Promise<EstadoInicioSesion> {
  const usuario = String(formulario.get("usuario") ?? "").slice(0, 32);
  const entrada = esquemaCredenciales.safeParse({
    usuario: formulario.get("usuario"),
    clave: formulario.get("clave"),
  });
  if (!entrada.success) return { error: ERROR_CREDENCIALES, usuario };

  let destino: string | null;
  try {
    destino = await iniciarSesion(entrada.data);
  } catch (error) {
    registrarError("Fallo al iniciar sesión:", error);
    return { error: ERROR_SERVIDOR, usuario };
  }

  if (!destino) return { error: ERROR_CREDENCIALES, usuario };
  redirect(destino); // fuera del try: redirect() funciona lanzando una excepción
}

// No redirige: el navegador recarga la página completa (ver use-cerrar-sesion).
export async function cerrarSesionAccion(): Promise<void> {
  await cerrarSesion();
}

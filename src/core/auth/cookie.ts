import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";

import { obtenerEntorno } from "../config/env";
import { DURACION_SESION_SEGUNDOS, firmarToken, leerToken, type DatosSesion } from "./token";

export const NOMBRE_COOKIE = "pmv_sesion";

const ahora = () => Math.floor(Date.now() / 1000);

// Solo se puede llamar desde una Server Action.
export async function guardarCookieSesion(accesoId: string, version: number): Promise<void> {
  const token = firmarToken(
    { accesoId, version, expira: ahora() + DURACION_SESION_SEGUNDOS },
    obtenerEntorno().SESSION_SECRET,
  );

  (await cookies()).set(NOMBRE_COOKIE, token, {
    httpOnly: true, // el JavaScript de la página no puede leerla
    secure: process.env.NODE_ENV === "production", // solo HTTPS en producción
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_SEGUNDOS,
  });
}

export async function leerCookieSesion(): Promise<DatosSesion | null> {
  // cookies() va primero: marca la lectura como propia de cada petición.
  const token = (await cookies()).get(NOMBRE_COOKIE)?.value;
  if (!token) return null;
  // La caducidad depende de la hora actual: esto solo puede ejecutarse atendiendo
  // una petición real, no al preparar páginas por adelantado.
  await connection();
  return leerToken(token, obtenerEntorno().SESSION_SECRET, ahora());
}

// Solo se puede llamar desde una Server Action.
export async function borrarCookieSesion(): Promise<void> {
  (await cookies()).delete(NOMBRE_COOKIE);
}

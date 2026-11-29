import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { generarClave, hashearClave, verificarClave } from "@/core/auth/clave";
import { borrarCookieSesion, guardarCookieSesion, leerCookieSesion } from "@/core/auth/cookie";
import { registrarError } from "@/core/errors/registro";

import * as repositorio from "./acceso.repository";
import { MAX_INTENTOS, MINUTOS_BLOQUEO } from "./bloqueo";
import type { Credenciales } from "./esquemas";
import type { Rol } from "./rol";
import { rutaInicio, type Sesion } from "./sesion";

// Se consulta la base en cada petición (cache() solo evita repetir la consulta
// dentro de la misma petición). Por eso desactivar un acceso surte efecto de inmediato.
export const obtenerSesion = cache(async (): Promise<Sesion | null> => {
  const datos = await leerCookieSesion();
  if (!datos) return null;

  const acceso = await repositorio.buscarParaSesion(datos.accesoId);
  if (!acceso || !acceso.activo || acceso.versionSesion !== datos.version) return null;

  const base = { accesoId: acceso.id, usuario: acceso.usuario };
  if (acceso.rol === "equipo") return { ...base, rol: "equipo" };

  if (!acceso.negocioId || !acceso.negocioCodigo) return null;
  return {
    ...base,
    rol: "encargado",
    negocio: { id: acceso.negocioId, codigo: acceso.negocioCodigo },
  };
});

export async function exigirSesion(): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/");
  return sesion;
}

// Quien tiene otro rol se envía a su propia página.
export async function exigirRol<R extends Rol>(rol: R): Promise<Extract<Sesion, { rol: R }>> {
  const sesion = await exigirSesion();
  if (sesion.rol !== rol) redirect(rutaInicio(sesion.rol));
  return sesion as Extract<Sesion, { rol: R }>;
}

// Hash de relleno: verificarlo cuando el usuario no existe iguala el tiempo de
// respuesta y evita descubrir qué usuarios existen.
let relleno: Promise<string> | undefined;

// Devuelve la ruta de destino, o null sin decir cuál fue el motivo.
export async function iniciarSesion({ usuario, clave }: Credenciales): Promise<string | null> {
  const acceso = await repositorio.reservarIntento(usuario, MAX_INTENTOS, MINUTOS_BLOQUEO);

  if (!acceso) {
    await verificarClave(clave, await (relleno ??= hashearClave(generarClave())));
    return null;
  }
  if (!(await verificarClave(clave, acceso.hashClave))) return null;
  if (!(await repositorio.reiniciarIntentos(acceso.id, acceso.versionSesion))) return null;

  await guardarCookieSesion(acceso.id, acceso.versionSesion);
  return rutaInicio(acceso.rol);
}

// Cierra las sesiones de este usuario en todos sus dispositivos. Si la base falla,
// la cookie de este navegador se borra igual; una copia en otro lugar seguiría
// sirviendo hasta que caduque.
export async function cerrarSesion(): Promise<void> {
  try {
    const sesion = await obtenerSesion();
    if (sesion) await repositorio.cerrarSesiones(sesion.accesoId);
  } catch (error) {
    registrarError("No se pudieron invalidar las sesiones al salir:", error);
  }
  await borrarCookieSesion();
}

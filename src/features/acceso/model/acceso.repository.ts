import "server-only";

import { and, asc, eq, isNull, lte, or, sql } from "drizzle-orm";

import { obtenerDb } from "@/core/db/client";
import { accesos, negocios } from "@/core/db/schema";

import type { Rol } from "./rol";

export async function buscarParaSesion(accesoId: string) {
  const [fila] = await obtenerDb()
    .select({
      id: accesos.id,
      usuario: accesos.usuario,
      rol: accesos.rol,
      activo: accesos.activo,
      versionSesion: accesos.versionSesion,
      negocioId: negocios.id,
      negocioCodigo: negocios.codigo,
    })
    .from(accesos)
    .leftJoin(negocios, eq(accesos.negocioId, negocios.id))
    .where(eq(accesos.id, accesoId));
  return fila ?? null;
}

// Cuenta el intento ANTES de verificar la contraseña, en una sola instrucción: así
// varios intentos simultáneos no pueden saltarse el límite (no hay transacciones).
// Devuelve null si el usuario no existe, está inactivo o está bloqueado.
export async function reservarIntento(usuario: string, maximo: number, minutos: number) {
  // Si había un bloqueo (ya vencido, por el WHERE), la cuenta empieza de nuevo.
  const intentos = sql`CASE WHEN ${accesos.bloqueadoHasta} IS NULL THEN ${accesos.intentosFallidos} + 1 ELSE 1 END`;

  const [fila] = await obtenerDb()
    .update(accesos)
    .set({
      intentosFallidos: intentos,
      bloqueadoHasta: sql`CASE WHEN ${intentos} >= ${maximo}::int THEN now() + make_interval(mins => ${minutos}::int) END`,
    })
    .where(
      and(
        eq(accesos.usuario, usuario),
        eq(accesos.activo, true),
        or(isNull(accesos.bloqueadoHasta), lte(accesos.bloqueadoHasta, sql`now()`)),
      ),
    )
    .returning({
      id: accesos.id,
      rol: accesos.rol,
      hashClave: accesos.hashClave,
      versionSesion: accesos.versionSesion,
    });
  return fila ?? null;
}

// Tras acertar. Devuelve false si el acceso cambió mientras se verificaba.
export async function reiniciarIntentos(accesoId: string, version: number): Promise<boolean> {
  const filas = await obtenerDb()
    .update(accesos)
    .set({ intentosFallidos: 0, bloqueadoHasta: null })
    .where(
      and(eq(accesos.id, accesoId), eq(accesos.versionSesion, version), eq(accesos.activo, true)),
    )
    .returning({ id: accesos.id });
  return filas.length > 0;
}

// Al subir la versión, las cookies anteriores dejan de valer.
export async function cerrarSesiones(accesoId: string): Promise<void> {
  await obtenerDb()
    .update(accesos)
    .set({ versionSesion: sql`${accesos.versionSesion} + 1` })
    .where(eq(accesos.id, accesoId));
}

export async function listarNegocios() {
  return obtenerDb()
    .select({ id: negocios.id, codigo: negocios.codigo, esDemo: negocios.esDemo })
    .from(negocios)
    .orderBy(asc(negocios.codigo));
}

export async function listarAccesos() {
  return obtenerDb()
    .select({
      id: accesos.id,
      usuario: accesos.usuario,
      negocioId: accesos.negocioId,
      activo: accesos.activo,
      bloqueado: sql<boolean>`coalesce(${accesos.bloqueadoHasta} > now(), false)`,
    })
    .from(accesos)
    .orderBy(asc(accesos.usuario));
}

// Devuelve false si el usuario ya existía.
export async function insertarAcceso(datos: {
  rol: Rol;
  negocioId: string | null;
  usuario: string;
  hashClave: string;
}): Promise<boolean> {
  const filas = await obtenerDb()
    .insert(accesos)
    .values(datos)
    .onConflictDoNothing({ target: accesos.usuario })
    .returning({ id: accesos.id });
  return filas.length > 0;
}

// Cambia la contraseña, cierra las sesiones y quita el bloqueo.
export async function guardarClave(accesoId: string, hashClave: string) {
  const [fila] = await obtenerDb()
    .update(accesos)
    .set({
      hashClave,
      versionSesion: sql`${accesos.versionSesion} + 1`,
      intentosFallidos: 0,
      bloqueadoHasta: null,
    })
    .where(eq(accesos.id, accesoId))
    .returning({ usuario: accesos.usuario });
  return fila ?? null;
}

// Activar o desactivar también cierra las sesiones y quita el bloqueo.
export async function guardarActivo(accesoId: string, activo: boolean): Promise<boolean> {
  const filas = await obtenerDb()
    .update(accesos)
    .set({
      activo,
      versionSesion: sql`${accesos.versionSesion} + 1`,
      intentosFallidos: 0,
      bloqueadoHasta: null,
    })
    .where(eq(accesos.id, accesoId))
    .returning({ id: accesos.id });
  return filas.length > 0;
}

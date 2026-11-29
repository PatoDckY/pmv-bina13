import "server-only";

import { generarClave, hashearClave } from "@/core/auth/clave";
import { ErrorDeUso, ErrorPermiso } from "@/core/errors/errores";

import * as repositorio from "./acceso.repository";
import type { Credencial, GrupoDeAccesos } from "./panel";
import type { Sesion } from "./sesion";
import { siguienteUsuario } from "./usuario";

// Segunda barrera: aunque una acción olvidara comprobar el rol, el servicio lo exige.
function exigirEquipo(actor: Sesion): void {
  if (actor.rol !== "equipo") throw new ErrorPermiso();
}

function impedirPropio(actor: Sesion, accesoId: string): void {
  if (actor.accesoId === accesoId) {
    throw new ErrorDeUso(
      "No puedes cambiar tu propio acceso desde el panel. Usa otro usuario del equipo o el script.",
    );
  }
}

export async function obtenerPanel(actor: Sesion): Promise<GrupoDeAccesos[]> {
  exigirEquipo(actor);
  const [negocios, accesos] = await Promise.all([
    repositorio.listarNegocios(),
    repositorio.listarAccesos(),
  ]);

  const delGrupo = (negocioId: string | null) =>
    accesos
      .filter((a) => a.negocioId === negocioId)
      .map((a) => ({
        id: a.id,
        usuario: a.usuario,
        activo: a.activo,
        bloqueado: a.bloqueado,
        esPropio: a.id === actor.accesoId,
      }));

  return [
    ...negocios.map((negocio) => ({ negocio, accesos: delGrupo(negocio.id) })),
    { negocio: null, accesos: delGrupo(null) },
  ];
}

export async function crearAccesoEncargado(actor: Sesion, negocioId: string): Promise<Credencial> {
  exigirEquipo(actor);
  const negocio = (await repositorio.listarNegocios()).find((n) => n.id === negocioId);
  if (!negocio) throw new ErrorDeUso("Ese negocio no existe.");

  const clave = generarClave();
  const hashClave = await hashearClave(clave);

  // Si dos personas crean a la vez, el usuario repetido se detecta y se reintenta.
  for (let intento = 0; intento < 3; intento++) {
    const existentes = (await repositorio.listarAccesos()).map((a) => a.usuario);
    const usuario = siguienteUsuario(negocio.codigo, existentes);
    const creado = await repositorio.insertarAcceso({
      rol: "encargado",
      negocioId: negocio.id,
      usuario,
      hashClave,
    });
    if (creado) return { usuario, clave };
  }
  throw new ErrorDeUso("No se pudo crear el acceso. Intenta de nuevo.");
}

export async function restablecerClave(actor: Sesion, accesoId: string): Promise<Credencial> {
  exigirEquipo(actor);
  impedirPropio(actor, accesoId);

  const clave = generarClave();
  const acceso = await repositorio.guardarClave(accesoId, await hashearClave(clave));
  if (!acceso) throw new ErrorDeUso("Ese acceso no existe.");
  return { usuario: acceso.usuario, clave };
}

export async function cambiarEstadoAcceso(
  actor: Sesion,
  accesoId: string,
  activo: boolean,
): Promise<void> {
  exigirEquipo(actor);
  impedirPropio(actor, accesoId);

  if (!(await repositorio.guardarActivo(accesoId, activo))) {
    throw new ErrorDeUso("Ese acceso no existe.");
  }
}

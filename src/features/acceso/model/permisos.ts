import { ErrorPermiso } from "../../../core/errors/errores";
import type { Sesion, SesionEncargado, SesionEquipo } from "./sesion";

// Segunda barrera: aunque una acción olvidara comprobar el rol, el servicio lo exige.
export function exigirEquipo(actor: Sesion): asserts actor is SesionEquipo {
  if (actor.rol !== "equipo") throw new ErrorPermiso();
}

export function exigirEncargado(actor: Sesion): asserts actor is SesionEncargado {
  if (actor.rol !== "encargado") throw new ErrorPermiso();
}

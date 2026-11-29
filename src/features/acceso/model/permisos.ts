import { ErrorPermiso } from "../../../core/errors/errores";
import type { Sesion, SesionEquipo } from "./sesion";

// Segunda barrera: aunque una acción olvidara comprobar el rol, el servicio lo exige.
export function exigirEquipo(actor: Sesion): asserts actor is SesionEquipo {
  if (actor.rol !== "equipo") throw new ErrorPermiso();
}

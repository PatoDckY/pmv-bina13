import type { CodigoNegocio } from "../../jornadas/model/negocio";
import type { Rol } from "./rol";

// Se arma en el servidor con los datos de la base; nunca con datos del navegador.
export type SesionEquipo = { accesoId: string; usuario: string; rol: "equipo" };
export type SesionEncargado = {
  accesoId: string;
  usuario: string;
  rol: "encargado";
  negocio: { id: string; codigo: CodigoNegocio };
};
export type Sesion = SesionEquipo | SesionEncargado;

export function rutaInicio(rol: Rol): "/equipo" | "/encargado" {
  return rol === "equipo" ? "/equipo" : "/encargado";
}

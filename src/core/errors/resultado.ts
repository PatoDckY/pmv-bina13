// Respuesta de las Server Actions que no devuelven datos.
import { ErrorDeUso } from "./errores";
import { registrarError } from "./registro";

export type Fallo = { ok: false; error: string };
export type Resultado = { ok: true } | Fallo;

export const SOLICITUD_INVALIDA: Fallo = { ok: false, error: "La solicitud no es válida." };

// Solo los errores esperados muestran su mensaje; el resto se anota sin datos sensibles.
export function aFallo(contexto: string, error: unknown): Fallo {
  if (error instanceof ErrorDeUso) return { ok: false, error: error.message };
  registrarError(contexto, error);
  return { ok: false, error: "No se pudo completar. Intenta de nuevo." };
}

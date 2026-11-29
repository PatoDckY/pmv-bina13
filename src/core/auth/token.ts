// Firma y lectura del contenido de la cookie de sesión (HMAC-SHA256).
// El contenido no va cifrado: solo lleva un identificador, una versión y la caducidad.
import { createHmac, timingSafeEqual } from "node:crypto";

export const DURACION_SESION_SEGUNDOS = 8 * 60 * 60;

export type DatosSesion = {
  accesoId: string;
  version: number;
  expira: number; // segundos desde 1970
};

const firmar = (contenido: string, secreto: string) =>
  createHmac("sha256", secreto).update(contenido).digest("base64url");

export function firmarToken(datos: DatosSesion, secreto: string): string {
  const contenido = Buffer.from(JSON.stringify(datos)).toString("base64url");
  return `${contenido}.${firmar(contenido, secreto)}`;
}

// Devuelve null si el token está alterado, firmado con otro secreto o caducado.
export function leerToken(token: string, secreto: string, ahora: number): DatosSesion | null {
  const [contenido, firma, ...resto] = token.split(".");
  if (!contenido || !firma || resto.length > 0) return null;

  const recibida = Buffer.from(firma);
  const esperada = Buffer.from(firmar(contenido, secreto));
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;

  try {
    const datos: unknown = JSON.parse(Buffer.from(contenido, "base64url").toString("utf8"));
    if (typeof datos !== "object" || datos === null) return null;

    const { accesoId, version, expira } = datos as Record<string, unknown>;
    if (typeof accesoId !== "string" || typeof version !== "number" || typeof expira !== "number") {
      return null;
    }
    return expira > ahora ? { accesoId, version, expira } : null;
  } catch {
    return null;
  }
}

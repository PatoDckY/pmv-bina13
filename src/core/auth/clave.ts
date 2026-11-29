// Contraseñas con scrypt. Sin "server-only" ni alias "@/": este archivo también lo
// ejecuta scripts/semilla.mts fuera de Next.js. Usa node:crypto, así que no puede
// llegar al navegador.
import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

// Costo de scrypt (usa unos 32 MB por cálculo). Se guarda junto a cada hash, así
// que se puede subir después sin invalidar las contraseñas existentes.
const N = 2 ** 15;
const R = 8;
const P = 3;
const LARGO = 64;
const MEMORIA_MAXIMA = 64 * 1024 * 1024;

// Sin i, l, o, 0 ni 1, que se confunden al copiarlos a mano.
const ALFABETO = "abcdefghjkmnpqrstuvwxyz23456789";

function derivar(clave: string, sal: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolver, rechazar) => {
    scrypt(clave, sal, LARGO, { N: n, r, p, maxmem: MEMORIA_MAXIMA }, (error, derivada) =>
      error ? rechazar(error) : resolver(derivada),
    );
  });
}

// 16 caracteres al azar en 4 grupos: unos 79 bits.
export function generarClave(): string {
  const grupo = () =>
    Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join("");
  return [grupo(), grupo(), grupo(), grupo()].join("-");
}

export async function hashearClave(clave: string): Promise<string> {
  const sal = randomBytes(16);
  const derivada = await derivar(clave, sal, N, R, P);
  return ["scrypt", N, R, P, sal.toString("base64url"), derivada.toString("base64url")].join("$");
}

export async function verificarClave(clave: string, guardado: string): Promise<boolean> {
  const [esquema, n, r, p, sal, hash, ...resto] = guardado.split("$");
  if (esquema !== "scrypt" || !sal || !hash || resto.length > 0) return false;

  const esperado = Buffer.from(hash, "base64url");
  if (esperado.length !== LARGO) return false;

  try {
    const derivada = await derivar(clave, Buffer.from(sal, "base64url"), Number(n), Number(r), Number(p));
    return timingSafeEqual(derivada, esperado);
  } catch {
    // Parámetros dañados o que exceden la memoria permitida.
    return false;
  }
}

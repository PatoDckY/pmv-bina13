// Sin alias "@/": este archivo también lo usa scripts/semilla.mts.
// Los usuarios son códigos generados (equipo-01, neg-a-01): sin nombres ni teléfonos.

// La misma regla está en la base (accesos_usuario_valido).
export const PATRON_USUARIO = /^[a-z0-9-]{3,32}$/;

export const PREFIJO_EQUIPO = "equipo";

// Devuelve "<prefijo>-NN" con el número siguiente al mayor ya usado.
export function siguienteUsuario(prefijo: string, existentes: readonly string[]): string {
  const base = `${prefijo.toLowerCase()}-`;
  const numeros = existentes
    .filter((usuario) => usuario.startsWith(base))
    .map((usuario) => usuario.slice(base.length))
    .filter((resto) => /^\d+$/.test(resto))
    .map(Number);
  const siguiente = Math.max(0, ...numeros) + 1;
  return base + String(siguiente).padStart(2, "0");
}

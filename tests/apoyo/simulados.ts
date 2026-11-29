// Dobles de prueba: base de datos en memoria, cookies y redirecciones de Next.js.
// El comportamiento del SQL real se prueba aparte (tests/db).
import type { CodigoNegocio } from "@/features/jornadas/model/negocio";
import type { Rol } from "@/features/acceso/model/rol";

export const NEG_A = "11111111-1111-4111-8111-111111111111";
export const NEG_B = "22222222-2222-4222-8222-222222222222";

export type FilaAcceso = {
  id: string;
  usuario: string;
  rol: Rol;
  negocioId: string | null;
  hashClave: string;
  activo: boolean;
  versionSesion: number;
  intentosFallidos: number;
  bloqueadoHasta: number | null;
};

const NEGOCIOS: { id: string; codigo: CodigoNegocio; esDemo: boolean }[] = [
  { id: NEG_A, codigo: "NEG-A", esDemo: false },
  { id: NEG_B, codigo: "NEG-B", esDemo: false },
];

export const base = { accesos: [] as FilaAcceso[] };
export const galletas = new Map<string, string>();

const buscar = (id: string) => base.accesos.find((a) => a.id === id);

export const repositorioSimulado = {
  async buscarParaSesion(id: string) {
    const a = buscar(id);
    if (!a) return null;
    const negocio = NEGOCIOS.find((n) => n.id === a.negocioId);
    return { ...a, negocioId: negocio?.id ?? null, negocioCodigo: negocio?.codigo ?? null };
  },
  async reservarIntento(usuario: string, maximo: number, minutos: number) {
    const a = base.accesos.find((x) => x.usuario === usuario);
    if (!a || !a.activo || (a.bloqueadoHasta !== null && a.bloqueadoHasta > Date.now())) {
      return null;
    }
    a.intentosFallidos = a.bloqueadoHasta === null ? a.intentosFallidos + 1 : 1;
    a.bloqueadoHasta =
      a.intentosFallidos >= maximo ? Date.now() + minutos * 60_000 : null;
    return { ...a };
  },
  async reiniciarIntentos(id: string, version: number) {
    const a = buscar(id);
    if (!a || !a.activo || a.versionSesion !== version) return false;
    Object.assign(a, { intentosFallidos: 0, bloqueadoHasta: null });
    return true;
  },
  async cerrarSesiones(id: string) {
    const a = buscar(id);
    if (a) a.versionSesion++;
  },
  async listarNegocios() {
    return NEGOCIOS;
  },
  async listarAccesos() {
    return base.accesos.map((a) => ({ ...a, bloqueado: (a.bloqueadoHasta ?? 0) > Date.now() }));
  },
  async insertarAcceso(datos: Pick<FilaAcceso, "rol" | "negocioId" | "usuario" | "hashClave">) {
    if (base.accesos.some((a) => a.usuario === datos.usuario)) return false;
    base.accesos.push(nuevaFila({ ...datos, id: crypto.randomUUID() }));
    return true;
  },
  async guardarClave(id: string, hashClave: string) {
    const a = buscar(id);
    if (!a) return null;
    Object.assign(a, { hashClave, intentosFallidos: 0, bloqueadoHasta: null });
    a.versionSesion++;
    return { usuario: a.usuario };
  },
  async guardarActivo(id: string, activo: boolean) {
    const a = buscar(id);
    if (!a) return false;
    Object.assign(a, { activo, intentosFallidos: 0, bloqueadoHasta: null });
    a.versionSesion++;
    return true;
  },
};

export function nuevaFila(
  datos: Pick<FilaAcceso, "id" | "usuario" | "rol" | "negocioId" | "hashClave">,
): FilaAcceso {
  return { ...datos, activo: true, versionSesion: 1, intentosFallidos: 0, bloqueadoHasta: null };
}

export const cookiesSimuladas = {
  get: (nombre: string) =>
    galletas.has(nombre) ? { name: nombre, value: galletas.get(nombre)! } : undefined,
  set: (nombre: string, valor: string) => void galletas.set(nombre, valor),
  delete: (nombre: string) => void galletas.delete(nombre),
};

// Igual que Next.js, redirect() interrumpe lanzando una excepción.
export class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(`redirect ${destino}`);
  }
}

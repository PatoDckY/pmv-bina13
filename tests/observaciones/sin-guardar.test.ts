import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCerrarSesion } from "@/features/acceso/viewmodel/use-cerrar-sesion";
import { useInicioSesion } from "@/features/acceso/viewmodel/use-inicio-sesion";
import { leerSinGuardar, olvidarTodo, recordar, useSinGuardar } from "@/shared/lib/sin-guardar";

// Sustituto mínimo de React: los efectos se ejecutan a mano.
const efectos = vi.hoisted(() => [] as (() => void)[]);
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (efecto: () => void) => efectos.push(efecto),
  useCallback: (funcion: unknown) => funcion,
  useActionState: () => [{ error: null, usuario: "" }, () => {}, false],
  useSyncExternalStore: (_: unknown, leer: () => unknown) => leer(),
}));
vi.mock("@/features/acceso/actions/sesion.actions", () => ({
  cerrarSesionAccion: vi.fn(),
  iniciarSesionAccion: vi.fn(),
}));

let alSalir: Set<string>;
let recargas: { destino: string; pendiente: unknown; aviso: boolean }[];

beforeEach(() => {
  efectos.length = 0;
  alSalir = new Set();
  recargas = [];
  vi.stubGlobal("window", {
    addEventListener: (tipo: string) => alSalir.add(tipo),
    removeEventListener: (tipo: string) => alSalir.delete(tipo),
    location: {
      replace: (destino: string) =>
        recargas.push({
          destino,
          pendiente: leerSinGuardar("observacion:j"),
          aviso: alSalir.has("beforeunload"),
        }),
    },
  });
});
afterEach(() => {
  olvidarTodo();
  vi.unstubAllGlobals();
});

describe("lo escrito sin guardar", () => {
  it("se conserva al volver a abrir la misma página y no pasa a otra", () => {
    useSinGuardar<string>("observacion:j")[1]("a medias");

    // Otra llamada al hook equivale a montar la página de nuevo.
    expect(useSinGuardar("observacion:j")[0]).toBe("a medias");
    expect(useSinGuardar("observacion:otra")[0]).toBeNull();
  });

  it("admite cambios a partir del valor anterior", () => {
    recordar("observacion:j", "a");
    useSinGuardar<string>("observacion:j")[1]((previo) => `${previo}b`);

    expect(leerSinGuardar("observacion:j")).toBe("ab");
  });

  it("avisa antes de recargar o cerrar solo mientras haya algo pendiente", () => {
    expect(alSalir.size).toBe(0);
    recordar("observacion:j", "x");
    recordar("correccion:j", "y");
    recordar("observacion:j", null);
    expect(alSalir.has("beforeunload")).toBe(true);

    recordar("correccion:j", null);

    expect(alSalir.size).toBe(0);
  });

  it("al cerrar sesión se borra antes de recargar, sin preguntar", async () => {
    recordar("observacion:j", "privado");

    await useCerrarSesion().cerrar();

    expect(recargas).toEqual([{ destino: "/", pendiente: null, aviso: false }]);
  });

  it("también se borra si falla el cierre de sesión", async () => {
    const { cerrarSesionAccion } = await import("@/features/acceso/actions/sesion.actions");
    vi.mocked(cerrarSesionAccion).mockRejectedValueOnce(new Error("red"));
    recordar("observacion:j", "privado");

    await expect(useCerrarSesion().cerrar()).rejects.toThrow("red");

    expect(recargas).toMatchObject([{ pendiente: null }]);
  });

  it("al mostrarse el inicio de sesión no queda nada de la sesión anterior", () => {
    recordar("observacion:j", "privado");

    useInicioSesion();
    efectos.forEach((efecto) => efecto());

    expect(leerSinGuardar("observacion:j")).toBeNull();
    expect(alSalir.size).toBe(0);
  });
});

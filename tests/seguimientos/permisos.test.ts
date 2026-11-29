import { beforeEach, describe, expect, it, vi } from "vitest";

import { hashearClave } from "@/core/auth/clave";
import { ErrorPermiso } from "@/core/errors/errores";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import {
  registrarConsultaAccion,
  registrarSeguimientoAccion,
} from "@/features/seguimientos/actions/seguimiento.actions";
import * as repositorio from "@/features/seguimientos/model/seguimiento.repository";
import * as servicio from "@/features/seguimientos/model/seguimiento.service";

import { base, galletas, NEG_A, nuevaFila, Redireccion } from "../apoyo/simulados";

vi.mock("@/features/acceso/model/acceso.repository", async () => {
  const { repositorioSimulado } = await import("../apoyo/simulados");
  return repositorioSimulado;
});
vi.mock("@/features/seguimientos/model/seguimiento.repository", () => ({
  jornadasPreparadas: vi.fn(),
  pedidosDeJornada: vi.fn(),
  seguimientosDeJornada: vi.fn(),
  buscarEnvio: vi.fn(),
  insertar: vi.fn(),
  registrarConsulta: vi.fn(),
  primeraConsulta: vi.fn(),
}));
vi.mock("next/headers", async () => {
  const { cookiesSimuladas } = await import("../apoyo/simulados");
  return { cookies: async () => cookiesSimuladas };
});
vi.mock("next/navigation", async () => {
  const { Redireccion } = await import("../apoyo/simulados");
  return {
    redirect: (destino: string) => {
      throw new Redireccion(destino);
    },
  };
});
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/core/config/env", () => ({
  obtenerEntorno: () => ({ SESSION_SECRET: "s".repeat(32) }),
}));

const ID = "33333333-3333-4333-8333-333333333333";
const acciones = [() => registrarSeguimientoAccion({}), () => registrarConsultaAccion(ID)];
const sinLlamadas = () => {
  for (const funcion of Object.values(repositorio)) expect(funcion).not.toHaveBeenCalled();
};

beforeEach(async () => {
  vi.clearAllMocks();
  galletas.clear();
  base.accesos = [
    nuevaFila({
      id: ID,
      usuario: "equipo-01",
      rol: "equipo",
      negocioId: null,
      hashClave: await hashearClave("clave-de-prueba"),
    }),
    nuevaFila({
      id: "44444444-4444-4444-8444-444444444444",
      usuario: "neg-a-01",
      rol: "encargado",
      negocioId: NEG_A,
      hashClave: await hashearClave("clave-de-prueba"),
    }),
  ];
});

describe("solo el encargado usa su vista", () => {
  it("sin sesión, las acciones envían al inicio sin tocar la base", async () => {
    for (const accion of acciones) await expect(accion()).rejects.toEqual(new Redireccion("/"));
    sinLlamadas();
  });

  it("el equipo no puede registrar seguimientos ni consultas", async () => {
    await iniciarSesion({ usuario: "equipo-01", clave: "clave-de-prueba" });

    for (const accion of acciones) {
      await expect(accion()).rejects.toEqual(new Redireccion("/equipo"));
    }
    const actor = (await obtenerSesion())!;
    await expect(servicio.obtenerVista(actor)).rejects.toThrow(ErrorPermiso);
    await expect(servicio.registrarSeguimiento(actor, {})).rejects.toThrow(ErrorPermiso);
    await expect(servicio.registrarConsulta(actor, ID)).rejects.toThrow(ErrorPermiso);
    sinLlamadas();
  });

  it("el encargado no usa la revisión del equipo", async () => {
    await iniciarSesion({ usuario: "neg-a-01", clave: "clave-de-prueba" });

    await expect(servicio.revisionDeJornada((await obtenerSesion())!, ID)).rejects.toThrow(
      ErrorPermiso,
    );
    sinLlamadas();
  });

  it("busca la jornada con el negocio de la sesión, no con lo enviado", async () => {
    vi.mocked(repositorio.jornadasPreparadas).mockResolvedValue([]);
    await iniciarSesion({ usuario: "neg-a-01", clave: "clave-de-prueba" });

    const resultado = await registrarConsultaAccion(ID);

    expect(resultado).toMatchObject({ ok: false });
    expect(repositorio.jornadasPreparadas).toHaveBeenCalledWith(NEG_A, expect.any(String));
    expect(repositorio.registrarConsulta).not.toHaveBeenCalled();
  });
});

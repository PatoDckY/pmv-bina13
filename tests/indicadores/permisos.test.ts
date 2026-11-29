import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/(equipo)/equipo/indicadores/csv/route";
import { hashearClave } from "@/core/auth/clave";
import { ErrorPermiso } from "@/core/errors/errores";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import * as repositorio from "@/features/indicadores/model/indicadores.repository";
import * as indicadores from "@/features/indicadores/model/indicadores.service";
import { excluirJornadaAccion } from "@/features/jornadas/actions/jornada.actions";
import * as repositorioJornadas from "@/features/jornadas/model/jornada.repository";
import { excluirJornada } from "@/features/jornadas/model/jornada.service";

import { base, galletas, NEG_A, nuevaFila, Redireccion } from "../apoyo/simulados";

vi.mock("@/features/acceso/model/acceso.repository", async () => {
  const { repositorioSimulado } = await import("../apoyo/simulados");
  return repositorioSimulado;
});
// Solo registran si alguien los llama.
vi.mock("@/features/indicadores/model/indicadores.repository", () => ({
  datosDelPiloto: vi.fn(async () => ({
    jornadas: [],
    exclusiones: [],
    correcciones: [],
    observaciones: [],
    correccionesObservacion: [],
    consultas: [],
    seguimientos: [],
  })),
}));
vi.mock("@/features/jornadas/model/jornada.repository", () => ({
  buscar: vi.fn(),
  buscarExclusion: vi.fn(),
  insertarExclusion: vi.fn(),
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
const sinLlamadas = () => {
  for (const funcion of [
    ...Object.values(repositorio),
    ...Object.values(repositorioJornadas),
  ]) {
    expect(funcion).not.toHaveBeenCalled();
  }
};

const entrar = async (rol: "equipo" | "encargado") => {
  base.accesos = [
    nuevaFila({
      id: ID,
      usuario: "usuario-01",
      rol,
      negocioId: rol === "encargado" ? NEG_A : null,
      hashClave: await hashearClave("clave-de-prueba"),
    }),
  ];
  await iniciarSesion({ usuario: "usuario-01", clave: "clave-de-prueba" });
};

beforeEach(() => {
  vi.clearAllMocks();
  galletas.clear();
  base.accesos = [];
});

describe("el encargado no puede ver indicadores ni excluir", () => {
  beforeEach(() => entrar("encargado"));

  it("la descarga del CSV lo devuelve a su página sin leer datos", async () => {
    await expect(GET()).rejects.toEqual(new Redireccion("/encargado"));
    await expect(excluirJornadaAccion(ID, { motivo: "x" })).rejects.toEqual(
      new Redireccion("/encargado"),
    );
    sinLlamadas();
  });

  it("los servicios también lo rechazan", async () => {
    const actor = (await obtenerSesion())!;

    for (const llamada of [
      () => indicadores.obtenerReporte(actor),
      () => indicadores.generarArchivo(actor),
      () => excluirJornada(actor, ID, { motivo: "x" }),
    ]) {
      await expect(llamada()).rejects.toThrow(ErrorPermiso);
    }
    sinLlamadas();
  });
});

describe("sin sesión", () => {
  it("ni el CSV ni la exclusión llegan a la base", async () => {
    await expect(GET()).rejects.toEqual(new Redireccion("/"));
    await expect(excluirJornadaAccion(ID, { motivo: "x" })).rejects.toEqual(new Redireccion("/"));
    sinLlamadas();
  });
});

describe("el equipo", () => {
  beforeEach(() => entrar("equipo"));

  it("descarga un adjunto que no se guarda en caché", async () => {
    const respuesta = await GET();

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(respuesta.headers.get("content-disposition")).toMatch(
      /^attachment; filename="indicadores-piloto-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    expect(respuesta.headers.get("cache-control")).toBe("private, no-store");
    // La marca UTF-8 va en los bytes del archivo.
    const bytes = new Uint8Array(await respuesta.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  });

  it("si la base falla, no entrega un archivo ni detalles", async () => {
    vi.mocked(repositorio.datosDelPiloto).mockRejectedValueOnce(new Error("secreto interno"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});

    const respuesta = await GET();

    expect(respuesta.status).toBe(500);
    expect(await respuesta.text()).not.toContain("secreto");
  });
});

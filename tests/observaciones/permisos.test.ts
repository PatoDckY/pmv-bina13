import { beforeEach, describe, expect, it, vi } from "vitest";

import { hashearClave } from "@/core/auth/clave";
import { ErrorPermiso } from "@/core/errors/errores";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import {
  corregirObservacionAccion,
  guardarObservacionAccion,
} from "@/features/observaciones/actions/observacion.actions";
import * as repositorio from "@/features/observaciones/model/observacion.repository";
import * as observaciones from "@/features/observaciones/model/observacion.service";

import { base, galletas, NEG_A, nuevaFila, Redireccion } from "../apoyo/simulados";

vi.mock("@/features/acceso/model/acceso.repository", async () => {
  const { repositorioSimulado } = await import("../apoyo/simulados");
  return repositorioSimulado;
});
// Solo registra si alguien lo llama.
vi.mock("@/features/observaciones/model/observacion.repository", () => ({
  estadoDeJornada: vi.fn(),
  buscar: vi.fn(),
  listarCorrecciones: vi.fn(),
  crear: vi.fn(),
  actualizarBorrador: vi.fn(),
  insertarCorreccion: vi.fn(),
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
const acciones = [
  () => guardarObservacionAccion(ID, { valores: {}, version: null, revisar: true }),
  () => corregirObservacionAccion(ID, { valores: {}, numero: 1, motivo: "x" }),
];
const sinLlamadas = () => {
  for (const funcion of Object.values(repositorio)) expect(funcion).not.toHaveBeenCalled();
};

beforeEach(async () => {
  vi.clearAllMocks();
  galletas.clear();
  base.accesos = [
    nuevaFila({
      id: ID,
      usuario: "neg-a-01",
      rol: "encargado",
      negocioId: NEG_A,
      hashClave: await hashearClave("clave-de-prueba"),
    }),
  ];
});

describe("el encargado no ve ni llama las observaciones", () => {
  beforeEach(async () => {
    await iniciarSesion({ usuario: "neg-a-01", clave: "clave-de-prueba" });
  });

  it("ninguna acción llega a la base: se le envía a su página", async () => {
    for (const accion of acciones) {
      await expect(accion()).rejects.toEqual(new Redireccion("/encargado"));
    }
    sinLlamadas();
  });

  it("los servicios también lo rechazan, incluida la lectura", async () => {
    const actor = (await obtenerSesion())!;

    for (const llamada of [
      () => observaciones.obtenerObservacion(actor, ID),
      () => observaciones.guardarObservacion(actor, ID, {}),
      () => observaciones.corregirObservacion(actor, ID, {}),
    ]) {
      await expect(llamada()).rejects.toThrow(ErrorPermiso);
    }
    sinLlamadas();
  });
});

describe("sin sesión", () => {
  it("ninguna acción llega a la base", async () => {
    for (const accion of acciones) {
      await expect(accion()).rejects.toEqual(new Redireccion("/"));
    }
    sinLlamadas();
  });
});

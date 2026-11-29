import { beforeEach, describe, expect, it, vi } from "vitest";

import { hashearClave } from "@/core/auth/clave";
import { ErrorPermiso } from "@/core/errors/errores";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import {
  corregirElegibilidadAccion,
  crearJornadaAccion,
  prepararJornadaAccion,
} from "@/features/jornadas/actions/jornada.actions";
import * as repositorioJornadas from "@/features/jornadas/model/jornada.repository";
import * as jornadas from "@/features/jornadas/model/jornada.service";
import {
  agregarPedidoAccion,
  borrarPedidoAccion,
  editarPedidoAccion,
} from "@/features/pedidos/actions/pedido.actions";
import * as repositorioPedidos from "@/features/pedidos/model/pedido.repository";
import * as pedidos from "@/features/pedidos/model/pedido.service";

import { base, galletas, NEG_A, nuevaFila, Redireccion } from "../apoyo/simulados";

vi.mock("@/features/acceso/model/acceso.repository", async () => {
  const { repositorioSimulado } = await import("../apoyo/simulados");
  return repositorioSimulado;
});
// Los repositorios de captura solo registran si alguien los llama.
vi.mock("@/features/jornadas/model/jornada.repository", () => ({
  listarNegocios: vi.fn(),
  listar: vi.fn(),
  buscar: vi.fn(),
  buscarExistente: vi.fn(),
  insertar: vi.fn(),
  listarCorrecciones: vi.fn(),
  insertarCorreccion: vi.fn(),
  marcarPreparada: vi.fn(),
}));
vi.mock("@/features/pedidos/model/pedido.repository", () => ({
  estadoDeJornada: vi.fn(),
  listar: vi.fn(),
  buscar: vi.fn(),
  insertar: vi.fn(),
  actualizar: vi.fn(),
  borrar: vi.fn(),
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
  () => crearJornadaAccion({}),
  () => corregirElegibilidadAccion(ID, {}),
  () => prepararJornadaAccion(ID),
  () => agregarPedidoAccion(ID, {}),
  () => editarPedidoAccion(ID, ID, {}),
  () => borrarPedidoAccion(ID, ID),
];
const sinLlamadas = () => {
  for (const funcion of [
    ...Object.values(repositorioJornadas),
    ...Object.values(repositorioPedidos),
  ]) {
    expect(funcion).not.toHaveBeenCalled();
  }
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

describe("un encargado no puede capturar", () => {
  beforeEach(async () => {
    await iniciarSesion({ usuario: "neg-a-01", clave: "clave-de-prueba" });
  });

  it("ninguna acción llega a la base: se le envía a su página", async () => {
    for (const accion of acciones) {
      await expect(accion()).rejects.toEqual(new Redireccion("/encargado"));
    }
    sinLlamadas();
  });

  it("los servicios también lo rechazan", async () => {
    const actor = (await obtenerSesion())!;

    for (const llamada of [
      () => jornadas.listarJornadas(actor),
      () => jornadas.datosParaNuevaJornada(actor),
      () => jornadas.obtenerJornada(actor, ID),
      () => jornadas.crearJornada(actor, {}),
      () => jornadas.corregirElegibilidad(actor, ID, {}),
      () => jornadas.prepararJornada(actor, ID),
      () => pedidos.listarPedidos(actor, ID),
      () => pedidos.agregarPedido(actor, ID, {}),
      () => pedidos.editarPedido(actor, ID, ID, {}),
      () => pedidos.borrarPedido(actor, ID, ID),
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

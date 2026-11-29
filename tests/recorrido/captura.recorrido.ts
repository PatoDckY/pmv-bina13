// Recorrido completo con SQL real. Los pasos van en orden y comparten la base.
import { beforeAll, describe, expect, it, vi } from "vitest";

import { VERSION_APP } from "@/core/config/app";
import { cerrarSesion, iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import type { Sesion } from "@/features/acceso/model/sesion";
import {
  corregirElegibilidad,
  crearJornada,
  datosParaNuevaJornada,
  listarJornadas,
  obtenerJornada,
  prepararJornada,
} from "@/features/jornadas/model/jornada.service";
import type { NegocioOpcion } from "@/features/jornadas/model/vista";
import * as repositorioPedidos from "@/features/pedidos/model/pedido.repository";
import {
  agregarPedido,
  borrarPedido,
  editarPedido,
  listarPedidos,
} from "@/features/pedidos/model/pedido.service";

import { galletas } from "../apoyo/simulados";

vi.mock("next/headers", async () => {
  const { cookiesSimuladas } = await import("../apoyo/simulados");
  return { cookies: async () => cookiesSimuladas };
});
vi.mock("next/server", () => ({ connection: async () => {} }));

let actor: Sesion;
let negocios: NegocioOpcion[];
let hoy: string;
let ensayo: string; // jornada elegible que se prepara
let otra: string;

const negocio = (codigo: string) => negocios.find((n) => n.codigo === codigo)!.id;
const jornada = (cambios: Record<string, unknown> = {}) => ({
  negocioId: negocio("NEG-A"),
  fecha: hoy,
  origen: "ensayo",
  opera: true,
  hayPendientes: true,
  decisionPrevista: true,
  motivo: "",
  confirmaPiloto: false,
  ...cambios,
});
const pedido = (cambios: Record<string, string> = {}) => ({
  folio: "A-1",
  cantidad: "3",
  estado: "pendiente",
  actualizado: "2026-01-05T09:30",
  nota: "",
  ...cambios,
});
const crear = async (cambios: Record<string, unknown> = {}) => {
  const alta = await crearJornada(actor, jornada(cambios));
  if (!alta.creada) throw new Error("ya existía");
  return alta.id;
};
const pedidos = (id: string) => listarPedidos(actor, id);
const actualizada = async (id: string) =>
  (await obtenerJornada(actor, id))!.actualizadaTexto;

beforeAll(async () => {
  const destino = await iniciarSesion({
    usuario: "equipo-01",
    clave: process.env.PRUEBA_CLAVE_EQUIPO!,
  });
  expect(destino).toBe("/equipo");
  actor = (await obtenerSesion())!;
  ({ negocios, hoy } = await datosParaNuevaJornada(actor));
});

describe("jornadas", () => {
  it("crea una jornada elegible con la versión de la aplicación", async () => {
    ensayo = await crear();

    await expect(obtenerJornada(actor, ensayo)).resolves.toMatchObject({
      negocio: "NEG-A",
      fecha: hoy,
      origen: "ensayo",
      elegible: true,
      motivo: null,
      preparada: false,
      versionApp: VERSION_APP,
    });
  });

  it("avisa cuál es la jornada que ya existe", async () => {
    await expect(crearJornada(actor, jornada())).resolves.toEqual({
      creada: false,
      existenteId: ensayo,
    });
  });

  it("exige motivo si no es elegible y lo guarda", async () => {
    const datos = { origen: "demo", opera: false };
    await expect(crearJornada(actor, jornada(datos))).rejects.toThrow("motivo");

    otra = await crear({ ...datos, motivo: "No abrió" });
    await expect(obtenerJornada(actor, otra)).resolves.toMatchObject({
      elegible: false,
      motivo: "No abrió",
    });
  });

  it("aplica las reglas de las jornadas piloto", async () => {
    const piloto = { origen: "piloto", negocioId: negocio("NEG-B"), confirmaPiloto: true };

    await expect(crearJornada(actor, jornada({ ...piloto, confirmaPiloto: false }))).rejects.toThrow(
      "no se puede borrar",
    );
    await expect(crearJornada(actor, jornada({ ...piloto, fecha: "2026-01-05" }))).rejects.toThrow(
      "de hoy",
    );
    await expect(
      crearJornada(actor, jornada({ ...piloto, negocioId: negocio("DEMO") })),
    ).rejects.toThrow("DEMO");
    await expect(crear(piloto)).resolves.toBeTypeOf("string");
  });

  it("rechaza una fecha futura y un negocio inexistente", async () => {
    await expect(crearJornada(actor, jornada({ fecha: "2999-01-01" }))).rejects.toThrow("futura");
    await expect(
      crearJornada(actor, jornada({ negocioId: crypto.randomUUID() })),
    ).rejects.toThrow("no existe");
    await expect(listarJornadas(actor)).resolves.toHaveLength(3);
  });

  it("anota correcciones sin tocar el original", async () => {
    await corregirElegibilidad(actor, ensayo, { elegibleCorregido: false, motivo: "Error 1" });
    await corregirElegibilidad(actor, ensayo, { elegibleCorregido: true, motivo: "Error 2" });

    const detalle = (await obtenerJornada(actor, ensayo))!;
    expect(detalle.elegible).toBe(true);
    expect(detalle.correcciones.map((c) => c.motivo)).toEqual(["Error 1", "Error 2"]);
    await expect(
      corregirElegibilidad(actor, crypto.randomUUID(), { elegibleCorregido: true, motivo: "x" }),
    ).rejects.toThrow("no existe");
  });

  it("devuelve null para una jornada inexistente o un identificador inválido", async () => {
    await expect(obtenerJornada(actor, crypto.randomUUID())).resolves.toBeNull();
    await expect(obtenerJornada(actor, "1")).resolves.toBeNull();
  });
});

describe("pedidos antes de preparar", () => {
  it("guarda un pedido completo con su hora de Ciudad de México", async () => {
    await agregarPedido(actor, ensayo, pedido({ folio: "a-1" }));

    await expect(pedidos(ensayo)).resolves.toMatchObject([
      { folio: "A-1", cantidad: 3, estado: "pendiente", actualizadoLocal: "2026-01-05T09:30" },
    ]);
    await expect(actualizada(ensayo)).resolves.toBeNull();
  });

  it("deja vacío lo que falta y exige la nota", async () => {
    const incompleto = { folio: "B-2", cantidad: "", estado: "", actualizado: "" };
    await expect(agregarPedido(actor, ensayo, pedido(incompleto))).rejects.toThrow("nota");

    await agregarPedido(actor, ensayo, pedido({ ...incompleto, nota: "No estaba anotado" }));
    expect((await pedidos(ensayo))[1]).toMatchObject({
      cantidad: null,
      estado: null,
      actualizadoLocal: "",
      nota: "No estaba anotado",
    });
  });

  it("no repite folios ni al agregar ni al editar", async () => {
    await expect(agregarPedido(actor, ensayo, pedido())).rejects.toThrow("ya está");
    const [, segundo] = await pedidos(ensayo);
    await expect(editarPedido(actor, ensayo, segundo.id, pedido())).rejects.toThrow("ya está");
  });

  it("no toca un pedido a través de otra jornada", async () => {
    const [primero] = await pedidos(ensayo);

    await expect(editarPedido(actor, otra, primero.id, pedido())).rejects.toThrow("no existe");
    await expect(borrarPedido(actor, otra, primero.id)).rejects.toThrow("no existe");
    await expect(pedidos(ensayo)).resolves.toHaveLength(2);
  });

  it("permite cambiar el folio y borrar", async () => {
    const [, segundo] = await pedidos(ensayo);
    await editarPedido(actor, ensayo, segundo.id, pedido({ folio: "C-3" }));
    expect((await pedidos(ensayo))[1]).toMatchObject({ folio: "C-3", nota: null });

    await borrarPedido(actor, ensayo, segundo.id);
    await expect(pedidos(ensayo)).resolves.toHaveLength(1);
  });
});

describe("pedidos después de preparar", () => {
  beforeAll(async () => {
    await prepararJornada(actor, ensayo);
  });

  it("no se prepara dos veces", async () => {
    await expect(prepararJornada(actor, ensayo)).rejects.toThrow("ya estaba");
  });

  it("no borra ni cambia folios, tampoco saltándose el servicio", async () => {
    const [primero] = await pedidos(ensayo);

    await expect(borrarPedido(actor, ensayo, primero.id)).rejects.toThrow("preparada");
    await expect(editarPedido(actor, ensayo, primero.id, pedido({ folio: "Z-9" }))).rejects.toThrow(
      "folio no se puede cambiar",
    );
    await expect(repositorioPedidos.borrar(ensayo, primero.id)).resolves.toBe(false);
    await expect(
      repositorioPedidos.actualizar(ensayo, primero.id, {
        folio: "Z-9",
        cantidad: 1,
        estado: "cerrado",
        actualizadoEn: new Date(),
        notaFaltante: null,
      }),
    ).rejects.toThrow();

    expect((await pedidos(ensayo))[0]).toMatchObject({ folio: "A-1", cantidad: 3 });
    // Y el lote no dejó la jornada marcada como actualizada.
    await expect(actualizada(ensayo)).resolves.toBeNull();
  });

  it("un folio repetido no marca la jornada como actualizada", async () => {
    await expect(agregarPedido(actor, ensayo, pedido())).rejects.toThrow("ya está");
    await expect(actualizada(ensayo)).resolves.toBeNull();
  });

  it("al agregar un pedido actualiza actualizada_en", async () => {
    await agregarPedido(actor, ensayo, pedido({ folio: "D-4" }));

    await expect(actualizada(ensayo)).resolves.not.toBeNull();
    await expect(pedidos(ensayo)).resolves.toHaveLength(2);
  });

  it("permite cambiar cantidad, estado, hora y nota", async () => {
    const [primero] = await pedidos(ensayo);
    await editarPedido(
      actor,
      ensayo,
      primero.id,
      pedido({ cantidad: "", estado: "cerrado", actualizado: "2026-01-06T18:00", nota: "Sin cifra" }),
    );

    expect((await pedidos(ensayo))[0]).toMatchObject({
      folio: "A-1",
      cantidad: null,
      estado: "cerrado",
      nota: "Sin cifra",
      actualizadoLocal: "2026-01-06T18:00",
    });
  });
});

describe("acceso con SQL real", () => {
  it("bloquea tras 5 intentos fallidos", async () => {
    await cerrarSesion();
    expect(galletas.size).toBe(0);
    const clave = process.env.PRUEBA_CLAVE_EQUIPO!;

    for (let i = 0; i < 5; i++) {
      await expect(iniciarSesion({ usuario: "equipo-01", clave: "mala" })).resolves.toBeNull();
    }
    await expect(iniciarSesion({ usuario: "equipo-01", clave })).resolves.toBeNull();
  });
});

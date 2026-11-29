// Recorrido del encargado con SQL real. Los pasos van en orden y comparten la base.
// Usa fechas reales: "hoy" solo se simula para probar el cambio de día.
import { eq, sql } from "drizzle-orm";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { VERSION_APP } from "@/core/config/app";
import { obtenerDb } from "@/core/db/client";
import { accesos, eventos, negocios, pedidos, seguimientos } from "@/core/db/schema";
import { crearAccesoEncargado } from "@/features/acceso/model/acceso.service";
import type { Sesion, SesionEncargado } from "@/features/acceso/model/sesion";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import { crearJornada, prepararJornada } from "@/features/jornadas/model/jornada.service";
import { agregarPedido, editarPedido, listarPedidos } from "@/features/pedidos/model/pedido.service";
import {
  registrarConsultaAccion,
  registrarSeguimientoAccion,
} from "@/features/seguimientos/actions/seguimiento.actions";
import {
  obtenerVista,
  registrarConsulta,
  registrarSeguimiento,
  revisionDeJornada,
} from "@/features/seguimientos/model/seguimiento.service";
import { fechaEnMexico, localAInstante } from "@/shared/lib/fecha";
import { nuevoId } from "@/shared/lib/id";

import { galletas } from "../apoyo/simulados";

vi.mock("next/headers", async () => {
  const { cookiesSimuladas } = await import("../apoyo/simulados");
  return { cookies: async () => cookiesSimuladas };
});
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const HOY = fechaEnMexico(new Date());
let equipo: Sesion;
let a: SesionEncargado;
let b: SesionEncargado;
let claveB: string;
let ids: Record<string, string>; // código de negocio → id
let ensayo: string;
let jornadaB: string;

const crear = async (negocio: string, origen: string) => {
  const alta = await crearJornada(equipo, {
    negocioId: ids[negocio],
    fecha: HOY,
    origen,
    opera: true,
    hayPendientes: true,
    decisionPrevista: true,
    motivo: "",
    confirmaPiloto: false,
  });
  if (!alta.creada) throw new Error("ya existía");
  return alta.id;
};
const agregar = (jornada: string, folio: string, estado: string, nota = "") =>
  agregarPedido(equipo, jornada, {
    folio,
    cantidad: "2",
    estado,
    actualizado: nota ? "" : `${HOY}T00:00`,
    nota,
  });
const idPedido = async (jornada: string, folio: string) =>
  (await listarPedidos(equipo, jornada)).find((p) => p.folio === folio)!.id;
const envio = async (folio: string, cambios: Record<string, unknown> = {}) => ({
  id: nuevoId(),
  jornadaId: ensayo,
  pedidoId: await idPedido(ensayo, folio),
  accion: "Llamar para confirmar",
  responsable: "mostrador",
  ...cambios,
});
const cuantos = async (tabla: typeof seguimientos | typeof eventos) =>
  (await obtenerDb().select({ n: sql<number>`count(*)::int` }).from(tabla))[0].n;

beforeAll(async () => {
  await iniciarSesion({ usuario: "equipo-01", clave: process.env.PRUEBA_CLAVE_EQUIPO! });
  equipo = (await obtenerSesion())!;
  ids = Object.fromEntries(
    (await obtenerDb().select().from(negocios)).map((n) => [n.codigo, n.id]),
  );

  const encargado = async (codigo: "NEG-A" | "NEG-B") => {
    const credencial = await crearAccesoEncargado(equipo, ids[codigo]);
    const [fila] = await obtenerDb()
      .select()
      .from(accesos)
      .where(eq(accesos.usuario, credencial.usuario));
    const actor: SesionEncargado = {
      accesoId: fila.id,
      usuario: fila.usuario,
      rol: "encargado",
      negocio: { id: ids[codigo], codigo },
    };
    return { actor, credencial };
  };
  a = (await encargado("NEG-A")).actor;
  const datosB = await encargado("NEG-B");
  b = datosB.actor;
  claveB = datosB.credencial.clave;
});

afterEach(() => vi.useRealTimers());

describe("qué jornada se ve", () => {
  it("sin jornada preparada no muestra nada ni admite consulta o seguimiento", async () => {
    ensayo = await crear("NEG-A", "ensayo");
    await agregar(ensayo, "E-PEND", "pendiente");
    await agregar(ensayo, "E-CONF", "sin_confirmar");
    await agregar(ensayo, "E-CERR", "cerrado");
    await agregar(ensayo, "E-SIN", "", "NOTA-PRIVADA");

    await expect(obtenerVista(a)).resolves.toMatchObject({ jornada: null });
    await expect(registrarConsulta(a, ensayo)).rejects.toThrow("ya no es la de hoy");
    await expect(registrarSeguimiento(a, await envio("E-PEND"))).rejects.toThrow(
      "ya no es la de hoy",
    );
    expect([await cuantos(seguimientos), await cuantos(eventos)]).toEqual([0, 0]);
  });

  it("prefiere ensayo sobre demo", async () => {
    const demo = await crear("NEG-A", "demo");
    await agregar(demo, "DEMO-1", "pendiente");
    await prepararJornada(equipo, demo);
    await expect(obtenerVista(a)).resolves.toMatchObject({ jornada: { id: demo } });

    await prepararJornada(equipo, ensayo);

    await expect(obtenerVista(a)).resolves.toMatchObject({
      negocio: "NEG-A",
      jornada: { id: ensayo, origen: "ensayo" },
    });
    await expect(registrarConsulta(a, demo)).rejects.toThrow("ya no es la de hoy");
  });

  it("muestra abiertos, aparta los sin estado y no envía notas", async () => {
    const { jornada } = await obtenerVista(a);
    const folios = (lista: { folio: string }[]) => lista.map((p) => p.folio);

    expect(folios(jornada!.porSeguir)).toEqual(expect.arrayContaining(["E-CONF", "E-PEND"]));
    expect(folios(jornada!.porSeguir)).not.toContain("E-CERR");
    expect(folios(jornada!.sinEstado)).toContain("E-SIN");
    expect(JSON.stringify(jornada)).not.toContain("NOTA-PRIVADA");
    expect(JSON.stringify(jornada)).not.toContain("nota");
  });
});

describe("aislamiento entre negocios", () => {
  beforeAll(async () => {
    jornadaB = await crear("NEG-B", "ensayo");
    await agregar(jornadaB, "B-1", "pendiente");
    await prepararJornada(equipo, jornadaB);
  });

  it("cada encargado ve solo lo suyo", async () => {
    const vistaB = JSON.stringify(await obtenerVista(b));

    expect(vistaB).toContain("B-1");
    expect(vistaB).not.toContain("E-PEND");
    expect(JSON.stringify(await obtenerVista(a))).not.toContain("B-1");
  });

  it("llamando directamente a las acciones, B no modifica datos de A", async () => {
    galletas.clear();
    await expect(
      iniciarSesion({ usuario: b.usuario, clave: claveB }),
    ).resolves.toBe("/encargado");
    const pedidoDeA = await envio("E-PEND");
    const antes = [await cuantos(seguimientos), await cuantos(eventos)];

    for (const intento of [
      pedidoDeA,
      { ...pedidoDeA, jornadaId: jornadaB }, // pedido de A con la jornada propia
    ]) {
      await expect(registrarSeguimientoAccion(intento)).resolves.toMatchObject({ ok: false });
    }
    await expect(registrarConsultaAccion(ensayo)).resolves.toMatchObject({ ok: false });

    expect([await cuantos(seguimientos), await cuantos(eventos)]).toEqual(antes);
  });
});

describe("primera consulta", () => {
  it("se guarda una sola vez, con la versión, aunque lleguen dos a la vez", async () => {
    const antes = await cuantos(eventos);
    await Promise.all([registrarConsulta(a, ensayo), registrarConsulta(a, ensayo)]);
    const primera = (await revisionDeJornada(equipo, ensayo)).primeraConsultaTexto;
    await registrarConsulta(a, ensayo);

    expect(await cuantos(eventos)).toBe(antes + 1);
    expect((await revisionDeJornada(equipo, ensayo)).primeraConsultaTexto).toBe(primera);
    const filas = await obtenerDb().select().from(eventos).where(eq(eventos.jornadaId, ensayo));
    expect(filas).toMatchObject([{ tipo: "vista_consultada", versionApp: VERSION_APP }]);
  });
});

describe("seguimientos", () => {
  it("un doble envío guarda uno solo y el pedido no cambia", async () => {
    const datos = await envio("E-PEND");
    const antes = await cuantos(seguimientos);

    await Promise.all([registrarSeguimiento(a, datos), registrarSeguimiento(a, datos)]);
    await registrarSeguimiento(a, datos);

    expect(await cuantos(seguimientos)).toBe(antes + 1);
    const [pedido] = await obtenerDb()
      .select()
      .from(pedidos)
      .where(eq(pedidos.id, datos.pedidoId));
    expect(pedido.estado).toBe("pendiente");
  });

  it("reutilizar el identificador con otro contenido no guarda ni da por hecho", async () => {
    const datos = await envio("E-CONF");
    await registrarSeguimiento(a, datos);

    await expect(registrarSeguimiento(a, { ...datos, accion: "Otra cosa" })).rejects.toThrow(
      "ya no admite",
    );
  });

  it("admite varios del mismo pedido y rechaza cerrados, sin estado y otras jornadas", async () => {
    const antes = await cuantos(seguimientos);
    await registrarSeguimiento(a, await envio("E-PEND"));
    expect(await cuantos(seguimientos)).toBe(antes + 1);

    for (const folio of ["E-CERR", "E-SIN"]) {
      await expect(registrarSeguimiento(a, await envio(folio))).rejects.toThrow("ya no admite");
    }
    await expect(
      registrarSeguimiento(a, await envio("E-PEND", { jornadaId: jornadaB })),
    ).rejects.toThrow("ya no es la de hoy");
    expect(await cuantos(seguimientos)).toBe(antes + 1);
  });

  it("conserva el estado que tenía el pedido en ese momento", async () => {
    const id = await idPedido(ensayo, "E-PEND");
    await editarPedido(equipo, ensayo, id, {
      folio: "E-PEND",
      cantidad: "2",
      estado: "cerrado",
      actualizado: `${HOY}T00:00`,
      nota: "",
    });

    const revision = await revisionDeJornada(equipo, ensayo);
    const del = revision.pedidos.find((p) => p.folio === "E-PEND")!;
    expect(del.seguimientos.map((s) => s.estadoPedido)).toEqual(["pendiente", "pendiente"]);
    await expect(registrarSeguimiento(a, await envio("E-PEND"))).rejects.toThrow("ya no admite");
  });
});

describe("cambio de día en Ciudad de México", () => {
  const manana = () => new Date(localAInstante(`${HOY}T23:59`)!.getTime() + 60_000);

  it("a las 23:59 la jornada sigue siendo la de hoy", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(localAInstante(`${HOY}T23:59`)!);

    await expect(obtenerVista(a)).resolves.toMatchObject({ jornada: { id: ensayo } });
  });

  it("a medianoche desaparece y se rechaza lo que quedó abierto", async () => {
    const datos = await envio("E-CONF");
    const antes = [await cuantos(seguimientos), await cuantos(eventos)];
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(manana());

    await expect(obtenerVista(a)).resolves.toMatchObject({ jornada: null });
    await expect(registrarSeguimiento(a, datos)).rejects.toThrow("ya no es la de hoy");
    await expect(registrarConsulta(a, ensayo)).rejects.toThrow("ya no es la de hoy");
    expect([await cuantos(seguimientos), await cuantos(eventos)]).toEqual(antes);
  });
});

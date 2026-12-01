// Carga de práctica (scripts/practica.mts) SOLO en la base local desechable.
// Los pasos van en orden y comparten la base.
import { and, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { obtenerDb } from "@/core/db/client";
import {
  accesos,
  eventos,
  jornadas,
  negocios,
  observaciones,
  pedidos,
  seguimientos,
} from "@/core/db/schema";
import { crearAccesoEncargado } from "@/features/acceso/model/acceso.service";
import type { Sesion, SesionEncargado } from "@/features/acceso/model/sesion";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import { evaluarCarga, evaluarUso, MINUTOS_DE_CARGA, sumarDias } from "@/features/indicadores/model/calculo";
import { obtenerReporte } from "@/features/indicadores/model/indicadores.service";
import { soloDatos } from "@/features/observaciones/model/reglas";
import { obtenerVista } from "@/features/seguimientos/model/seguimiento.service";
import { fechaEnMexico } from "@/shared/lib/fecha";

import { correrPractica, ENDPOINT_PRUEBA, URL_PRUEBA } from "./apoyo-practica";

vi.mock("next/headers", async () => {
  const { cookiesSimuladas } = await import("../apoyo/simulados");
  return { cookies: async () => cookiesSimuladas };
});
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const HOY = fechaEnMexico(new Date());
let equipo: Sesion;
let ids: Record<string, string>;

const contarJornadas = async () => (await obtenerDb().select().from(jornadas)).length;
const sinSecretos = (salida: string) => {
  expect(salida).not.toContain("clave-de-prueba");
  expect(salida).not.toContain("pmv-local.test");
};

beforeAll(async () => {
  await iniciarSesion({ usuario: "equipo-01", clave: process.env.PRUEBA_CLAVE_EQUIPO! });
  equipo = (await obtenerSesion())!;
  ids = Object.fromEntries((await obtenerDb().select().from(negocios)).map((n) => [n.codigo, n.id]));
});

describe("antes de cargar", () => {
  it("--simular muestra el plan sin DATABASE_URL", () => {
    const { status, salida } = correrPractica(["--simular"], null);

    expect(status).toBe(0);
    expect(salida).toContain("Total: 10 jornadas.");
    expect(salida).toContain("no hubo conexión");
    expect(salida).not.toContain("uso incompleto");
  });

  it("sin opciones, sin DATABASE_URL o con otro endpoint no escribe", async () => {
    const casos = [
      correrPractica([]),
      correrPractica(["--endpoint", ENDPOINT_PRUEBA], null),
      correrPractica(["--endpoint", "ep-otro-endpoint"]),
      correrPractica(["--endpoint", "db"]),
    ];

    for (const { status, salida } of casos) {
      expect(status).not.toBe(0);
      sinSecretos(salida);
    }
    expect(casos[1].salida).toContain("Define DATABASE_URL en esta ventana");
    expect(casos[2].salida).toContain("no coincide");
    expect(await contarJornadas()).toBe(0);
  });
});

describe("carga", () => {
  beforeAll(() => {
    const { status, salida } = correrPractica(["--endpoint", ENDPOINT_PRUEBA], URL_PRUEBA);
    sinSecretos(salida);
    if (status !== 0) throw new Error(salida);
  });

  it("crea 10 jornadas ensayo, 5 por negocio, que terminan hoy", async () => {
    const filas = await obtenerDb()
      .select({ negocio: negocios.codigo, fecha: jornadas.fecha, origen: jornadas.origen, elegible: jornadas.elegible })
      .from(jornadas)
      .innerJoin(negocios, eq(jornadas.negocioId, negocios.id));

    expect(filas).toHaveLength(10);
    expect(filas.every((f) => f.origen === "ensayo" && f.elegible)).toBe(true);
    const fechas = [4, 3, 2, 1, 0].map((d) => sumarDias(HOY, -d));
    for (const negocio of ["NEG-A", "NEG-B"]) {
      expect(filas.filter((f) => f.negocio === negocio).map((f) => f.fecha).sort()).toEqual(fechas);
    }
  });

  it("todas dan uso completo y carga dentro de la meta según el Model", async () => {
    const db = obtenerDb();
    const lista = await db.select().from(jornadas);
    const ahora = new Date();

    for (const j of lista) {
      const [observacion] = await db.select().from(observaciones).where(eq(observaciones.jornadaId, j.id));
      const consultas = await db.select().from(eventos).where(eq(eventos.jornadaId, j.id));
      const seguidos = await db
        .select({ estadoPedido: seguimientos.estadoPedido, creadoEn: seguimientos.creadoEn })
        .from(seguimientos)
        .innerJoin(pedidos, eq(seguimientos.pedidoId, pedidos.id))
        .where(eq(pedidos.jornadaId, j.id));
      const cerrados = await db
        .select()
        .from(pedidos)
        .where(and(eq(pedidos.jornadaId, j.id), eq(pedidos.estado, "cerrado")));

      expect(observacion.revisadaEn).not.toBeNull();
      const uso = evaluarUso({
        id: j.id,
        negocio: "",
        fecha: j.fecha,
        elegible: j.elegible,
        excluida: false,
        observacion: soloDatos(observacion),
        consultaRegistrada: consultas.some((e) => e.tipo === "vista_consultada"),
        seguimientos: seguidos,
      });
      expect(uso.resultado).toBe("completo");
      const carga = evaluarCarga(soloDatos(observacion));
      expect(carga.resultado).toBe("cumple");
      expect(carga.total).toBeLessThanOrEqual(MINUTOS_DE_CARGA);

      // Horas en orden y ninguna futura.
      const orden = [
        j.elegibilidadRegistradaEn,
        j.preparadaEn!,
        consultas[0].creadoEn,
        ...seguidos.map((s) => s.creadoEn).sort((a, b) => +a - +b),
        ...cerrados.map((p) => p.actualizadoEn!).sort((a, b) => +a - +b),
      ];
      orden.forEach((m, n) => n > 0 && expect(+m).toBeGreaterThanOrEqual(+orden[n - 1]));
      expect(+orden.at(-1)!).toBeLessThanOrEqual(+ahora);
    }
  });

  it("hay un solo dato faltante, con su nota", async () => {
    const conNota = (await obtenerDb().select().from(pedidos)).filter((p) => p.notaFaltante);

    expect(conNota).toHaveLength(1);
    expect(conNota[0]).toMatchObject({ folio: "A-109", actualizadoEn: null });
  });

  it("los indicadores siguen en «No calculable»", async () => {
    const reporte = await obtenerReporte(equipo);

    expect(reporte.jornadas).toEqual([]);
    expect(reporte.global.principal.estado).toBe("no_calculable");
    expect(reporte.global.carga.estado).toBe("no_calculable");
  });

  it("cada encargado ve solo la jornada de hoy de su negocio", async () => {
    for (const codigo of ["NEG-A", "NEG-B"] as const) {
      const credencial = await crearAccesoEncargado(equipo, ids[codigo]);
      const [fila] = await obtenerDb().select().from(accesos).where(eq(accesos.usuario, credencial.usuario));
      const encargado: SesionEncargado = {
        accesoId: fila.id,
        usuario: fila.usuario,
        rol: "encargado",
        negocio: { id: ids[codigo], codigo },
      };
      const [deHoy] = await obtenerDb()
        .select({ id: jornadas.id })
        .from(jornadas)
        .where(and(eq(jornadas.negocioId, ids[codigo]), eq(jornadas.fecha, HOY)));

      const vista = await obtenerVista(encargado);

      expect(vista.jornada).toMatchObject({ id: deHoy.id, origen: "ensayo" });
      const folios = vista.jornada!.porSeguir.map((p) => p.folio).sort();
      expect(folios).toEqual(
        codigo === "NEG-A"
          ? ["A-106", "A-107", "A-108", "A-109"]
          : ["B-204", "B-207", "B-208", "B-209", "B-210"],
      );
    }
  });

  it("rechaza una segunda carga", async () => {
    const { status, salida } = correrPractica(["--endpoint", ENDPOINT_PRUEBA]);

    expect(status).not.toBe(0);
    expect(salida).toContain("Ya hay jornadas ensayo");
    expect(await contarJornadas()).toBe(10);
  });
});

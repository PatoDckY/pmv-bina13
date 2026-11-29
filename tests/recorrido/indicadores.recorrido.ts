// Indicadores con SQL real. Crea jornadas piloto SOLO en la base local desechable.
// Los pasos van en orden y comparten la base.
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { obtenerDb } from "@/core/db/client";
import { accesos, negocios } from "@/core/db/schema";
import { crearAccesoEncargado } from "@/features/acceso/model/acceso.service";
import type { Sesion, SesionEncargado } from "@/features/acceso/model/sesion";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import { generarArchivo, obtenerReporte } from "@/features/indicadores/model/indicadores.service";
import {
  corregirElegibilidad,
  crearJornada,
  excluirJornada,
  obtenerJornada,
  prepararJornada,
} from "@/features/jornadas/model/jornada.service";
import {
  corregirObservacion,
  guardarObservacion,
  obtenerObservacion,
} from "@/features/observaciones/model/observacion.service";
import { SIN_RESPUESTAS } from "@/features/observaciones/model/reglas";
import { agregarPedido, listarPedidos } from "@/features/pedidos/model/pedido.service";
import {
  obtenerVista,
  registrarConsulta,
  registrarSeguimiento,
} from "@/features/seguimientos/model/seguimiento.service";
import { fechaEnMexico } from "@/shared/lib/fecha";
import { nuevoId } from "@/shared/lib/id";

vi.mock("next/headers", async () => {
  const { cookiesSimuladas } = await import("../apoyo/simulados");
  return { cookies: async () => cookiesSimuladas };
});
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const HOY = fechaEnMexico(new Date());
let equipo: Sesion;
let ids: Record<string, string>;
const encargados: Record<string, SesionEncargado> = {};
const jornadas: Record<string, string> = {};

const crear = async (negocio: string, origen: string) => {
  const alta = await crearJornada(equipo, {
    negocioId: ids[negocio],
    fecha: HOY,
    origen,
    opera: true,
    hayPendientes: true,
    decisionPrevista: true,
    motivo: "",
    confirmaPiloto: true,
  });
  if (!alta.creada) throw new Error("ya existía");
  await agregarPedido(equipo, alta.id, {
    folio: "P-1",
    cantidad: "1",
    estado: "pendiente",
    actualizado: `${HOY}T00:00`,
    nota: "",
  });
  await prepararJornada(equipo, alta.id);
  return alta.id;
};
const seguir = async (negocio: string) => {
  const jornadaId = jornadas[negocio];
  await registrarConsulta(encargados[negocio], jornadaId);
  await registrarSeguimiento(encargados[negocio], {
    id: nuevoId(),
    jornadaId,
    pedidoId: (await listarPedidos(equipo, jornadaId))[0].id,
    accion: "=HYPERLINK(1) llamar",
    responsable: "mostrador",
  });
};
const completos = {
  ...SIN_RESPUESTAS,
  consulta: true,
  folio: true,
  ayuda: "ninguna" as const,
  minutosPreparacion: "10",
  minutosCorreccion: "0",
  minutosPermisos: "0",
  fallaAcceso: false,
};
const observar = (negocio: string, revisar: boolean) =>
  guardarObservacion(equipo, jornadas[negocio], {
    valores: completos,
    version: null,
    revisar,
  });
const negocio = async (codigo: string) =>
  (await obtenerReporte(equipo)).negocios.find((n) => n.negocio === codigo)!;

beforeAll(async () => {
  await iniciarSesion({ usuario: "equipo-01", clave: process.env.PRUEBA_CLAVE_EQUIPO! });
  equipo = (await obtenerSesion())!;
  ids = Object.fromEntries((await obtenerDb().select().from(negocios)).map((n) => [n.codigo, n.id]));

  for (const codigo of ["NEG-A", "NEG-B"] as const) {
    const credencial = await crearAccesoEncargado(equipo, ids[codigo]);
    const [fila] = await obtenerDb()
      .select()
      .from(accesos)
      .where(eq(accesos.usuario, credencial.usuario));
    encargados[codigo] = {
      accesoId: fila.id,
      usuario: fila.usuario,
      rol: "encargado",
      negocio: { id: ids[codigo], codigo },
    };
  }
});

describe("solo cuentan las piloto", () => {
  it("sin jornadas todo es no calculable", async () => {
    const reporte = await obtenerReporte(equipo);

    expect(reporte.jornadas).toEqual([]);
    expect(reporte.global.principal.estado).toBe("no_calculable");
  });

  it("demo y ensayo no aparecen", async () => {
    await crear("DEMO", "demo");
    await crear("NEG-A", "ensayo");

    expect((await obtenerReporte(equipo)).jornadas).toEqual([]);
  });
});

describe("cálculo con datos reales", () => {
  beforeAll(async () => {
    jornadas["NEG-A"] = await crear("NEG-A", "piloto");
    jornadas["NEG-B"] = await crear("NEG-B", "piloto");
    await seguir("NEG-A");
    await seguir("NEG-B");
  });

  it("sin observación o en borrador queda faltante y no concluyente", async () => {
    await observar("NEG-A", false);

    const reporte = await obtenerReporte(equipo);

    expect(reporte.global.principal).toMatchObject({
      numerador: 0,
      denominador: 2,
      faltantes: 2,
      estado: "no_concluyente",
    });
    expect(reporte.jornadas.map((j) => j.estadoObservacion).sort()).toEqual([
      "borrador",
      "sin_registro",
    ]);
  });

  it("al revisar cuenta como completa; hoy la ventana sigue abierta", async () => {
    const { version } = (await obtenerObservacion(equipo, jornadas["NEG-A"]))!;
    await guardarObservacion(equipo, jornadas["NEG-A"], {
      valores: completos,
      version,
      revisar: true,
    });
    await observar("NEG-B", true);

    const reporte = await obtenerReporte(equipo);

    expect(reporte.global.principal).toMatchObject({
      numerador: 2,
      denominador: 2,
      estado: "provisional",
      porcentaje: 100,
    });
    expect(reporte.global.carga.numerador).toBe(2);
  });

  it("usa la última corrección de la observación", async () => {
    await corregirObservacion(equipo, jornadas["NEG-B"], {
      valores: { ...completos, ayuda: "decision_dictada" },
      numero: 1,
      motivo: "La decisión fue dictada",
    });

    expect((await negocio("NEG-B")).principal.numerador).toBe(0);
  });

  it("calcula con la elegibilidad original y reporta la corrección", async () => {
    await corregirElegibilidad(equipo, jornadas["NEG-B"], {
      elegibleCorregido: false,
      motivo: "No debió ser elegible",
    });

    const reporte = await obtenerReporte(equipo);

    expect(reporte.global.principal.denominador).toBe(2);
    expect(
      reporte.jornadas.find((j) => j.id === jornadas["NEG-B"])!.correcciones,
    ).toMatchObject([{ elegibleCorregido: false }]);
  });

  it("el CSV trae una fila por jornada y protege los textos", async () => {
    const { contenido, nombre } = await generarArchivo(equipo);

    expect(nombre).toBe(`indicadores-piloto-${HOY}.csv`);
    expect(contenido.split("\r\n").filter(Boolean)).toHaveLength(3);
    expect(contenido).toContain(`"'=HYPERLINK(1) llamar"`);
    expect(contenido).toContain(`"${HOY}"`);
    expect(contenido).not.toMatch(/equipo-01|neg-a-01/);
  });
});

describe("exclusión", () => {
  it("no se admite en ensayo y exige motivo", async () => {
    const [ensayo] = (await obtenerDb().query.jornadas.findMany()).filter(
      (j) => j.origen === "ensayo",
    );
    await expect(excluirJornada(equipo, ensayo.id, { motivo: "x" })).rejects.toThrow(
      "Solo se excluye",
    );
    await expect(excluirJornada(equipo, jornadas["NEG-B"], { motivo: " " })).rejects.toThrow(
      "motivo",
    );
  });

  it("sale del cálculo, queda en el CSV y reintentar no falla", async () => {
    await excluirJornada(equipo, jornadas["NEG-B"], { motivo: "Registrada por error" });
    await excluirJornada(equipo, jornadas["NEG-B"], { motivo: "Registrada por error" });
    await expect(
      excluirJornada(equipo, jornadas["NEG-B"], { motivo: "Otro" }),
    ).rejects.toThrow("ya estaba excluida");

    const reporte = await obtenerReporte(equipo);
    expect((await negocio("NEG-B")).principal.estado).toBe("no_calculable");
    expect(reporte.global.principal).toMatchObject({
      denominador: 1,
      estado: "no_concluyente",
    });
    expect(reporte.jornadas).toHaveLength(2);
    expect((await generarArchivo(equipo)).contenido).toContain('"Registrada por error"');
    expect((await obtenerJornada(equipo, jornadas["NEG-B"]))!.exclusion).toMatchObject({
      motivo: "Registrada por error",
    });
  });

  it("el encargado deja de verla y no puede registrar en ella", async () => {
    const b = encargados["NEG-B"];

    await expect(obtenerVista(b)).resolves.toMatchObject({ jornada: null });
    await expect(registrarConsulta(b, jornadas["NEG-B"])).rejects.toThrow("ya no es la de hoy");
    await expect(
      registrarSeguimiento(b, {
        id: nuevoId(),
        jornadaId: jornadas["NEG-B"],
        pedidoId: (await listarPedidos(equipo, jornadas["NEG-B"]))[0].id,
        accion: "Llamar",
        responsable: "mostrador",
      }),
    ).rejects.toThrow("ya no es la de hoy");
    await expect(obtenerVista(encargados["NEG-A"])).resolves.toMatchObject({
      jornada: { id: jornadas["NEG-A"] },
    });
  });
});

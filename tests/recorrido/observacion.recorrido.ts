// Recorrido de la observación diaria con SQL real. Los pasos van en orden.
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { obtenerDb } from "@/core/db/client";
import { accesos, correccionesObservacion, negocios, observaciones } from "@/core/db/schema";
import { crearAccesoEncargado } from "@/features/acceso/model/acceso.service";
import type { Sesion, SesionEncargado } from "@/features/acceso/model/sesion";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import { crearJornada, prepararJornada } from "@/features/jornadas/model/jornada.service";
import {
  corregirObservacionAccion,
  guardarObservacionAccion,
} from "@/features/observaciones/actions/observacion.actions";
import {
  corregirObservacion,
  guardarObservacion,
  obtenerObservacion,
} from "@/features/observaciones/model/observacion.service";
import { SIN_RESPUESTAS } from "@/features/observaciones/model/reglas";
import { agregarPedido } from "@/features/pedidos/model/pedido.service";
import { obtenerVista } from "@/features/seguimientos/model/seguimiento.service";
import { fechaEnMexico } from "@/shared/lib/fecha";

import { galletas, Redireccion } from "../apoyo/simulados";

vi.mock("next/headers", async () => {
  const { cookiesSimuladas } = await import("../apoyo/simulados");
  return { cookies: async () => cookiesSimuladas };
});
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/navigation", async () => {
  const { Redireccion } = await import("../apoyo/simulados");
  return {
    redirect: (destino: string) => {
      throw new Redireccion(destino);
    },
  };
});

const HOY = fechaEnMexico(new Date());
let equipo: Sesion;
let encargado: SesionEncargado;
let clave: string;
let jornada: string;

const guardar = (cambios: object, version: string | null, revisar = false) =>
  guardarObservacion(equipo, jornada, {
    valores: { ...SIN_RESPUESTAS, ...cambios },
    version,
    revisar,
  });
const leer = async () => (await obtenerObservacion(equipo, jornada))!;

beforeAll(async () => {
  await iniciarSesion({ usuario: "equipo-01", clave: process.env.PRUEBA_CLAVE_EQUIPO! });
  equipo = (await obtenerSesion())!;
  const negocio = (await obtenerDb().select().from(negocios)).find((n) => n.codigo === "NEG-A")!;

  const credencial = await crearAccesoEncargado(equipo, negocio.id);
  const [fila] = await obtenerDb()
    .select()
    .from(accesos)
    .where(eq(accesos.usuario, credencial.usuario));
  encargado = {
    accesoId: fila.id,
    usuario: fila.usuario,
    rol: "encargado",
    negocio: { id: negocio.id, codigo: "NEG-A" },
  };
  clave = credencial.clave;

  const alta = await crearJornada(equipo, {
    negocioId: negocio.id,
    fecha: HOY,
    origen: "ensayo",
    opera: true,
    hayPendientes: true,
    decisionPrevista: true,
    motivo: "",
    confirmaPiloto: false,
  });
  if (!alta.creada) throw new Error("ya existía");
  jornada = alta.id;
  await agregarPedido(equipo, jornada, {
    folio: "E-1",
    cantidad: "1",
    estado: "pendiente",
    actualizado: `${HOY}T00:00`,
    nota: "",
  });
});

describe("borrador", () => {
  it("no se registra sin preparar la jornada", async () => {
    await expect(guardar({}, null)).rejects.toThrow("Primero prepara");
    await prepararJornada(equipo, jornada);
    await expect(obtenerObservacion(equipo, jornada)).resolves.toBeNull();
  });

  it("guarda vacío como faltante y el cero como cero", async () => {
    await guardar({ minutosPreparacion: "0" }, null);

    const [fila] = await obtenerDb().select().from(observaciones);
    expect(fila).toMatchObject({
      consulta: null,
      folio: null,
      ayuda: null,
      fallaAcceso: null,
      minutosPreparacion: 0,
      minutosCorreccion: null,
      incidente: null,
      revisadaEn: null,
    });
  });

  it("se edita con la versión actual y rechaza una versión vieja", async () => {
    const { version } = await leer();
    await guardar({ consulta: true, incidente: "INCIDENTE-PRIVADO" }, version);
    expect((await leer()).version).not.toBe(version);

    await expect(guardar({ consulta: false }, version)).rejects.toThrow("otra versión");
    await expect(guardar({ consulta: false }, null)).rejects.toThrow("otra versión");
    expect((await leer()).datos).toMatchObject({ consulta: true, minutosPreparacion: null });
  });

  it("dos guardados a la vez sobre la misma versión: solo entra uno", async () => {
    const { version } = await leer();
    const resultados = await Promise.allSettled([
      guardar({ consulta: true }, version),
      guardar({ consulta: false }, version),
    ]);

    expect(resultados.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("no admite correcciones", async () => {
    await expect(
      corregirObservacion(equipo, jornada, { valores: SIN_RESPUESTAS, numero: 1, motivo: "x" }),
    ).rejects.toThrow("Solo se corrige");
  });
});

describe("revisión y correcciones", () => {
  it("con faltantes exige explicación", async () => {
    const { version } = await leer();
    await expect(guardar({}, version, true)).rejects.toThrow("Faltan datos");

    await guardar({ explicacion: "EXPLICACION-PRIVADA" }, version, true);

    const revisada = await leer();
    expect(revisada.revisadaTexto).not.toBeNull();
    expect(revisada.datos.explicacion).toBe("EXPLICACION-PRIVADA");
  });

  it("revisada ya no se edita", async () => {
    const { version } = await leer();
    await expect(guardar({ explicacion: "otra" }, version)).rejects.toThrow("ya está revisada");
    expect((await leer()).datos.explicacion).toBe("EXPLICACION-PRIVADA");
  });

  it("la corrección guarda todos los datos y el original no cambia", async () => {
    const envio = {
      valores: { ...SIN_RESPUESTAS, consulta: true, minutosPermisos: "0" },
      numero: 1,
      motivo: "Se confirmó la consulta",
    };
    await corregirObservacion(equipo, jornada, envio);
    await expect(corregirObservacion(equipo, jornada, envio)).rejects.toThrow("otra versión");
    await expect(
      corregirObservacion(equipo, jornada, { ...envio, numero: 3 }),
    ).rejects.toThrow("otra versión");

    const guardada = await leer();
    expect(guardada.datos).toMatchObject({ consulta: null, explicacion: "EXPLICACION-PRIVADA" });
    expect(guardada.correcciones).toMatchObject([
      { numero: 1, datos: { consulta: true, minutosPermisos: 0, explicacion: null } },
    ]);
    expect(await obtenerDb().select().from(correccionesObservacion)).toHaveLength(1);
  });
});

describe("el encargado", () => {
  it("su vista no trae nada de la observación", async () => {
    const vista = JSON.stringify(await obtenerVista(encargado));

    expect(vista).toContain("E-1");
    expect(vista).not.toMatch(/PRIVAD|confirmó la consulta|minutos|incidente/i);
  });

  it("con su sesión real, las acciones lo devuelven a su página sin escribir", async () => {
    galletas.clear();
    await iniciarSesion({ usuario: encargado.usuario, clave });
    const antes = await obtenerDb().select().from(correccionesObservacion);

    for (const accion of [
      () => guardarObservacionAccion(jornada, { valores: {}, version: null, revisar: false }),
      () =>
        corregirObservacionAccion(jornada, { valores: SIN_RESPUESTAS, numero: 2, motivo: "x" }),
    ]) {
      await expect(accion()).rejects.toEqual(new Redireccion("/encargado"));
    }
    expect(await obtenerDb().select().from(correccionesObservacion)).toEqual(antes);
  });
});

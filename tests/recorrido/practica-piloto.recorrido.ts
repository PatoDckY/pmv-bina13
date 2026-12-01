// La carga de práctica se niega si la base tiene una jornada piloto. Crea esa jornada
// SOLO en la base local desechable.
import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";

import { obtenerDb } from "@/core/db/client";
import { jornadas, negocios } from "@/core/db/schema";
import { iniciarSesion, obtenerSesion } from "@/features/acceso/model/sesion.service";
import { crearJornada } from "@/features/jornadas/model/jornada.service";
import { fechaEnMexico } from "@/shared/lib/fecha";

import { correrPractica, ENDPOINT_PRUEBA } from "./apoyo-practica";

vi.mock("next/headers", async () => {
  const { cookiesSimuladas } = await import("../apoyo/simulados");
  return { cookies: async () => cookiesSimuladas };
});
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

it("con una jornada piloto no carga nada", async () => {
  await iniciarSesion({ usuario: "equipo-01", clave: process.env.PRUEBA_CLAVE_EQUIPO! });
  const equipo = (await obtenerSesion())!;
  const [negB] = await obtenerDb().select().from(negocios).where(eq(negocios.codigo, "NEG-B"));
  await crearJornada(equipo, {
    negocioId: negB.id,
    fecha: fechaEnMexico(new Date()),
    origen: "piloto",
    opera: true,
    hayPendientes: true,
    decisionPrevista: true,
    motivo: "",
    confirmaPiloto: true,
  });

  const { status, salida } = correrPractica(["--endpoint", ENDPOINT_PRUEBA]);

  expect(status).not.toBe(0);
  expect(salida).toContain("jornadas piloto");
  const todas = await obtenerDb().select().from(jornadas);
  expect(todas.map((j) => j.origen)).toEqual(["piloto"]);
});

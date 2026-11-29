import { describe, expect, it } from "vitest";

import { esElegible, esquemaCorreccion, revisarJornada } from "@/features/jornadas/model/reglas";
import { aMayusculas, avisoSinPendientes, revisarPedido } from "@/features/pedidos/model/reglas";
import { fechaEnMexico, instanteALocal, localAInstante } from "@/shared/lib/fecha";
import { tieneContenido } from "@/shared/lib/texto";

const DEMO = "11111111-1111-4111-8111-111111111111";
const NEG_A = "22222222-2222-4222-8222-222222222222";
const negocios = [
  { id: DEMO, esDemo: true },
  { id: NEG_A, esDemo: false },
];
const HOY = "2026-03-10";

const jornada = (cambios: Record<string, unknown> = {}) =>
  revisarJornada(
    {
      negocioId: NEG_A,
      fecha: HOY,
      origen: "ensayo",
      opera: true,
      hayPendientes: true,
      decisionPrevista: true,
      motivo: "",
      confirmaPiloto: false,
      ...cambios,
    },
    negocios,
    HOY,
  );

describe("elegibilidad", () => {
  it("solo es elegible con las tres respuestas en sí", () => {
    for (let combinacion = 0; combinacion < 8; combinacion++) {
      const [opera, hayPendientes, decisionPrevista] = [4, 2, 1].map((b) => !!(combinacion & b));
      expect(esElegible({ opera, hayPendientes, decisionPrevista })).toBe(combinacion === 7);
    }
  });

  it("pide motivo con contenido solo si no es elegible", () => {
    expect(jornada({ opera: false })).toMatchObject({ ok: false });
    expect(jornada({ opera: false, motivo: " ... " })).toMatchObject({ ok: false });
    expect(jornada({ opera: false, motivo: " Cerrado " })).toMatchObject({
      ok: true,
      datos: { elegible: false, motivo: "Cerrado" },
    });
    expect(jornada({ motivo: "sobra" })).toMatchObject({ datos: { motivo: null } });
  });

  it("no acepta preguntas sin responder ni origen vacío", () => {
    for (const cambios of [{ opera: null }, { hayPendientes: null }, { origen: "" }]) {
      expect(jornada(cambios)).toMatchObject({ ok: false });
    }
  });
});

describe("fechas y jornadas piloto", () => {
  it("rechaza fechas futuras o inexistentes y acepta pasadas", () => {
    expect(jornada({ fecha: "2026-03-11" })).toMatchObject({ ok: false });
    expect(jornada({ fecha: "2026-02-30" })).toMatchObject({ ok: false });
    expect(jornada({ fecha: "2026-03-01" })).toMatchObject({ ok: true });
  });

  it("la piloto solo es de hoy y nunca de DEMO", () => {
    expect(jornada({ origen: "piloto" })).toMatchObject({ ok: true });
    expect(jornada({ origen: "piloto", fecha: "2026-03-09" })).toMatchObject({ ok: false });
    expect(jornada({ origen: "piloto", negocioId: DEMO })).toMatchObject({ ok: false });
    expect(jornada({ origen: "demo", negocioId: DEMO })).toMatchObject({ ok: true });
  });

  it("calcula el día y la hora de Ciudad de México", () => {
    // 05:00 UTC todavía es el día anterior en México (UTC-6).
    expect(fechaEnMexico(new Date("2026-03-10T05:00:00Z"))).toBe("2026-03-09");
    expect(localAInstante("2026-03-10T09:30")?.toISOString()).toBe("2026-03-10T15:30:00.000Z");
    expect(instanteALocal(new Date("2026-03-10T15:30:00Z"))).toBe("2026-03-10T09:30");
    // Antes de 2022 había horario de verano.
    expect(localAInstante("2021-07-01T12:00")?.toISOString()).toBe("2021-07-01T17:00:00.000Z");
    for (const invalido of ["2026-02-30T10:00", "2026-03-10T25:00", "2026-03-10", ""]) {
      expect(localAInstante(invalido)).toBeNull();
    }
  });
});

describe("correcciones y textos", () => {
  it("exige una letra o un número", () => {
    for (const vacio of ["", "   ", "?!-", "​", " "]) {
      expect(tieneContenido(vacio)).toBe(false);
    }
    for (const bueno of ["a", "ñ", "7"]) expect(tieneContenido(bueno)).toBe(true);
    expect(esquemaCorreccion.safeParse({ elegibleCorregido: true, motivo: "--" }).success).toBe(false);
    expect(esquemaCorreccion.safeParse({ elegibleCorregido: null, motivo: "x" }).success).toBe(false);
  });
});

const AHORA = new Date("2026-03-10T18:00:00Z"); // 12:00 en México
const pedido = (cambios: Record<string, string> = {}) =>
  revisarPedido(
    {
      folio: "A-1",
      cantidad: "2",
      estado: "pendiente",
      actualizado: "2026-03-10T11:00",
      nota: "",
      ...cambios,
    },
    AHORA,
  );

describe("folios", () => {
  it.each(["A", "7", "AB-0012", "a-1", "Z".repeat(20)])("acepta %j en mayúsculas", (folio) => {
    expect(pedido({ folio })).toMatchObject({ ok: true, datos: { folio: folio.toUpperCase() } });
  });

  it.each(["", " ", "A 1", " A1", "A1 ", "A_1", "Ñ1", "ñ1", "á", "ß", "ı", "A​1", "Z".repeat(21)])(
    "rechaza %j",
    (folio) => {
      expect(pedido({ folio })).toMatchObject({ ok: false });
    },
  );

  it("solo convierte letras sin acento", () => {
    expect(aMayusculas("abñé-1")).toBe("ABñé-1");
  });
});

describe("datos del pedido", () => {
  it("deja nulo lo que falta, nunca cero, y exige nota", () => {
    for (const campo of ["cantidad", "estado", "actualizado"]) {
      expect(pedido({ [campo]: "" })).toMatchObject({ ok: false });
      expect(pedido({ [campo]: "", nota: "..." })).toMatchObject({ ok: false });
      expect(pedido({ [campo]: "", nota: "No se anotó" })).toMatchObject({ ok: true });
    }
    expect(pedido({ cantidad: "", nota: "x" })).toMatchObject({
      datos: { cantidad: null, notaFaltante: "x" },
    });
  });

  it("no guarda nota si no falta nada", () => {
    expect(pedido({ nota: "extra" })).toMatchObject({ datos: { notaFaltante: null } });
  });

  it.each(["0", "-1", "1.5", "dos", "10000", " "])("rechaza la cantidad %j", (cantidad) => {
    expect(pedido({ cantidad })).toMatchObject({ ok: false });
  });

  it("rechaza una hora futura o un estado desconocido", () => {
    expect(pedido({ actualizado: "2026-03-10T12:01" })).toMatchObject({ ok: false });
    expect(pedido({ actualizado: "2026-03-10T12:00" })).toMatchObject({ ok: true });
    expect(pedido({ estado: "entregado" })).toMatchObject({ ok: false });
  });
});

describe("aviso al preparar", () => {
  it("avisa solo si es elegible y no hay pendientes ni sin confirmar", () => {
    expect(avisoSinPendientes(true, [])).toContain("no hay pedidos");
    expect(avisoSinPendientes(true, [{ estado: "cerrado" }, { estado: null }])).toContain(
      "sin estado capturado: 1",
    );
    expect(avisoSinPendientes(true, [{ estado: "pendiente" }])).toBeNull();
    expect(avisoSinPendientes(true, [{ estado: "sin_confirmar" }])).toBeNull();
    expect(avisoSinPendientes(false, [])).toBeNull();
  });
});

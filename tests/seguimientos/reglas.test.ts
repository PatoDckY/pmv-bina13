import { describe, expect, it } from "vitest";

import {
  admiteSeguimiento,
  elegirJornada,
  esquemaSeguimiento,
  separarPedidos,
} from "@/features/seguimientos/model/reglas";
import { fechaEnMexico } from "@/shared/lib/fecha";
import { nuevoId } from "@/shared/lib/id";

describe("jornada que ve el encargado", () => {
  const j = (origen: "demo" | "ensayo" | "piloto") => ({ origen });

  it("elige piloto, luego ensayo, luego demo", () => {
    expect(elegirJornada([j("demo"), j("piloto"), j("ensayo")])).toEqual(j("piloto"));
    expect(elegirJornada([j("demo"), j("ensayo")])).toEqual(j("ensayo"));
    expect(elegirJornada([j("demo")])).toEqual(j("demo"));
    expect(elegirJornada([])).toBeNull();
  });

  it("el día cambia a medianoche de Ciudad de México, no de UTC", () => {
    expect(fechaEnMexico(new Date("2026-03-10T05:59:59Z"))).toBe("2026-03-09");
    expect(fechaEnMexico(new Date("2026-03-10T06:00:00Z"))).toBe("2026-03-10");
  });
});

describe("pedidos visibles", () => {
  it("separa los abiertos de los que no tienen estado y omite los cerrados", () => {
    const pedidos = [
      { f: 1, estado: "pendiente" as const },
      { f: 2, estado: "cerrado" as const },
      { f: 3, estado: null },
      { f: 4, estado: "sin_confirmar" as const },
    ];
    const { porSeguir, sinEstado } = separarPedidos(pedidos);

    expect(porSeguir.map((p) => p.f)).toEqual([1, 4]);
    expect(sinEstado.map((p) => p.f)).toEqual([3]);
    expect(admiteSeguimiento("cerrado")).toBe(false);
    expect(admiteSeguimiento(null)).toBe(false);
  });
});

describe("datos del seguimiento", () => {
  const valido = {
    id: nuevoId(),
    jornadaId: nuevoId(),
    pedidoId: nuevoId(),
    accion: "Llamar para confirmar",
    responsable: "mostrador",
  };
  const error = (cambios: Record<string, unknown>) =>
    esquemaSeguimiento.safeParse({ ...valido, ...cambios }).error?.issues[0].message;

  it("acepta de 1 a 300 caracteres con letra o número", () => {
    for (const accion of ["a", "7", "ñ".repeat(300), "😀a".repeat(150), "  ok  "]) {
      expect(error({ accion })).toBeUndefined();
    }
  });

  it("rechaza textos vacíos, sin contenido o largos, con su mensaje", () => {
    for (const accion of ["", "   ", "...", "​", null]) {
      expect(error({ accion })).toContain("Escribe la acción");
    }
    expect(error({ accion: "a".repeat(301) })).toContain("hasta 300");
  });

  it("exige pedido y responsable: nada viene elegido", () => {
    expect(error({ pedidoId: null })).toBe("Elige un pedido.");
    expect(error({ responsable: "" })).toBe("Elige quién es responsable.");
    expect(error({ responsable: "cliente" })).toBe("Elige quién es responsable.");
  });

  it("genera identificadores válidos y distintos", () => {
    const ids = new Set(Array.from({ length: 100 }, nuevoId));
    expect(ids.size).toBe(100);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });
});

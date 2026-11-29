import { describe, expect, it } from "vitest";

import {
  calcular,
  evaluarCarga,
  evaluarNavegacion,
  evaluarUso,
  sumarDias,
  type JornadaPiloto,
} from "@/features/indicadores/model/calculo";
import type { DatosObservacion } from "@/features/observaciones/model/reglas";

const observacion = (cambios: Partial<DatosObservacion> = {}): DatosObservacion => ({
  consulta: true,
  folio: true,
  ayuda: "ninguna",
  pasoAyuda: null,
  minutosPreparacion: 10,
  minutosCorreccion: 5,
  minutosPermisos: 5,
  fallaAcceso: false,
  incidente: null,
  explicacion: null,
  ...cambios,
});

let serie = 0;
const jornada = (cambios: Partial<JornadaPiloto> = {}): JornadaPiloto => ({
  id: `j${serie++}`,
  negocio: "NEG-A",
  fecha: "2026-12-01",
  elegible: true,
  excluida: false,
  observacion: observacion(),
  consultaRegistrada: true,
  seguimientos: [{ estadoPedido: "pendiente" }],
  ...cambios,
});

const sinSeguimiento = { seguimientos: [] };
const conObs = (cambios: Partial<DatosObservacion>, resto: Partial<JornadaPiloto> = {}) =>
  jornada({ observacion: observacion(cambios), ...resto });

describe("uso completo por jornada (ejemplos acordados)", () => {
  const sinConfirmar = { seguimientos: [{ estadoPedido: "sin_confirmar" as const }] };

  it.each([
    ["todo en orden", conObs({}), "completo"],
    ["ayuda de navegación", conObs({ ayuda: "navegacion" }), "completo"],
    ["decisión dictada", conObs({ ayuda: "decision_dictada" }), "incompleto"],
    ["sin seguimiento", conObs({}, sinSeguimiento), "incompleto"],
    ["consulta sí sin evento", conObs({}, { consultaRegistrada: false }), "faltante"],
    ["consulta no con evento", conObs({ consulta: false }), "faltante"],
    ["folio no con seguimiento pendiente", conObs({ folio: false }), "faltante"],
    ["folio no con seguimiento sin confirmar", conObs({ folio: false }, sinConfirmar), "incompleto"],
    ["folio sin dato", conObs({ folio: null }), "faltante"],
    ["ayuda sin dato", conObs({ ayuda: null }), "faltante"],
    ["borrador con seguimiento", jornada({ observacion: null }), "faltante"],
    ["borrador sin seguimiento", jornada({ observacion: null, ...sinSeguimiento }), "incompleto"],
    [
      "falla de acceso que impidió la tarea",
      conObs(
        { consulta: false, folio: false, fallaAcceso: true },
        { consultaRegistrada: false, seguimientos: [] },
      ),
      "incompleto",
    ],
    [
      "falla de acceso superada",
      conObs({ fallaAcceso: true }),
      "completo",
    ],
    [
      "un «no» decide aunque haya una contradicción",
      conObs({ ayuda: "decision_dictada" }, { consultaRegistrada: false }),
      "incompleto",
    ],
  ])("%s", (_, j, esperado) => {
    expect(evaluarUso(j).resultado).toBe(esperado);
  });

  it("nombra cada contradicción y deja ese dato como faltante", () => {
    const uso = evaluarUso(conObs({ folio: false }, { consultaRegistrada: false }));

    expect(uso).toMatchObject({ consulta: "falta", folio: "falta" });
    expect(uso.contradicciones).toHaveLength(2);
  });

  it("sin observación no inventa contradicciones", () => {
    expect(evaluarUso(jornada({ observacion: null })).contradicciones).toEqual([]);
  });
});

describe("protección de carga", () => {
  const carga = (p: number | null, c: number | null, a: number | null) =>
    evaluarCarga(observacion({ minutosPreparacion: p, minutosCorreccion: c, minutosPermisos: a }));

  it.each([
    [10, 5, 5, "cumple", 20],
    [10, 6, 5, "no_cumple", 21],
    [0, 0, 0, "cumple", 0],
    [25, null, null, "no_cumple", null],
    [10, 5, null, "falta", null],
    [20, null, 0, "falta", null],
    [null, null, null, "falta", null],
  ] as const)("%s + %s + %s: %s", (p, c, a, resultado, total) => {
    expect(carga(p, c, a)).toEqual({ resultado, total });
  });

  it("sin observación revisada falta", () => {
    expect(evaluarCarga(null)).toEqual({ resultado: "falta", total: null });
  });
});

describe("diagnóstico", () => {
  it.each([
    ["navegacion", "si"],
    ["ninguna", "no"],
    ["decision_dictada", "no"],
    [null, "falta"],
  ] as const)("ayuda %s: %s", (ayuda, esperado) => {
    expect(evaluarNavegacion(observacion({ ayuda }))).toBe(esperado);
  });
});

// Jornadas de un negocio a partir del 1 de diciembre: "C" completa, "I" incompleta,
// "F" faltante.
const serieDe = (negocio: string, patron: string, dias = [1, 2, 4, 7, 9, 11, 13]) =>
  [...patron].map((letra, i) => {
    const base = { negocio, fecha: `2026-12-${String(dias[i]).padStart(2, "0")}` };
    if (letra === "C") return jornada(base);
    if (letra === "I") return jornada({ ...base, ...sinSeguimiento });
    return jornada({ ...base, observacion: null });
  });
const DESPUES = "2027-01-15";

describe("selección de jornadas", () => {
  it("toma las 5 primeras elegibles y deja fuera la sexta", () => {
    const filas = serieDe("NEG-A", "CCCCII");
    const { negocios, jornadas } = calcular(filas, DESPUES);

    expect(negocios[0].principal).toMatchObject({ numerador: 4, denominador: 5, porcentaje: 80 });
    expect(jornadas.get(filas[5].id)!.situacion).toBe("despues_de_la_quinta");
  });

  it("la ventana son 14 días contando el primero", () => {
    expect(sumarDias("2026-12-25", 13)).toBe("2027-01-07");
    const filas = serieDe("NEG-A", "CCC", [1, 14, 15]);

    const { negocios, jornadas } = calcular(filas, DESPUES);

    expect(negocios[0].ventana).toEqual({ inicio: "2026-12-01", fin: "2026-12-14", abierta: false });
    expect(filas.map((f) => jornadas.get(f.id)!.situacion)).toEqual([
      "cuenta",
      "cuenta",
      "fuera_de_ventana",
    ]);
  });

  it("las excluidas y las no elegibles ni cuentan ni abren la ventana", () => {
    const filas = [
      jornada({ fecha: "2026-11-01", excluida: true }),
      jornada({ fecha: "2026-11-02", elegible: false }),
      jornada({ fecha: "2026-12-01" }),
    ];

    const { negocios, jornadas } = calcular(filas, DESPUES);

    expect(negocios[0].ventana?.inicio).toBe("2026-12-01");
    expect(filas.map((f) => jornadas.get(f.id)!.situacion)).toEqual([
      "excluida",
      "no_elegible",
      "cuenta",
    ]);
  });

  it("no depende del orden en que llegan", () => {
    const filas = serieDe("NEG-A", "CCCCCI").reverse();

    expect(calcular(filas, DESPUES).negocios[0].principal.numerador).toBe(5);
  });
});

describe("indicador principal", () => {
  const principal = (a: string, b: string, hoy = DESPUES) => {
    const r = calcular([...serieDe("NEG-A", a), ...serieDe("NEG-B", b)], hoy);
    return { a: r.negocios[0].principal, b: r.negocios[1].principal, global: r.global.principal };
  };

  it("el global no cumple si un negocio no llega", () => {
    const r = principal("CCCCI", "CCCII");

    expect(r.a.estado).toBe("cumple");
    expect(r.b).toMatchObject({ porcentaje: 60, estado: "no_cumple" });
    expect(r.global).toMatchObject({ numerador: 7, denominador: 10, estado: "no_cumple" });
  });

  it("el global no cumple aunque llegue a 80 si un negocio queda debajo", () => {
    const r = principal("CCCCC", "CCCII");

    expect(r.global).toMatchObject({ porcentaje: 80, estado: "no_cumple" });
  });

  it("cumple con el global y cada negocio en 80 o más", () => {
    expect(principal("CCCCI", "CCCCC").global.estado).toBe("cumple");
  });

  it("un faltante deja no concluyente al negocio y al global, sin porcentaje", () => {
    const r = principal("CCCCI", "CCCFC");

    expect(r.a.estado).toBe("cumple");
    expect(r.b).toMatchObject({
      numerador: 4,
      denominador: 5,
      faltantes: 1,
      estado: "no_concluyente",
      porcentaje: null,
    });
    expect(r.global).toMatchObject({ numerador: 8, faltantes: 1, estado: "no_concluyente" });
  });

  it("un negocio sin elegibles es no calculable y deja el global no concluyente", () => {
    const r = principal("CCCCI", "");

    expect(r.b).toMatchObject({ denominador: 0, estado: "no_calculable", porcentaje: null });
    expect(r.global).toMatchObject({ estado: "no_concluyente", porcentaje: null });
  });

  it("sin ninguna jornada todo es no calculable", () => {
    const { global } = calcular([], DESPUES);

    expect(Object.values(global).map((i) => i.estado)).toEqual(Array(3).fill("no_calculable"));
  });

  it("con menos de 5 y la ventana abierta es provisional; al cerrar, se juzga", () => {
    expect(principal("CCC", "CCCCC", "2026-12-14")).toMatchObject({
      a: { estado: "provisional", porcentaje: 100 },
      global: { estado: "provisional" },
    });
    expect(principal("CCC", "CCCCC", "2026-12-15").a.estado).toBe("cumple");
  });

  it("con las 5 completas no es provisional aunque la ventana siga abierta", () => {
    expect(principal("CCCCC", "CCCCC", "2026-12-10").global.estado).toBe("cumple");
  });

  it("el redondeo no hace cumplir la meta", () => {
    expect(principal("CCCI", "CCCCC").a).toMatchObject({ porcentaje: 75, estado: "no_cumple" });
  });
});

describe("carga y diagnóstico en el conjunto", () => {
  const filas = (negocio: string, minutos: number[], ayudas: DatosObservacion["ayuda"][]) =>
    minutos.map((m, i) =>
      conObs(
        { minutosPreparacion: m, ayuda: ayudas[i] },
        { negocio, fecha: `2026-12-0${i + 1}` },
      ),
    );
  const nada = Array(5).fill("ninguna");

  it("la meta de carga se juzga en el global y por negocio solo se muestra", () => {
    const r = calcular(
      [
        ...filas("NEG-A", [10, 10, 10, 10, 10], ["navegacion", "navegacion", "ninguna", "ninguna", "ninguna"]),
        ...filas("NEG-B", [10, 10, 10, 11, 11], nada),
      ],
      DESPUES,
    );

    expect(r.negocios[1].carga).toMatchObject({ numerador: 3, porcentaje: 60, estado: "sin_meta" });
    expect(r.global.carga).toMatchObject({ numerador: 8, denominador: 10, estado: "cumple" });
    expect(r.global.diagnostico).toMatchObject({ numerador: 2, porcentaje: 20, estado: "sin_meta" });
  });

  it("usan las mismas jornadas que el principal", () => {
    const r = calcular(serieDe("NEG-A", "CCCCCC"), DESPUES);

    expect(r.negocios[0].carga.denominador).toBe(5);
    expect(r.negocios[0].diagnostico.denominador).toBe(5);
  });
});

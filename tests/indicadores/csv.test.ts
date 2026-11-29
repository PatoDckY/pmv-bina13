import { describe, expect, it } from "vitest";

import { evaluarCarga, evaluarNavegacion, evaluarUso } from "@/features/indicadores/model/calculo";
import { celda, ENCABEZADOS, generarCsv } from "@/features/indicadores/model/csv";
import type { ReporteJornada } from "@/features/indicadores/model/vista";
import type { DatosObservacion } from "@/features/observaciones/model/reglas";

const observacion: DatosObservacion = {
  consulta: false,
  folio: null,
  ayuda: "ninguna",
  pasoAyuda: null,
  minutosPreparacion: 0,
  minutosCorreccion: null,
  minutosPermisos: 0,
  fallaAcceso: false,
  incidente: null,
  explicacion: 'Dijo "mañana", sin hora\nSegunda línea',
};

const fila = (cambios: Partial<ReporteJornada> = {}): ReporteJornada => {
  const obs = cambios.observacion === undefined ? observacion : cambios.observacion;
  const base = {
    id: "j",
    negocio: "NEG-A",
    fecha: "2026-12-01",
    elegible: true,
    excluida: false,
    observacion: obs,
    consultaRegistrada: false,
    seguimientos: [],
  };
  return {
    ...base,
    fechaTexto: "1 dic 2026",
    versionApp: "0.5.0",
    registradaEn: "2026-12-01 08:00",
    motivoNoElegible: null,
    correcciones: [],
    exclusion: null,
    preparadaEn: "2026-12-01 08:10",
    primeraConsultaEn: null,
    estadoObservacion: "revisada",
    revisadaEn: "2026-12-01 18:00",
    correccionesObservacion: 0,
    situacion: "cuenta",
    uso: evaluarUso(base),
    carga: evaluarCarga(obs),
    navegacion: evaluarNavegacion(obs),
    ...cambios,
  };
};

// Lector mínimo de CSV entrecomillado, para revisar columna por columna.
function leer(csv: string) {
  const filas = [...csv.slice(1).matchAll(/((?:"(?:[^"]|"")*",?)+)\r\n/g)].map((m) =>
    [...m[1].matchAll(/"((?:[^"]|"")*)"/g)].map((c) => c[1].replaceAll('""', '"')),
  );
  const [encabezados, ...resto] = filas;
  return resto.map((f) => Object.fromEntries(encabezados.map((e, i) => [e, f[i]])));
}

describe("fórmulas", () => {
  it.each([
    "=1+1",
    "+52",
    "-2",
    "@SUM(A1)",
    "  =HYPERLINK(1)",
    "\t=1",
    "\r=1",
    "\n=1",
    "＝1+1",
    '=cmd|" /C calc"!A0',
  ])("%j se escribe como texto", (texto) => {
    expect(celda(texto).startsWith(`"'`)).toBe(true);
  });

  it("no altera textos normales, fechas ni números", () => {
    expect(celda("Llamar a las 5")).toBe('"Llamar a las 5"');
    expect(celda("2026-12-01")).toBe('"2026-12-01"');
    expect(celda(0)).toBe('"0"');
  });

  it("las comillas no permiten salir de la celda", () => {
    expect(celda('x","=1')).toBe('"x"",""=1"');
  });

  it("protege todos los textos libres de una fila", () => {
    const [f] = leer(
      generarCsv([
        fila({
          motivoNoElegible: "=A",
          correcciones: [{ elegibleCorregido: false, motivo: "=B", creadaEn: "" }],
          exclusion: { motivo: "=C", creadaEn: "" },
          seguimientos: [{ accion: "=D", responsable: "mostrador" }],
          observacion: {
            ...observacion,
            ayuda: "navegacion",
            pasoAyuda: "=E",
            incidente: "=F",
            explicacion: "=G",
          },
        }),
      ]),
    );

    expect([
      f.motivo_no_elegible,
      f.motivo_correccion_elegibilidad,
      f.motivo_exclusion,
      f.acciones,
      f.paso_ayuda,
      f.incidente,
      f.explicacion,
    ]).toEqual(["'=A", "'=B", "'=C", "'=D", "'=E", "'=F", "'=G"]);
  });
});

describe("archivo", () => {
  it("empieza con la marca UTF-8, usa CRLF y una fila por jornada", () => {
    const csv = generarCsv([fila(), fila({ id: "k", fecha: "2026-12-02" })]);

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.endsWith('"\r\n')).toBe(true);
    expect(leer(csv)).toHaveLength(2);
  });

  it("cada fila tiene las columnas del encabezado, aun con saltos de línea", () => {
    const [f] = leer(generarCsv([fila()]));

    expect(Object.keys(f)).toEqual(ENCABEZADOS);
    expect(f.explicacion).toBe('Dijo "mañana", sin hora\nSegunda línea');
  });

  it("distingue faltante de cero y de «no»", () => {
    const [f] = leer(generarCsv([fila()]));

    expect(f).toMatchObject({
      consulto: "no",
      identifico_folio: "faltante",
      minutos_preparacion: "0",
      minutos_correccion: "faltante",
      minutos_total: "faltante",
      incidente: "faltante",
      paso_ayuda: "no aplica",
      carga_hasta_20_minutos: "faltante",
      seguimientos: "0",
    });
  });

  it("sin observación revisada, sus datos salen como faltantes", () => {
    const [f] = leer(generarCsv([fila({ observacion: null, estadoObservacion: "borrador" })]));

    expect(f.observacion).toBe("borrador");
    for (const columna of ["consulto", "identifico_folio", "tipo_ayuda", "minutos_permisos"]) {
      expect(f[columna]).toBe("faltante");
    }
  });

  it("una jornada que no cuenta muestra su motivo y no lleva resultados", () => {
    const [f] = leer(
      generarCsv([
        fila({ situacion: "excluida", exclusion: { motivo: "Error", creadaEn: "2026-12-01 19:00" } }),
      ]),
    );

    expect(f).toMatchObject({
      cuenta: "no",
      excluida: "si",
      motivo_exclusion: "Error",
      uso_completo: "no aplica",
      carga_hasta_20_minutos: "no aplica",
    });
  });

  it("no tiene columnas de personas ni identificadores", () => {
    expect(ENCABEZADOS.join(",")).not.toMatch(/nombre|telefono|domicilio|usuario|acceso_id|\bid\b/);
  });
});

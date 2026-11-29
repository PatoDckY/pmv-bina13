import { describe, expect, it } from "vitest";

import {
  coincide,
  errorSinExplicar,
  esquemaCorreccionObservacion,
  faltantes,
  MINUTOS_MAXIMOS,
  revisarObservacion,
  SIN_RESPUESTAS,
  type ValoresObservacion,
} from "@/features/observaciones/model/reglas";

const completos: ValoresObservacion = {
  consulta: true,
  folio: false,
  ayuda: "ninguna",
  pasoAyuda: "",
  minutosPreparacion: "0",
  minutosCorreccion: "0",
  minutosPermisos: "0",
  fallaAcceso: false,
  incidente: "",
  explicacion: "",
};

const datos = (cambios: Partial<ValoresObservacion> = {}) => {
  const revision = revisarObservacion({ ...completos, ...cambios });
  if (!revision.ok) throw new Error(revision.error);
  return revision.datos;
};
const error = (cambios: Record<string, unknown>) => {
  const revision = revisarObservacion({ ...completos, ...cambios });
  return revision.ok ? null : revision.error;
};

describe("dato faltante", () => {
  it("nada viene elegido y lo vacío queda en null, no en «no» ni en cero", () => {
    const revision = revisarObservacion(SIN_RESPUESTAS);

    expect(revision.ok).toBe(true);
    if (revision.ok) {
      expect(Object.values(revision.datos)).toEqual(Array(10).fill(null));
    }
    expect(faltantes(SIN_RESPUESTAS)).toHaveLength(7);
  });

  it("el cero y el «no» sí son valores", () => {
    expect(datos()).toMatchObject({ folio: false, minutosPreparacion: 0, fallaAcceso: false });
    expect(faltantes(datos())).toEqual([]);
    expect(faltantes(completos)).toEqual([]);
  });

  it("los espacios no cuentan como respuesta", () => {
    expect(datos({ minutosPermisos: "  " }).minutosPermisos).toBeNull();
    expect(faltantes({ ...completos, minutosPermisos: "  " })).toEqual(["Minutos de permisos"]);
  });

  it("el paso, el incidente y la explicación no cuentan como faltantes", () => {
    expect(faltantes(datos({ ayuda: "navegacion" }))).toEqual([]);
  });
});

describe("minutos", () => {
  it.each(["0", "7", String(MINUTOS_MAXIMOS)])("admite %s", (n) => {
    expect(datos({ minutosCorreccion: n }).minutosCorreccion).toBe(Number(n));
  });

  it.each(["-1", "1.5", "1e3", "diez", String(MINUTOS_MAXIMOS + 1), "9".repeat(40)])(
    "rechaza %s sin recortarlo",
    (n) => {
      expect(error({ minutosCorreccion: n })).toContain("minutos de corrección");
    },
  );
});

describe("textos", () => {
  const campos = ["incidente", "explicacion", "pasoAyuda"] as const;

  it.each(campos)("%s admite 300 caracteres y rechaza 301 sin recortar", (campo) => {
    const base = { ayuda: "navegacion" as const };
    expect(datos({ ...base, [campo]: "ñ".repeat(300) })[campo]).toHaveLength(300);
    expect(error({ ...base, [campo]: "a".repeat(301) })).toContain("300");
  });

  it.each(campos)("%s rechaza signos o invisibles", (campo) => {
    for (const texto of ["...", "​"]) {
      expect(error({ ayuda: "navegacion", [campo]: texto })).toContain("letra o un número");
    }
  });

  it("el paso se descarta si no hubo ayuda", () => {
    for (const ayuda of ["", "ninguna"] as const) {
      expect(datos({ ayuda, pasoAyuda: "Paso 2" }).pasoAyuda).toBeNull();
    }
    expect(datos({ ayuda: "decision_dictada", pasoAyuda: " Paso 2 " }).pasoAyuda).toBe("Paso 2");
  });

  it("rechaza valores que no son del formato", () => {
    expect(error({ ayuda: "otra" })).not.toBeNull();
    expect(error({ consulta: "si" })).not.toBeNull();
  });
});

describe("revisar", () => {
  it("completa no exige explicación", () => {
    expect(errorSinExplicar(datos(), "revisar")).toBeNull();
  });

  it("con faltantes los nombra y exige explicarlos", () => {
    const incompleta = datos({ consulta: null, minutosPermisos: "" });

    expect(errorSinExplicar(incompleta, "revisar")).toContain(
      "Consultó la vista, Minutos de permisos",
    );
    expect(errorSinExplicar({ ...incompleta, explicacion: "No se midió" }, "revisar")).toBeNull();
  });
});

describe("comparar lo enviado con lo guardado", () => {
  const guardados = datos({ explicacion: "Nota" });

  it("ignora los espacios y el paso que no aplica", () => {
    const escrito = { ...completos, explicacion: "  Nota ", pasoAyuda: "x", minutosPermisos: "00" };

    expect(coincide(escrito, guardados)).toBe(true);
  });

  it.each([
    { explicacion: "Otra" },
    { explicacion: "" },
    { consulta: null },
    { minutosPermisos: "" },
    { minutosPermisos: "mal" },
  ])("distingue %o", (cambio) => {
    expect(coincide({ ...completos, explicacion: "Nota", ...cambio }, guardados)).toBe(false);
  });
});

describe("corrección", () => {
  const leer = (motivo: string) =>
    esquemaCorreccionObservacion.safeParse({ valores: {}, numero: 1, motivo });

  it("exige un motivo de 1 a 300 caracteres", () => {
    expect(leer("Se anotó mal").success).toBe(true);
    for (const motivo of ["", "  ", "--", "a".repeat(301)]) {
      expect(leer(motivo).success).toBe(false);
    }
  });
});

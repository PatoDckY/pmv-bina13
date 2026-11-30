import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { Situacion, Uso } from "@/features/indicadores/model/calculo";
import { lugaresDeNegocio, type ReporteIndicadores } from "@/features/indicadores/model/vista";
import { AvanceJornadas } from "@/features/indicadores/view/components/avance-jornadas";

const jornada = (
  fecha: string,
  resultado: Uso["resultado"] = "completo",
  situacion: Situacion = "cuenta",
  negocio = "NEG-A",
) => ({
  negocio,
  fecha,
  fechaTexto: `día ${fecha}`,
  situacion,
  uso: { resultado } as Uso,
});

const negocio = (abierta: boolean | null) => ({
  negocio: "NEG-A",
  ventana: abierta === null ? null : { inicio: "2026-01-05", fin: "2026-01-18", abierta },
});

const estados = (...args: Parameters<typeof lugaresDeNegocio>) =>
  lugaresDeNegocio(...args).map((l) => l.estado);

describe("lugares de las jornadas de un negocio", () => {
  it("sin jornadas, los cinco están por registrar", () => {
    expect(estados(negocio(null), [])).toEqual(Array(5).fill("por_registrar"));
  });

  it("ocupan lugar en orden de fecha, con su resultado", () => {
    const lugares = lugaresDeNegocio(negocio(true), [
      jornada("2026-01-07", "faltante"),
      jornada("2026-01-05"),
      jornada("2026-01-06", "incompleto"),
    ]);

    expect(lugares.map((l) => l.estado)).toEqual([
      "completo",
      "incompleto",
      "faltante",
      "por_registrar",
      "por_registrar",
    ]);
    expect(lugares[0].fechaTexto).toBe("día 2026-01-05");
    expect(lugares[3].fechaTexto).toBeNull();
  });

  it("las excluidas, las que no cuentan y las de otro negocio no ocupan lugar", () => {
    const resultado = estados(negocio(true), [
      jornada("2026-01-05", "completo", "excluida"),
      jornada("2026-01-06", "completo", "no_elegible"),
      jornada("2026-01-20", "completo", "fuera_de_ventana"),
      jornada("2026-01-07", "completo", "despues_de_la_quinta"),
      jornada("2026-01-08", "completo", "cuenta", "NEG-B"),
      jornada("2026-01-09", "incompleto"),
    ]);

    expect(resultado).toEqual(["incompleto", ...Array(4).fill("por_registrar")]);
  });

  it("con la ventana cerrada, los vacíos lo dicen", () => {
    expect(estados(negocio(false), [jornada("2026-01-05")])).toEqual([
      "completo",
      ...Array(4).fill("ventana_cerrada"),
    ]);
  });

  it("nunca hay más de cinco", () => {
    const seis = ["05", "06", "07", "08", "09", "10"].map((d) => jornada(`2026-01-${d}`));

    expect(estados(negocio(true), seis)).toHaveLength(5);
  });

  it("cada estado se lee en texto", () => {
    const reporte = {
      negocios: [{ ...negocio(false), ventanaTexto: "ventana" }],
      jornadas: [
        jornada("2026-01-05"),
        jornada("2026-01-06", "incompleto"),
        jornada("2026-01-07", "faltante"),
      ],
    } as unknown as ReporteIndicadores;
    const html = renderToStaticMarkup(<AvanceJornadas reporte={reporte} />);

    for (const texto of ["Completa", "Incompleta", "Faltante", "Ventana cerrada"]) {
      expect(html).toContain(`>${texto}<`);
    }
  });
});

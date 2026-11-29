import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Correcciones } from "@/features/jornadas/view/components/correcciones";
import { JornadasDelPiloto } from "@/features/indicadores/view/components/jornadas-del-piloto";
import { Exclusion } from "@/features/jornadas/view/components/exclusion";
import { FichaJornada } from "@/features/jornadas/view/components/ficha-jornada";
import { ObservacionRevisada } from "@/features/observaciones/view/components/observacion-revisada";
import { ListaPedidos } from "@/features/pedidos/view/components/lista-pedidos";
import { Historial } from "@/features/seguimientos/view/components/historial";

// Una palabra sin espacios no debe ensanchar la página en celular. Aquí se revisa
// que cada texto libre lleve `wrap-anywhere`; `break-words` no basta dentro de una
// rejilla. El ancho real se comprueba en el navegador.
const LARGA = "a".repeat(60);
const claseDe = (html: string) =>
  html.match(new RegExp(`class="([^"]*)"[^<>]*>(?:[^<]|<!-- -->)*${LARGA}`))?.[1];

const jornada = {
  id: "j",
  negocio: "NEG-A",
  fecha: "2026-01-05",
  origen: "ensayo",
  elegible: false,
  motivo: LARGA,
  preparada: false,
  versionApp: "0.3.0",
  registradaTexto: "5 ene 2026",
  preparadaTexto: null,
  actualizadaTexto: null,
  correcciones: [],
} as never;

describe("palabras largas sin espacios", () => {
  it("la acción de un seguimiento se parte", () => {
    const html = renderToStaticMarkup(
      <Historial
        seguimientos={[
          {
            id: "s",
            accion: LARGA,
            responsable: "mostrador",
            estadoPedido: "pendiente",
            registradoTexto: "5 ene 2026, 10:00",
          },
        ]}
      />,
    );

    expect(claseDe(html)).toContain("wrap-anywhere");
  });

  it("el motivo, la corrección y la nota del equipo se parten", () => {
    const vistas = [
      <FichaJornada key="f" jornada={jornada} />,
      <Correcciones
        key="c"
        historial={[{ id: "c", motivo: LARGA, elegibleCorregido: true, registradaTexto: "hoy" }]}
        controles={{ abierta: false } as never}
      />,
      <ListaPedidos
        key="p"
        preparada
        pedidos={[
          {
            id: "p",
            folio: "A-1",
            cantidad: null,
            estado: null,
            nota: LARGA,
            actualizadoTexto: null,
            actualizadoLocal: "",
          }
        ]}
        controles={{} as never}
      />,
    ];

    for (const vista of vistas) {
      expect(claseDe(renderToStaticMarkup(vista))).toContain("wrap-anywhere");
    }
  });

  it("los textos de la observación se parten y no se recortan", () => {
    const datos = {
      consulta: null,
      folio: null,
      ayuda: "navegacion",
      pasoAyuda: LARGA,
      minutosPreparacion: null,
      minutosCorreccion: null,
      minutosPermisos: null,
      fallaAcceso: null,
      incidente: LARGA,
      explicacion: LARGA,
    } as const;
    const html = renderToStaticMarkup(
      <ObservacionRevisada
        observacion={{
          datos,
          version: "",
          guardadaTexto: "hoy",
          revisadaTexto: "hoy",
          correcciones: [{ numero: 1, datos, motivo: LARGA, registradaTexto: "hoy" }],
        }}
        controles={{ abierta: false } as never}
      />,
    ).replaceAll("<!-- -->", "");
    // Cada elemento que contiene el texto debe poder partirlo.
    const clases = [...html.matchAll(new RegExp(`class="([^"]*)">[^<]*${LARGA}`, "g"))];

    expect(clases).toHaveLength(7);
    for (const [, clase] of clases) expect(clase).toContain("wrap-anywhere");
  });

  it("los motivos de exclusión y corrección se parten en indicadores", () => {
    const jornadaPiloto = {
      id: "j",
      negocio: "NEG-A",
      fechaTexto: "hoy",
      elegible: true,
      situacion: "excluida",
      exclusion: { motivo: LARGA, creadaEn: "" },
      correcciones: [{ elegibleCorregido: false, motivo: LARGA, creadaEn: "" }],
    } as never;
    const vistas = [
      <JornadasDelPiloto key="l" jornadas={[jornadaPiloto]} />,
      <Exclusion
        key="e"
        exclusion={{ motivo: LARGA, registradaTexto: "hoy" }}
        controles={{} as never}
      />,
    ];

    for (const vista of vistas) {
      const html = renderToStaticMarkup(vista).replaceAll("<!-- -->", "");
      const clases = [...html.matchAll(new RegExp(`class="([^"]*)">[^<]*${LARGA}`, "g"))];

      expect(clases.length).toBeGreaterThan(0);
      for (const [, clase] of clases) expect(clase).toContain("wrap-anywhere");
    }
  });

  it("la nota se separa de su etiqueta", () => {
    const html = renderToStaticMarkup(
      <ListaPedidos
        preparada
        pedidos={[
          {
            id: "p",
            folio: "A-1",
            cantidad: null,
            estado: null,
            nota: "sin dato",
            actualizadoTexto: null,
            actualizadoLocal: "",
          },
        ]}
        controles={{} as never}
      />,
    );

    expect(html.replaceAll("<!-- -->", "")).toContain("Nota: sin dato");
  });
});

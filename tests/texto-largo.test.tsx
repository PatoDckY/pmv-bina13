import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Correcciones } from "@/features/jornadas/view/components/correcciones";
import { FichaJornada } from "@/features/jornadas/view/components/ficha-jornada";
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
});

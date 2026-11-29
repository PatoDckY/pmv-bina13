import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SIN_RESPUESTAS } from "@/features/observaciones/model/reglas";
import type { ObservacionVista } from "@/features/observaciones/model/vista";
import { ObservacionScreen } from "@/features/observaciones/view/observacion.screen";

// La pantalla se prueba con el estado que dejan los ViewModels.
const borrador = vi.hoisted(() => ({ actual: {} as Record<string, unknown> }));
vi.mock("@/features/observaciones/viewmodel/use-borrador", () => ({
  useBorrador: () => borrador.actual,
}));
vi.mock("@/features/observaciones/viewmodel/use-correccion-observacion", () => ({
  useCorreccionObservacion: () => ({ abierta: false }),
}));

const revisada: ObservacionVista = {
  datos: {
    consulta: false,
    folio: null,
    ayuda: null,
    pasoAyuda: null,
    minutosPreparacion: null,
    minutosCorreccion: null,
    minutosPermisos: null,
    fallaAcceso: null,
    incidente: null,
    explicacion: "De otra persona",
  },
  version: "",
  guardadaTexto: "hoy",
  revisadaTexto: "hoy",
  correcciones: [],
};
const pantalla = () =>
  renderToStaticMarkup(<ObservacionScreen jornadaId="j" observacion={revisada} />);

describe("otra persona revisa mientras hay texto sin guardar", () => {
  it("lo escrito se ve tal cual, con un botón para descartarlo", () => {
    borrador.actual = {
      sinGuardar: true,
      valores: { ...SIN_RESPUESTAS, minutosPermisos: "doce", incidente: "Mi texto sin guardar" },
    };

    const html = pantalla();

    expect(html).toContain("Tus cambios sin guardar");
    expect(html).toContain("Mi texto sin guardar");
    // También lo que no pasaría la validación.
    expect(html).toContain("doce");
    expect(html).toContain("Descartar mis cambios");
  });

  it("sin cambios pendientes no aparece", () => {
    borrador.actual = { sinGuardar: false, valores: SIN_RESPUESTAS };

    expect(pantalla()).not.toContain("Tus cambios sin guardar");
  });
});

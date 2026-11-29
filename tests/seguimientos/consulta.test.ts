import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { registrarConsultaAccion } from "@/features/seguimientos/actions/seguimiento.actions";
import { useRegistroConsulta } from "@/features/seguimientos/viewmodel/use-registro-consulta";

// Se ejecuta el efecto a mano: React solo lo corre cuando la vista está montada y
// visible, nunca al precargar ni al preparar la página en el servidor.
const efectos = vi.hoisted(() => [] as (() => void | (() => void))[]);
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (efecto: () => void) => efectos.push(efecto),
  startTransition: (tarea: () => unknown) => void tarea(),
}));
vi.mock("next/navigation", () => ({ unstable_rethrow: () => {} }));
vi.mock("@/features/seguimientos/actions/seguimiento.actions", () => ({
  registrarConsultaAccion: vi.fn(async () => ({ ok: true })),
}));

let alCambiar: (() => void) | undefined;
const documento = {
  visibilityState: "visible",
  addEventListener: (_: string, f: () => void) => (alCambiar = f),
  removeEventListener: () => (alCambiar = undefined),
};

beforeEach(() => {
  efectos.length = 0;
  alCambiar = undefined;
  documento.visibilityState = "visible";
  vi.mocked(registrarConsultaAccion).mockClear();
  vi.stubGlobal("document", documento);
  vi.stubGlobal("requestAnimationFrame", (f: () => void) => (f(), 1));
  vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => vi.unstubAllGlobals());

describe("registro de la primera consulta", () => {
  it("no avisa solo por preparar la pantalla", () => {
    useRegistroConsulta("jornada-1");

    expect(registrarConsultaAccion).not.toHaveBeenCalled();
  });

  it("avisa cuando la vista se muestra", () => {
    useRegistroConsulta("jornada-1");
    efectos[0]();

    expect(registrarConsultaAccion).toHaveBeenCalledExactlyOnceWith("jornada-1");
  });

  it("espera si la pestaña está oculta", () => {
    documento.visibilityState = "hidden";
    useRegistroConsulta("jornada-1");
    efectos[0]();
    expect(registrarConsultaAccion).not.toHaveBeenCalled();

    documento.visibilityState = "visible";
    alCambiar?.();

    expect(registrarConsultaAccion).toHaveBeenCalledOnce();
  });

  it("sin jornada no avisa", () => {
    useRegistroConsulta(null);
    efectos[0]();

    expect(registrarConsultaAccion).not.toHaveBeenCalled();
  });
});

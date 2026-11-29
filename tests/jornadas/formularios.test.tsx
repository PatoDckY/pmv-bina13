import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ControlesPedidos } from "@/features/pedidos/model/formularios";
import { revisarPedido } from "@/features/pedidos/model/reglas";
import { FormularioPedido } from "@/features/pedidos/view/components/formulario-pedido";
import { useEnvio } from "@/shared/lib/use-envio";

// Sustituto mínimo de los hooks: permite ejecutar la limpieza que React corre al
// ocultar una página, sin agregar una librería de pruebas de pantallas.
const react = vi.hoisted(() => ({
  estados: [] as unknown[],
  limpiezas: [] as (() => void)[],
  pendientes: [] as Promise<unknown>[],
  simular: false,
}));
vi.mock("react", async (original) => {
  const real = await original<typeof import("react")>();
  return {
    ...real,
    useState: (inicial: unknown) => {
      if (!react.simular) return real.useState(inicial);
      const i = react.estados.push(inicial) - 1;
      return [inicial, (valor: unknown) => (react.estados[i] = valor)];
    },
    useRef: (inicial: unknown) =>
      react.simular ? { current: inicial } : real.useRef(inicial),
    useLayoutEffect: (efecto: () => () => void) => {
      if (react.simular) react.limpiezas.push(efecto());
    },
    useTransition: () =>
      react.simular
        ? [false, (tarea: () => Promise<unknown>) => react.pendientes.push(tarea())]
        : real.useTransition(),
  };
});
vi.mock("next/navigation", () => ({ unstable_rethrow: () => {} }));

const salirDeLaPagina = () => react.limpiezas.forEach((limpiar) => limpiar());
const errorVisible = () => react.estados[0];
const fallo = async () => ({ ok: false as const, error: "Algo salió mal" });

describe("errores al salir de una página", () => {
  beforeEach(() => {
    Object.assign(react, { estados: [], limpiezas: [], pendientes: [], simular: true });
  });

  it("se borra el error mostrado", async () => {
    useEnvio().enviar(fallo);
    await Promise.all(react.pendientes);
    expect(errorVisible()).toBe("Algo salió mal");

    salirDeLaPagina();

    expect(errorVisible()).toBeNull();
  });

  it("ignora la respuesta que llega después de salir", async () => {
    const alTerminar = vi.fn();
    let responder!: () => void;
    const lenta = () =>
      new Promise<Awaited<ReturnType<typeof fallo>>>((resolver) => {
        responder = () => resolver({ ok: false, error: "Tarde" });
      });

    useEnvio().enviar(lenta, alTerminar);
    salirDeLaPagina();
    responder();
    await Promise.all(react.pendientes);

    expect(errorVisible()).toBeNull();
    expect(alTerminar).not.toHaveBeenCalled();
  });

  it("tampoco muestra después un fallo de conexión", async () => {
    let cortar!: () => void;
    const cortada = () =>
      new Promise<never>((_, rechazar) => {
        cortar = () => rechazar(new Error("red"));
      });

    useEnvio().enviar(cortada);
    salirDeLaPagina();
    cortar();
    await Promise.all(react.pendientes);

    expect(errorVisible()).toBeNull();
  });
});

describe("campos que no recortan", () => {
  beforeEach(() => {
    react.simular = false;
  });

  const controles = {
    editando: "nuevo",
    valores: { folio: "", cantidad: "", estado: "", actualizado: "", nota: "" },
    pideNota: false,
    error: null,
    guardando: false,
  } as unknown as ControlesPedidos;

  it("folio y cantidad no limitan lo que se escribe", () => {
    const html = renderToStaticMarkup(
      <FormularioPedido preparada={false} controles={controles} />,
    );

    expect(html.match(/<input/g)).toHaveLength(3);
    expect(html.toLowerCase()).not.toContain("maxlength");
  });

  const pedido = (cambios: Record<string, string>) =>
    revisarPedido(
      {
        folio: "A-1",
        cantidad: "2",
        estado: "pendiente",
        actualizado: "2026-01-05T09:00",
        nota: "",
        ...cambios,
      },
      new Date("2026-03-01T00:00:00Z"),
    );

  it("12000 se rechaza con el mensaje de cantidad, no se guarda como 1200", () => {
    expect(pedido({ cantidad: "12000" })).toMatchObject({
      ok: false,
      error: expect.stringContaining("de 1 a 9999"),
    });
    expect(pedido({ cantidad: "1".repeat(60) })).toMatchObject({
      error: expect.stringContaining("de 1 a 9999"),
    });
  });

  it("un folio de más de 20 caracteres se rechaza con su mensaje", () => {
    for (const largo of [21, 60]) {
      expect(pedido({ folio: "A".repeat(largo) })).toMatchObject({
        ok: false,
        error: expect.stringContaining("de 1 a 20 caracteres"),
      });
    }
  });
});

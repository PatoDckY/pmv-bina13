import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { hashearClave } from "@/core/auth/clave";
import { NOMBRE_COOKIE } from "@/core/auth/cookie";
import { ErrorPermiso } from "@/core/errors/errores";
import {
  cambiarEstadoAccion,
  crearAccesoAccion,
  restablecerClaveAccion,
} from "@/features/acceso/actions/panel.actions";
import { iniciarSesionAccion } from "@/features/acceso/actions/sesion.actions";
import * as panel from "@/features/acceso/model/acceso.service";
import {
  cerrarSesion,
  exigirRol,
  iniciarSesion,
  obtenerSesion,
} from "@/features/acceso/model/sesion.service";

import { base, galletas, NEG_A, NEG_B, nuevaFila, Redireccion } from "../apoyo/simulados";

vi.mock("@/features/acceso/model/acceso.repository", async () => {
  const { repositorioSimulado } = await import("../apoyo/simulados");
  return repositorioSimulado;
});
vi.mock("next/headers", async () => {
  const { cookiesSimuladas } = await import("../apoyo/simulados");
  return { cookies: async () => cookiesSimuladas };
});
vi.mock("next/navigation", async () => {
  const { Redireccion } = await import("../apoyo/simulados");
  return {
    redirect: (destino: string) => {
      throw new Redireccion(destino);
    },
  };
});
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/core/config/env", () => ({
  obtenerEntorno: () => ({ SESSION_SECRET: "s".repeat(32) }),
}));

const EQUIPO = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ENCARGADO_A = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ENCARGADO_B = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const CLAVE = "clave-de-prueba";
let hash: string;

beforeAll(async () => {
  hash = await hashearClave(CLAVE);
});

beforeEach(() => {
  galletas.clear();
  base.accesos = [
    nuevaFila({ id: EQUIPO, usuario: "equipo-01", rol: "equipo", negocioId: null, hashClave: hash }),
    nuevaFila({ id: ENCARGADO_A, usuario: "neg-a-01", rol: "encargado", negocioId: NEG_A, hashClave: hash }),
    nuevaFila({ id: ENCARGADO_B, usuario: "neg-b-01", rol: "encargado", negocioId: NEG_B, hashClave: hash }),
  ];
});

const entrar = (usuario: string, clave = CLAVE) => iniciarSesion({ usuario, clave });
const fila = (id: string) => base.accesos.find((a) => a.id === id)!;

describe("inicio de sesión", () => {
  it("con la contraseña correcta crea la sesión y envía a su página", async () => {
    await expect(entrar("neg-a-01")).resolves.toBe("/encargado");
    expect(galletas.has(NOMBRE_COOKIE)).toBe(true);

    galletas.clear();
    await expect(entrar("equipo-01")).resolves.toBe("/equipo");
  });

  it("con contraseña incorrecta o usuario inexistente no crea sesión", async () => {
    await expect(entrar("neg-a-01", "mala")).resolves.toBeNull();
    await expect(entrar("nadie-01")).resolves.toBeNull();
    expect(galletas.size).toBe(0);
  });

  it("rechaza un acceso desactivado aunque la contraseña sea correcta", async () => {
    fila(ENCARGADO_A).activo = false;

    await expect(entrar("neg-a-01")).resolves.toBeNull();
    expect(galletas.size).toBe(0);
  });

  it("muestra el mismo mensaje en todos los fallos", async () => {
    const enviar = (usuario: string, clave: string) => {
      const formulario = new FormData();
      formulario.set("usuario", usuario);
      formulario.set("clave", clave);
      return iniciarSesionAccion({ error: null, usuario: "" }, formulario);
    };
    fila(ENCARGADO_B).activo = false;

    const mensajes = [
      await enviar("neg-a-01", "mala"),
      await enviar("nadie-01", CLAVE),
      await enviar("neg-b-01", CLAVE),
    ].map((estado) => estado.error);

    expect(new Set(mensajes).size).toBe(1);
    expect(mensajes[0]).toContain("incorrectos");
  });

  it("bloquea tras 5 fallos, incluso con la contraseña correcta, y se libera al vencer", async () => {
    for (let i = 0; i < 5; i++) await entrar("neg-a-01", "mala");
    await expect(entrar("neg-a-01")).resolves.toBeNull();

    fila(ENCARGADO_A).bloqueadoHasta = Date.now() - 1;
    await expect(entrar("neg-a-01")).resolves.toBe("/encargado");
    expect(fila(ENCARGADO_A).intentosFallidos).toBe(0);
  });
});

describe("sesión", () => {
  it("toma el rol y el negocio de la base, solo del acceso firmado", async () => {
    await entrar("neg-a-01");

    await expect(obtenerSesion()).resolves.toMatchObject({
      rol: "encargado",
      negocio: { id: NEG_A, codigo: "NEG-A" },
    });
  });

  it("no acepta una cookie alterada para ver otro negocio", async () => {
    await entrar("neg-a-01");
    const [, firma] = galletas.get(NOMBRE_COOKIE)!.split(".");
    const falso = Buffer.from(
      JSON.stringify({ accesoId: ENCARGADO_B, version: 1, expira: 9_999_999_999 }),
    ).toString("base64url");
    galletas.set(NOMBRE_COOKIE, `${falso}.${firma}`);

    await expect(obtenerSesion()).resolves.toBeNull();
  });

  it.each([
    ["restablecer la contraseña", () => panel.restablecerClave({ accesoId: EQUIPO, usuario: "equipo-01", rol: "equipo" }, ENCARGADO_A)],
    ["desactivar el acceso", () => panel.cambiarEstadoAcceso({ accesoId: EQUIPO, usuario: "equipo-01", rol: "equipo" }, ENCARGADO_A, false)],
    ["cerrar sesión", () => cerrarSesion()],
  ])("deja de valer al %s", async (_caso, operacion) => {
    await entrar("neg-a-01");
    const copia = galletas.get(NOMBRE_COOKIE)!;

    await operacion();
    galletas.set(NOMBRE_COOKIE, copia); // alguien conserva la cookie anterior

    await expect(obtenerSesion()).resolves.toBeNull();
  });

  it("sin sesión, una página protegida envía al inicio", async () => {
    await expect(exigirRol("equipo")).rejects.toEqual(new Redireccion("/"));
  });
});

describe("un encargado no entra al panel ni ve otro negocio", () => {
  beforeEach(async () => {
    await entrar("neg-a-01");
  });

  it("la página del equipo lo envía a la suya", async () => {
    await expect(exigirRol("equipo")).rejects.toEqual(new Redireccion("/encargado"));
  });

  it("las acciones del panel no cambian nada", async () => {
    const antes = structuredClone(base.accesos);

    for (const accion of [
      () => crearAccesoAccion(NEG_B),
      () => restablecerClaveAccion(ENCARGADO_B),
      () => cambiarEstadoAccion(ENCARGADO_B, false),
    ]) {
      await expect(accion()).rejects.toEqual(new Redireccion("/encargado"));
    }
    expect(base.accesos).toEqual(antes);
  });

  it("los servicios también lo rechazan", async () => {
    const actor = (await obtenerSesion())!;

    await expect(panel.obtenerPanel(actor)).rejects.toThrow(ErrorPermiso);
    await expect(panel.crearAccesoEncargado(actor, NEG_B)).rejects.toThrow(ErrorPermiso);
    await expect(panel.restablecerClave(actor, ENCARGADO_B)).rejects.toThrow(ErrorPermiso);
    await expect(panel.cambiarEstadoAcceso(actor, ENCARGADO_B, false)).rejects.toThrow(ErrorPermiso);
  });
});

describe("panel del equipo", () => {
  beforeEach(async () => {
    await entrar("equipo-01");
  });

  it("crea un encargado con una contraseña que sirve para entrar", async () => {
    const resultado = await crearAccesoAccion(NEG_A);
    if (!resultado.ok) throw new Error(resultado.error);

    expect(resultado.credencial.usuario).toBe("neg-a-02");
    expect(base.accesos.at(-1)!.hashClave).not.toContain(resultado.credencial.clave);
    galletas.clear();
    await expect(entrar("neg-a-02", resultado.credencial.clave)).resolves.toBe("/encargado");
  });

  it("no entrega hashes a la pantalla", async () => {
    const grupos = await panel.obtenerPanel((await obtenerSesion())!);

    expect(JSON.stringify(grupos)).not.toContain("scrypt$");
  });

  it("no permite desactivar ni restablecer el acceso propio", async () => {
    await expect(cambiarEstadoAccion(EQUIPO, false)).resolves.toMatchObject({ ok: false });
    await expect(restablecerClaveAccion(EQUIPO)).resolves.toMatchObject({ ok: false });
    expect(fila(EQUIPO).activo).toBe(true);
  });

  it("rechaza datos mal formados", async () => {
    await expect(crearAccesoAccion("no-es-id")).resolves.toMatchObject({ ok: false });
    await expect(cambiarEstadoAccion(ENCARGADO_A, "false")).resolves.toMatchObject({ ok: false });
  });
});

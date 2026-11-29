import { DrizzleQueryError } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { hashearClave } from "@/core/auth/clave";
import { NOMBRE_COOKIE } from "@/core/auth/cookie";
import { describirError } from "@/core/errors/registro";
import {
  cambiarEstadoAccion,
  crearAccesoAccion,
  restablecerClaveAccion,
} from "@/features/acceso/actions/panel.actions";
import { cerrarSesionAccion, iniciarSesionAccion } from "@/features/acceso/actions/sesion.actions";
import * as repositorio from "@/features/acceso/model/acceso.repository";
import { estaDesactivado, type GrupoDeAccesos } from "@/features/acceso/model/panel";
import { iniciarSesion } from "@/features/acceso/model/sesion.service";

import { base, galletas, NEG_A, nuevaFila } from "../apoyo/simulados";

// Cada función del repositorio simulado se envuelve para poder hacerla fallar.
vi.mock("@/features/acceso/model/acceso.repository", async () => {
  const { repositorioSimulado } = await import("../apoyo/simulados");
  return Object.fromEntries(
    Object.entries(repositorioSimulado).map(([nombre, funcion]) => [nombre, vi.fn(funcion)]),
  );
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
const ENCARGADO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const CLAVE = "clave-de-prueba";
const HASH_SENSIBLE = "scrypt$32768$8$3$sal-secreta$hash-secreto";
const CONSULTA = 'update "accesos" set "hash_clave" = $1 where "usuario" = $2';
let hash: string;

// Como el error real: el mensaje lleva la consulta y sus parámetros.
function errorDeBase() {
  const causa = Object.assign(new Error(`duplicate key (${HASH_SENSIBLE}) ${CLAVE}`), {
    name: "NeonDbError",
    code: "23505",
    detail: `Key (usuario)=(neg-a-01) ${HASH_SENSIBLE}`,
  });
  return new DrizzleQueryError(CONSULTA, [HASH_SENSIBLE, "neg-a-01", CLAVE], causa);
}

const espiarRegistro = () => vi.spyOn(console, "error").mockImplementation(() => {});
let registro: ReturnType<typeof espiarRegistro>;

beforeAll(async () => {
  hash = await hashearClave(CLAVE);
});

beforeEach(async () => {
  registro = espiarRegistro();
  galletas.clear();
  base.accesos = [
    nuevaFila({ id: EQUIPO, usuario: "equipo-01", rol: "equipo", negocioId: null, hashClave: hash }),
    nuevaFila({ id: ENCARGADO, usuario: "neg-a-01", rol: "encargado", negocioId: NEG_A, hashClave: hash }),
  ];
  await iniciarSesion({ usuario: "equipo-01", clave: CLAVE });
});

afterEach(() => registro.mockRestore());

function comprobarRegistroSeguro() {
  expect(registro).toHaveBeenCalledOnce();
  const escrito = registro.mock.calls[0].map(String).join(" ");

  expect(escrito).toContain("ErrorDeConsulta <- NeonDbError(23505)");
  for (const sensible of ["scrypt", "secreto", CLAVE, "neg-a-01", "update", "hash_clave", "params"]) {
    expect(escrito).not.toContain(sensible);
  }
}

const formularioDeInicio = () => {
  const formulario = new FormData();
  formulario.set("usuario", "neg-a-01");
  formulario.set("clave", CLAVE);
  return formulario;
};

describe("registro de errores", () => {
  it("el error de prueba sí contiene los datos sensibles", () => {
    expect(errorDeBase().message).toContain(HASH_SENSIBLE);
  });

  it.each([
    ["crear un acceso", () => repositorio.insertarAcceso, () => crearAccesoAccion(NEG_A)],
    ["restablecer", () => repositorio.guardarClave, () => restablecerClaveAccion(ENCARGADO)],
    ["desactivar", () => repositorio.guardarActivo, () => cambiarEstadoAccion(ENCARGADO, false)],
    [
      "iniciar sesión",
      () => repositorio.reservarIntento,
      () => iniciarSesionAccion({ error: null, usuario: "" }, formularioDeInicio()),
    ],
  ])("al fallar %s anota solo tipo y código", async (_caso, funcion, accion) => {
    vi.mocked(funcion() as () => Promise<unknown>).mockRejectedValueOnce(errorDeBase());

    await accion();

    comprobarRegistroSeguro();
  });

  it("no escribe lo que no sea un identificador", () => {
    const raro = Object.assign(new Error("x"), { name: HASH_SENSIBLE, code: "dos palabras" });

    expect(describirError(raro)).toBe("Error");
    expect(describirError(HASH_SENSIBLE)).toBe("error desconocido");
  });
});

describe("cerrar sesión con la base fallando", () => {
  it.each([
    ["al consultar la sesión", () => repositorio.buscarParaSesion],
    ["al invalidar las sesiones", () => repositorio.cerrarSesiones],
  ])("borra la cookie aunque falle %s", async (_caso, funcion) => {
    expect(galletas.has(NOMBRE_COOKIE)).toBe(true);
    vi.mocked(funcion() as () => Promise<unknown>).mockRejectedValueOnce(errorDeBase());

    await expect(cerrarSesionAccion()).resolves.toBeUndefined();

    expect(galletas.has(NOMBRE_COOKIE)).toBe(false);
    comprobarRegistroSeguro();
  });
});

describe("aviso de acceso desactivado", () => {
  const acceso = { id: "1", bloqueado: false, esPropio: false };
  const grupos: GrupoDeAccesos[] = [
    {
      negocio: null,
      accesos: [
        { ...acceso, usuario: "neg-a-01", activo: false },
        { ...acceso, usuario: "neg-a-02", activo: true },
      ],
    },
  ];

  it("solo aplica a un acceso que está desactivado", () => {
    expect(estaDesactivado(grupos, "neg-a-01")).toBe(true);
    expect(estaDesactivado(grupos, "neg-a-02")).toBe(false);
    expect(estaDesactivado(grupos, "neg-a-99")).toBe(false);
  });
});

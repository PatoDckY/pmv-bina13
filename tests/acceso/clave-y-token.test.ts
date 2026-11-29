import { describe, expect, it } from "vitest";

import { generarClave, hashearClave, verificarClave } from "@/core/auth/clave";
import { firmarToken, leerToken } from "@/core/auth/token";
import { esquemaCredenciales } from "@/features/acceso/model/esquemas";
import { PATRON_USUARIO, siguienteUsuario } from "@/features/acceso/model/usuario";

describe("contraseñas", () => {
  it("acepta la correcta y rechaza la incorrecta", async () => {
    const hash = await hashearClave("clave-de-prueba");

    await expect(verificarClave("clave-de-prueba", hash)).resolves.toBe(true);
    await expect(verificarClave("clave-de-pruebA", hash)).resolves.toBe(false);
  });

  it("no guarda el texto y usa una sal distinta cada vez", async () => {
    const uno = await hashearClave("clave-de-prueba");
    const otro = await hashearClave("clave-de-prueba");

    expect(uno.startsWith("scrypt$")).toBe(true);
    expect(uno).not.toContain("clave-de-prueba");
    expect(uno).not.toBe(otro);
  });

  it("rechaza un hash dañado o en texto plano", async () => {
    await expect(verificarClave("x", "x")).resolves.toBe(false);
    await expect(verificarClave("x", "scrypt$1$2$3$aa$bb")).resolves.toBe(false);
  });

  it("genera contraseñas distintas, sin caracteres confusos", () => {
    const claves = new Set(Array.from({ length: 50 }, generarClave));

    expect(claves.size).toBe(50);
    for (const clave of claves) {
      expect(clave).toMatch(/^([a-hjkmnp-z2-9]{4}-){3}[a-hjkmnp-z2-9]{4}$/);
    }
  });
});

describe("token de sesión", () => {
  const secreto = "s".repeat(32);
  const datos = { accesoId: "abc", version: 1, expira: 1000 };

  it("se lee con el mismo secreto antes de caducar", () => {
    expect(leerToken(firmarToken(datos, secreto), secreto, 999)).toEqual(datos);
  });

  it("rechaza uno caducado, con otro secreto o alterado", () => {
    const token = firmarToken(datos, secreto);
    const [, firma] = token.split(".");
    const alterado = Buffer.from(JSON.stringify({ ...datos, accesoId: "otro" })).toString(
      "base64url",
    );

    expect(leerToken(token, secreto, 1000)).toBeNull();
    expect(leerToken(token, "t".repeat(32), 999)).toBeNull();
    expect(leerToken(`${alterado}.${firma}`, secreto, 999)).toBeNull();
    expect(leerToken("basura", secreto, 999)).toBeNull();
  });
});

describe("usuarios", () => {
  it("numera a partir del mayor existente de ese prefijo", () => {
    expect(siguienteUsuario("NEG-A", [])).toBe("neg-a-01");
    expect(siguienteUsuario("NEG-A", ["neg-a-01", "neg-a-03", "neg-b-09"])).toBe("neg-a-04");
    expect(siguienteUsuario("equipo", ["equipo-01"])).toMatch(PATRON_USUARIO);
  });

  it("normaliza lo escrito al iniciar sesión", () => {
    expect(esquemaCredenciales.parse({ usuario: "  NEG-A-01 ", clave: " x " })).toEqual({
      usuario: "neg-a-01",
      clave: "x",
    });
    expect(esquemaCredenciales.safeParse({ usuario: "", clave: "x" }).success).toBe(false);
  });
});

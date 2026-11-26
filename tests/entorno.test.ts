import { describe, expect, it } from "vitest";

import { validarEntorno } from "@/core/config/env-schema";

// Valores ficticios, solo para la prueba.
const valido = {
  DATABASE_URL: "postgresql://usuario:clave@ejemplo.invalid/base",
  SESSION_SECRET: "x".repeat(32),
};

describe("validarEntorno", () => {
  it("acepta variables con el formato esperado", () => {
    expect(validarEntorno(valido)).toEqual(valido);
  });

  it("nombra la variable inválida sin mostrar su valor", () => {
    const entrada = { ...valido, SESSION_SECRET: "secreto-corto" };

    expect(() => validarEntorno(entrada)).toThrow("SESSION_SECRET");
    expect(() => validarEntorno(entrada)).not.toThrow("secreto-corto");
  });
});

import { spawnSync } from "node:child_process";

import { describe, expect, it } from "vitest";

import vercel from "../vercel.json";

// Siempre con una dirección falsa en la variable: tiene prioridad sobre .env.local.
const ejecutar = (url: string) => {
  const r = spawnSync(process.execPath, ["scripts/destino.mjs"], {
    env: { ...process.env, DATABASE_URL: url },
    encoding: "utf8",
  });
  return { codigo: r.status, salida: r.stdout + r.stderr };
};

describe("npm run destino", () => {
  it("muestra el destino de la ventana sin usuario ni contraseña", () => {
    const { codigo, salida } = ejecutar(
      "postgresql://usuario_x:clave_x@ep-falso-123-pooler.c-9.ejemplo.invalid/base_x?sslmode=require",
    );

    expect(codigo).toBe(0);
    expect(salida).toContain("variable de esta ventana");
    expect(salida).toMatch(/Endpoint: ep-falso-123\r?\n/);
    expect(salida).toContain("c-9.ejemplo.invalid");
    expect(salida).toContain("base_x");
    expect(salida).not.toMatch(/usuario_x|clave_x|postgresql:/);
  });

  it("no repite un valor mal escrito", () => {
    for (const malo of ["clave_x sin formato", "https://usuario_x:clave_x@ejemplo.invalid"]) {
      const { codigo, salida } = ejecutar(malo);

      expect(codigo).toBe(1);
      expect(salida).toContain("DATABASE_URL no es");
      expect(salida).not.toMatch(/usuario_x|clave_x/);
    }
  });
});

describe("configuración de Vercel", () => {
  it("solo main publica y las funciones corren junto a la base", () => {
    expect(vercel.git.deploymentEnabled).toEqual({ "**": false, main: true });
    expect(vercel.regions).toEqual(["cle1"]);
  });
});

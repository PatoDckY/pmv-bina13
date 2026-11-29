// Configuración del recorrido contra la base local. Se usa con `npm run test:recorrido`.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      "server-only": fileURLToPath(new URL("./tests/apoyo/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/recorrido/**/*.recorrido.ts"],
    setupFiles: ["./tests/recorrido/neon-local.mjs"],
    fileParallelism: false,
    testTimeout: 30_000,
  },
});

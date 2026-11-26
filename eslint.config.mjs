import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Límites de la arquitectura: View → ViewModel → Actions → Service → Repository → DB.
// Ver docs/arquitectura.md.
const prohibir = (regex, message) => ({ regex, message });

const db = prohibir(
  "(^|/)core/db(/|$)|^drizzle-orm|^@neondatabase/",
  "Esta capa no accede a la base de datos; eso lo hacen los repositorios.",
);
const repositorios = prohibir("\\.repository(\\.ts)?$", "Solo los servicios usan repositorios.");
const servicios = prohibir(
  "\\.service(\\.ts)?$",
  "Esta capa no llama servicios directamente; pasa por una Server Action.",
);
const actions = prohibir(
  "(^|/)actions(/|$)",
  "Esta capa no usa Server Actions; eso lo hace el ViewModel.",
);
const viewmodel = prohibir(
  "(^|/)viewmodel(/|$)",
  "Solo un *.screen.tsx conecta la vista con su ViewModel.",
);
const view = prohibir("(^|/)view(/|$)", "Esta capa no depende de las vistas.");
const servidor = prohibir(
  "(^|/)core/(auth|config/env|config/app)(/|$)|^server-only$",
  "Este módulo es exclusivo del servidor.",
);

const limite = (files, patterns, ignores = []) => ({
  files,
  ignores,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

// Cada archivo debe caer en un solo bloque: si dos coinciden, gana el último.
const limitesDeArquitectura = [
  limite(
    ["src/features/*/view/**/*.{ts,tsx}", "src/shared/ui/**/*.{ts,tsx}"],
    [db, repositorios, servicios, actions, viewmodel, servidor],
    ["**/*.screen.tsx"],
  ),
  limite(["src/features/*/view/**/*.screen.tsx"], [db, repositorios, servicios, actions, servidor]),
  limite(["src/features/*/viewmodel/**/*.{ts,tsx}"], [db, repositorios, servicios, view, servidor]),
  limite(["src/features/*/actions/**/*.ts"], [db, repositorios, view, viewmodel]),
  limite(["src/features/*/model/**/*.service.ts"], [db, actions, view, viewmodel]),
  limite(["src/features/*/model/**/*.repository.ts"], [actions, servicios, view, viewmodel]),
  limite(
    ["src/features/*/model/**/*.ts"],
    [db, repositorios, servicios, actions, view, viewmodel, servidor],
    ["**/*.service.ts", "**/*.repository.ts", "**/*.test.ts"],
  ),
  limite(["src/app/**/*.{ts,tsx}"], [db, repositorios]),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...limitesDeArquitectura,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

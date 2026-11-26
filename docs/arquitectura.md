# Arquitectura

## Stack

| Elemento | Versión instalada |
|---|---|
| Next.js (App Router) | 16.4.6 |
| React | 19.3.0 |
| TypeScript (modo estricto) | 5.9.3 |
| Tailwind CSS | 4.3.3 |
| drizzle-orm / drizzle-kit | 0.45.4 / 0.31.11 |
| @neondatabase/serverless | 1.2.1 |
| Zod | 4.6.7 |
| Vitest | 5.1.2 |
| ESLint | 9.39.5 |

## Capas (MVVM)

```text
View → ViewModel → Actions → Service → Repository → DB
```

| Capa | Hace | Dónde |
|---|---|---|
| Model | Tipos, reglas puras, esquemas Zod, repositorios y servicios | `features/*/model` |
| Actions | Autorizan, validan y llaman servicios | `features/*/actions` |
| ViewModel | Hooks de cliente: estado de UI, comandos, carga y errores | `features/*/viewmodel` |
| View | Reciben props y pintan; sin reglas de negocio | `features/*/view` |
| Rutas | Composición mínima | `app/` |

¿Por qué? Las reglas del experimento quedan en un solo lugar, se prueban sin pantalla y las vistas no pueden saltarse la autorización.

## Convención de nombres

Las reglas de ESLint dependen de estos sufijos:

- `*.screen.tsx`: único componente que conecta una vista con su ViewModel.
- `*.service.ts`: servicio, dentro de `model/`.
- `*.repository.ts`: repositorio, dentro de `model/`.
- Cualquier otro archivo de `model/`: tipos y reglas puras, importables desde cualquier capa.

## Qué puede importar cada capa

| Desde | Tiene prohibido importar |
|---|---|
| View (componentes) y `shared/ui` | base de datos, repositorios, servicios, actions, viewmodel, módulos de servidor |
| `*.screen.tsx` | base de datos, repositorios, servicios, actions, módulos de servidor |
| ViewModel | base de datos, repositorios, servicios, vistas, módulos de servidor |
| Actions | base de datos, repositorios, vistas, viewmodel |
| Servicio | base de datos, actions, vistas, viewmodel |
| Repositorio | actions, servicios, vistas, viewmodel |
| Model puro | base de datos, repositorios, servicios, actions, vistas, viewmodel, módulos de servidor |
| `app/` | base de datos y repositorios (sí puede llamar servicios) |

"Módulos de servidor": `core/auth`, `core/config/env`, `core/config/app` y `server-only`.

Se aplican con `no-restricted-imports` en `eslint.config.mjs`.

**Límites de esta protección:** revisa el texto de los `import` estáticos; no detecta `import()` dinámicos. Los repositorios y servicios deben llevar además `import "server-only"`, que hace fallar la compilación si llegan al navegador. Todavía no existe ningún repositorio ni servicio.

## Carpetas

```text
src/
  app/(publico) (encargado) (equipo)   rutas; solo (publico) tiene una página provisional
  features/<nombre>/                   model, actions, viewmodel, view/components
  core/config                          entorno validado, versión y zona horaria
  core/db                              esquema y cliente de Drizzle
  core/auth, core/errors               vacías por ahora
  shared/ui, shared/lib                vacías por ahora
drizzle/                               migraciones generadas
scripts/                               futura semilla de datos ficticios
tests/                                 pruebas
docs/                                  documentación
```

Las carpetas vacías contienen un `.gitkeep` para que Git las conserve.

## Decisiones

| Decisión | Motivo |
|---|---|
| Driver HTTP de Neon | Pide una consulta por petición, adecuado para Vercel. No admite transacciones interactivas |
| Varias escrituras con `db.batch` | Se ejecutan juntas. Con identificadores UUID se conocen antes de insertar, así que un registro puede referir a otro |
| Reglas de datos también en la base | Restricciones `unique` y `check` protegen aunque falle el código |
| Cliente de base de datos y entorno se crean al primer uso | `npm run build` funciona sin secretos |
| `schema.ts` sin `server-only` | `drizzle-kit` lo carga fuera de Next.js. El cliente sí lo lleva |
| Listas de valores (roles, orígenes, estados) en `model/` | Una sola definición para la base de datos y la interfaz |
| `cacheComponents` y `partialPrefetching` activados | Vienen en la plantilla de Next.js 16.4.6. Ver la advertencia siguiente |
| Fuentes del sistema | Se quitó la descarga de Google Fonts de la plantilla |

**Advertencia para la fase 1:** con `cacheComponents`, leer cookies o datos en cada petición exige envolver esa parte en `<Suspense>`. Antes de programar el acceso hay que leer `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`.

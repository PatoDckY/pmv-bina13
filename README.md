# PMV Bina 13: seguimiento de pedidos para purificadoras

Proyecto académico (Integradora, 10.º B, Bina 13). Experimento EXP-01, servicio concierge.

**Estado: fase 0.** Existen la estructura, el esquema de datos y la documentación. No hay pantallas funcionales. Las migraciones 0000 a 0003 están aplicadas en la base de desarrollo de Neon (2026-11-29).

## Requisitos

- Node.js 22.12 o superior de la línea 22, o Node.js 24
- npm
- Una cuenta de [Neon](https://neon.tech) con una rama de desarrollo (para aplicar las migraciones)
- PostgreSQL 17 o superior instalado en tu equipo, solo para `npm run test:db`

## Instalación

```powershell
npm ci
```

```powershell
Copy-Item .env.example .env.local
```

El segundo comando sobrescribe `.env.local` si ya existe; úsalo solo la primera vez.

## Variables de entorno

Se escriben en `.env.local`, que Git ignora.

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Conexión a la rama de **desarrollo** de Neon |
| `SESSION_SECRET` | Firmará las sesiones; mínimo 32 caracteres (aún no se usa) |

Para generar un `SESSION_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

`lint`, `typecheck`, `test`, `build` y `db:generate` funcionan sin `.env.local`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local en http://localhost:3000 |
| `npm run build` | Compila para producción |
| `npm start` | Sirve lo compilado |
| `npm run lint` | ESLint, incluidos los límites de arquitectura |
| `npm run typecheck` | Genera los tipos de rutas y revisa TypeScript |
| `npm test` | Pruebas con Vitest |
| `npm run test:db` | Pruebas de la base en un PostgreSQL local temporal; no usa Neon ni `.env.local` |
| `npm run db:generate` | Genera SQL a partir de `src/core/db/schema.ts` (no se conecta) |
| `npm run db:migrate` | **Modifica la base de datos.** Aplica las migraciones pendientes |

Antes de `db:migrate`: revisa el SQL en `drizzle/` y confirma que `DATABASE_URL` apunta a la rama de desarrollo.

## Aviso conocido de `npm audit`

Reporta 4 avisos moderados. Todos vienen de una versión antigua de `esbuild` que usa `drizzle-kit`, una herramienta de desarrollo. El aviso trata del servidor de desarrollo de `esbuild`, que este proyecto no usa. **No ejecutes `npm audit fix --force`**: cambiaría `drizzle-kit` a una versión antigua.

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [Alcance](docs/alcance.md)
- [Reglas de negocio](docs/reglas-negocio.md)
- [Diccionario de datos](docs/diccionario-datos.md)
- [Bitácora](docs/bitacora.md)
- [Uso de IA](docs/uso-ia.md)

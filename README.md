# PMV Bina 13: seguimiento de pedidos para purificadoras

Proyecto académico (Integradora, 10.º B, Bina 13). Experimento EXP-01, servicio concierge.

**Estado: fase 5 (0.5.0, publicada).** El equipo administra accesos, captura jornadas y pedidos, registra la observación diaria (X01), revisa los indicadores y descarga el CSV; el encargado consulta los pendientes de hoy de su negocio y registra seguimientos. Las migraciones 0000 a 0009 están aplicadas en las bases de desarrollo y de producción. La versión publicada es la 0.5.0 (2026-11-29). La 0.6.0, un rediseño visual sin cambios de reglas ni de base de datos, está en la rama `rediseno`, sin publicar.

## Requisitos

- Node.js 22.12 o superior de la línea 22, o Node.js 24
- npm
- Una cuenta de [Neon](https://neon.tech) con una rama de desarrollo (para aplicar las migraciones)
- PostgreSQL 17 o superior instalado en tu equipo, solo para `npm run test:db` y `npm run test:recorrido`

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
| `SESSION_SECRET` | Firma las sesiones; mínimo 32 caracteres. Cambiarlo cierra todas las sesiones |

Para generar un `SESSION_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

`lint`, `typecheck`, `test`, `build` y `db:generate` funcionan sin `.env.local`.

## Primer arranque

Después de configurar `.env.local` y con las migraciones aplicadas:

```powershell
npm run semilla
```

Crea `NEG-A`, `NEG-B`, `DEMO` y el primer usuario del equipo. **La contraseña se muestra una sola vez.** Ejecutarlo de nuevo no duplica nada.

Otro usuario del equipo (por ejemplo, para la otra persona de la bina):

```powershell
npm run semilla -- --nuevo-equipo
```

Recuperar la contraseña de un usuario del equipo (también lo reactiva):

```powershell
npm run semilla -- --restablecer equipo-01
```

Los accesos de encargado se crean desde el panel.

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
| `npm run test:recorrido` | Recorre la aplicación con consultas reales en un PostgreSQL local temporal |
| `npm run semilla` | **Escribe en la base de datos.** Negocios y usuarios del equipo |
| `npm run db:generate` | Genera SQL a partir de `src/core/db/schema.ts` (no se conecta) |
| `npm run destino` | Muestra a qué base apuntan `db:migrate` y `semilla`, sin usuario ni contraseña |
| `npm run db:migrate` | **Modifica la base de datos.** Aplica las migraciones pendientes |

Antes de `db:migrate`: revisa el SQL en `drizzle/` y confirma con `npm run destino` que apuntas a la base que quieres. Para producción, sigue [Publicación](docs/publicacion.md).

## Avisos conocidos

- Al compilar o con `npm run dev` aparece `Failed to find font override values` para Atkinson Hyperlegible. Next.js no tiene medidas de reserva para esa fuente; la aplicación funciona igual.
- La primera compilación descarga las fuentes de Google, así que necesita internet.

## Aviso conocido de `npm audit`

Reporta 4 avisos moderados. Todos vienen de una versión antigua de `esbuild` que usa `drizzle-kit`, una herramienta de desarrollo. El aviso trata del servidor de desarrollo de `esbuild`, que este proyecto no usa. **No ejecutes `npm audit fix --force`**: cambiaría `drizzle-kit` a una versión antigua.

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [Publicación](docs/publicacion.md)
- [Alcance](docs/alcance.md)
- [Reglas de negocio](docs/reglas-negocio.md)
- [Diccionario de datos](docs/diccionario-datos.md)
- [Bitácora](docs/bitacora.md)
- [Uso de IA](docs/uso-ia.md)

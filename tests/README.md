# Pruebas

## Código

Pruebas con Vitest. Se ejecutan con `npm test`.

| Carpeta o archivo | Qué prueba |
|---|---|
| `entorno.test.ts` | Variables de entorno |
| `acceso/clave-y-token.test.ts` | Contraseñas, firma de la sesión y usuarios |
| `acceso/sesion-y-permisos.test.ts` | Inicio de sesión, bloqueo, cierre y permisos por rol y negocio |
| `acceso/fallos-y-panel.test.ts` | Registro de errores sin datos sensibles, cierre de sesión con la base fallando y aviso de acceso desactivado |
| `apoyo/` | Base de datos en memoria y dobles de Next.js |

Las pruebas de acceso usan una base **en memoria**: no comprueban el SQL del repositorio. Las restricciones de la base se prueban abajo.

## Base de datos

```powershell
npm run test:db
```

| Archivo | Qué hace |
|---|---|
| `db/ejecutar.mjs` | Crea un PostgreSQL temporal, aplica las migraciones de `drizzle/`, ejecuta las pruebas y lo borra |
| `db/protecciones.sql` | Casos que la base debe permitir o rechazar |

Seguridad: solo corren contra una base local desechable.

- No leen `.env.local` ni `DATABASE_URL`, e ignoran las variables `PG*`.
- El servidor temporal escucha solo en `127.0.0.1`, en un puerto libre.
- El SQL se detiene si la base no se llama `pmv_prueba_desechable`, y termina en `ROLLBACK`.

Requisito: PostgreSQL 17 o superior. Si no se encuentra, define la carpeta de sus programas:

```powershell
$env:PG_BIN = "C:\Program Files\PostgreSQL\18\bin"
```

No forman parte de `npm test`, para que ese comando funcione sin PostgreSQL.

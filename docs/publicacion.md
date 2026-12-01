# Publicación

Publicación en Vercel **para ensayar**. No se crean jornadas `piloto`.

Estado: **publicada** en <https://pmv-green.vercel.app/> con su propia base. Recorrido `demo` verificado en computadora; falta el celular.

## Primera revisión (2026-11-29, antes de separar la base)

Revisado solo con consultas de lectura, sin iniciar sesión en la aplicación.

| Qué | Resultado |
|---|---|
| Dirección | `/` responde y muestra el inicio de sesión |
| Rutas sin sesión | `/equipo` y `/encargado` llevan al inicio |
| Despliegue | GitHub registra como correcto el despliegue de Vercel del commit `e034383` (13:53, hora de Ciudad de México) |
| Proyecto en Vercel | `pmv`, equipo `escuela-2aca` |
| Base nueva en Neon | `neon-purple-pebble`, creada desde la integración de Vercel (organización `Vercel: Escuela`), `us-east-2`, PostgreSQL 18 |
| Contenido de esa base | **Sin las tablas de la aplicación ni el registro de migraciones.** Solo el esquema `neon_auth`, que la aplicación no usa |
| Base de desarrollo | `pmv-bina13`, proyecto distinto |

No existe un proyecto `pmv-bina13-prod`, el nombre que proponía esta guía.

## Separación de la base (2026-11-29)

1. La bina inició sesión en la publicada cuando la base nueva aún no tenía tablas: el sitio usaba otra base, casi seguro la de desarrollo.
2. La bina ejecutó `db:migrate` y `semilla` contra `neon-purple-pebble`. Una lectura confirmó las tablas, los disparadores y la regla de la 0008; la semilla la reportó la bina.
3. En Vercel, la bina cambió `DATABASE_URL` a esa base, generó un `SESSION_SECRET` nuevo y dejó ambas variables solo en **Production** (antes también en Preview). No hay variables agregadas por la integración de Neon.

## Versión 0.4.0 publicada y verificada (2026-11-29)

| Qué | Resultado | Cómo se comprobó |
|---|---|---|
| Despliegue del commit `e176821` | Correcto | Estado de Vercel en GitHub |
| Rutas sin sesión, incluida la observación | Llevan al inicio | Consultas sin iniciar sesión |
| Base que usa el sitio | `neon-purple-pebble` | La bina entró con la contraseña de producción y la base se activó en ese momento |
| Recorrido con `DEMO`, origen `demo`: acceso, jornada, pedido, preparación y seguimiento | Funcionó | Reporte de la bina |
| El encargado no llega a `/equipo` | Funcionó | Reporte de la bina |
| Observación: borrador, texto conservado, revisión y corrección | Funcionó | Reporte de la bina |
| La vista del encargado no muestra la observación | Correcto | Captura de la bina |
| **En celular** | **Sin probar** | |

Los datos `demo` de esta prueba quedan en producción: no se pueden borrar. No se creó ninguna jornada `piloto`.

En Windows, si PowerShell no deja ejecutar `npm`, usa `npm.cmd` (no cambies la política de ejecución). `db:migrate` terminó sin mostrar el mensaje de éxito aunque sí aplicó los cambios: compruébalo con la consulta del paso 3.

## Pendiente de confirmar

1. ¿El recorrido funciona en un celular?
2. ¿La consulta del paso 3 da 9 migraciones?
3. ¿La región de las funciones aparece como `cle1`? `vercel.json` la pide.
4. ¿Se revisó que el plan de Vercel admita este uso?

## Versión 0.5.0 publicada (2026-11-29)

Necesita la migración `0009`. La bina la aplicó en producción el 2026-11-29, antes del push; una lectura del esquema confirmó la tabla, sus restricciones y sus disparadores. El conteo del paso 3 (**10** migraciones) no se ha revisado.

| Qué | Resultado | Cómo se comprobó |
|---|---|---|
| Despliegue del commit `4dafac2` | Correcto | Estado de Vercel en GitHub |
| Sin sesión, indicadores y encargado llevan al inicio; el CSV redirige | Correcto | Consultas sin iniciar sesión |
| **Indicadores** con sesión del equipo | «No calculable» | Reporte de la bina |
| CSV descargado y abierto en Excel | **Sin confirmar** | |
| Vista del encargado con la 0.5.0 | **Sin confirmar** | |
| En celular | **Sin probar** | |

No se creó ninguna jornada `piloto`.

## Versión 0.6.0 publicada (2026-11-29)

Rediseño visual. Sin migraciones ni semilla.

| Qué | Resultado | Cómo se comprobó |
|---|---|---|
| Despliegue del commit `3072bea` | Correcto | Estado de Vercel en GitHub |
| La hoja de estilos publicada trae los colores nuevos | Correcto | Consulta sin iniciar sesión |
| Sin sesión, equipo, jornadas, indicadores y encargado llevan al inicio, sin usuarios en la respuesta | Correcto | Consultas sin iniciar sesión |
| Pantallas con sesión | **Sin confirmar** | |
| En celular y con teclado | **Sin probar** | |

No se creó ninguna jornada `piloto`.

## Datos de práctica (2026-11-30)

La bina cargó con `npm run practica` (rama `datos-practica`) 10 jornadas `ensayo` de NEG-A y NEG-B, 5 días que terminan el 2026-11-30. Ver `scripts/README.md`.

| Qué | Resultado | Cómo se comprobó |
|---|---|---|
| Carga en una sola operación | Correcta | Reporte de la bina |
| Jornadas, pedidos, seguimientos, cierres y observaciones del equipo | Como en el plan aprobado | Reporte de la bina |
| Indicadores | «No calculable» | Reporte de la bina |
| Cada encargado ve solo la jornada de hoy de su negocio | Correcto | Reporte de la bina |

Estas jornadas tienen consulta, seguimientos y observación: no se pueden borrar desde la aplicación. No se creó ninguna jornada `piloto`.

## Entornos

| | Desarrollo | Producción |
|---|---|---|
| Aplicación | Tu equipo, `npm run dev` | Vercel, rama `main` |
| Base | Neon, proyecto `pmv-bina13` | Neon, proyecto aparte `neon-purple-pebble` |
| Región | `us-east-2` (Ohio) | Base en `us-east-2`; funciones en `cle1` (Cleveland) |
| Secretos | `.env.local` | Panel de Vercel, solo **Production** |

La base va en un proyecto aparte para que producción empiece vacía y tenga su propia contraseña y cuota. Una rama copiaría los datos y las contraseñas de desarrollo.

`vercel.json` fija la región y hace que **solo `main` publique**. No hay vistas previas.

> **Cada push a `main` publica en producción.** Pregunta siempre antes de hacerlo.

## Reglas

- Los secretos no se pegan en chats, documentos ni commits. Los escribe la bina en su terminal y en el panel de Vercel.
- `SESSION_SECRET` de producción es distinto al de desarrollo.
- No se cambia `.env.local` para trabajar con producción.
- No se compran dominios ni se activa nada de pago.
- Antes de publicar, revisen en los términos de Vercel que el plan Hobby admita este uso.

## Primera publicación

Ya se hizo: los pasos 1 a 4, y el 5 en computadora. Quedan la región y el celular. Los pasos sirven si hay que repetirlo.

### 1. Crear la base

Hecho desde la integración de Vercel: `neon-purple-pebble`. Si hay que crear otra: **New project** en Neon, región **AWS US East 2 (Ohio)**, PostgreSQL **18**.

Anota el identificador del endpoint (empieza con `ep-`). Lo verás en la consola, en la rama del proyecto de producción.

### 2. Apuntar una ventana a producción

Abre una ventana **nueva** de PowerShell en la carpeta del proyecto. Copia en Neon la cadena de conexión del proyecto de producción y ejecuta, una por una:

```powershell
$oculta = Read-Host "Cadena de producción" -AsSecureString
```

Pégala con clic derecho y pulsa Entrar. No se muestra ni queda en el historial.

```powershell
$env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $oculta).Password
```

```powershell
npm run destino
```

**Continúa solo si se cumplen las dos:**

- `Origen` dice `variable de esta ventana`.
- `Endpoint` es el del proyecto de producción en la consola de Neon, no el de desarrollo.

La variable solo vale en esa ventana y tiene prioridad sobre `.env.local`.

### 3. Migraciones y semilla

Repite `npm run destino` antes de cada uno.

```powershell
npm run db:migrate
```

Comprueba en el editor SQL de Neon, en el proyecto de producción, que haya 10 migraciones (de la 0000 a la 0009):

```sql
SELECT count(*) FROM drizzle.__drizzle_migrations;
```

```powershell
npm run semilla
```

Crea `NEG-A`, `NEG-B`, `DEMO` y el primer usuario del equipo. **La contraseña se muestra una sola vez**; guárdala fuera del proyecto.

Al terminar, **cierra la ventana**. Así ningún comando posterior toca producción.

### 4. Crear el proyecto en Vercel

1. Elige la cuenta o equipo correcto. **Create New → Project** e importa `PatoDckY/pmv-bina13`. Framework: Next.js; rama de producción: `main`.
2. Genera un `SESSION_SECRET` nuevo. Se copia al portapapeles sin mostrarse:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))" | Set-Clipboard
   ```

3. Agrega `DATABASE_URL` (la de producción) y `SESSION_SECRET`, como secretos y **solo para Production**. Si la pantalla de importación no deja elegir el entorno, no las pongas ahí: publica, agrégalas en **Settings → Environment Variables** y vuelve a desplegar.
4. **Deploy**.
5. En **Settings → Functions**, confirma que la región sea `cle1`.

### 5. Verificar con `DEMO` y origen `demo`

Lo que se registre aquí **queda para siempre**: una jornada con consulta o seguimientos no se puede borrar.

| Prueba | Computadora | Celular |
|---|---|---|
| Sin sesión, `/equipo` y `/encargado` llevan al inicio | | |
| El equipo inicia sesión y crea un acceso para `DEMO` | | |
| Crea una jornada de hoy, `DEMO`, origen `demo`, con pedidos, y la prepara | | |
| El encargado entra y solo ve `DEMO` | | |
| La fecha y las horas son de Ciudad de México | | |
| Registra un seguimiento; el pedido sigue pendiente | | |
| El equipo ve la primera consulta y el seguimiento | | |

Si algo falla, revisa en Vercel los registros del despliegue (compilación) y **Logs** (ejecución; el plan Hobby los guarda 1 hora). Anota el error real.

## Publicar un cambio

1. Pasan `lint`, `typecheck`, `test`, `test:db`, `test:recorrido` y `build`.
2. Si hay una migración nueva, ver la sección siguiente.
3. Pregunta antes del push a `main`.
4. Revisa en Vercel que el despliegue termine bien y prueba con `DEMO`.

## Aplicar migraciones en producción

- Nunca durante una jornada en uso.
- Primero se prueban en desarrollo.
- La aplica la bina con los pasos 2 y 3: ventana nueva, `destino`, `db:migrate`, cerrar.
- Aplícala **antes** de publicar el código que la necesita. Si la versión publicada no funciona con el esquema nuevo (por ejemplo, una columna obligatoria), habrá fallas hasta que termine la publicación: hazlo seguido y en un horario sin uso.
- No se editan migraciones ya aplicadas. Un error se corrige con una migración nueva.

## Volver a la versión anterior

### La aplicación

En Vercel: **Deployments**, abre el despliegue de producción anterior y usa **Instant Rollback**. En el plan Hobby solo se puede volver al inmediatamente anterior.

Después de un rollback, **los push a `main` dejan de publicarse en el dominio** hasta deshacerlo: en la vista del proyecto, **Manage** sobre el despliegue de producción, elige el despliegue que quieras y confirma.

Para dejarlo corregido en Git, revierte el commit y sube (preguntando antes):

```powershell
git revert --no-edit HEAD
```

### La base

Volver la aplicación **no revierte la base**. Antes de hacer rollback, comprueba que la versión anterior funcione con el esquema actual.

- Si el problema es del esquema, escribe una migración nueva.
- Neon permite restaurar el proyecto a un momento anterior; en el plan gratuito, hasta 6 horas atrás. **Se pierde lo registrado después de ese momento**: hazlo solo si la bina lo decide.

## Contraseña del equipo perdida

Con la ventana apuntando a producción (paso 2):

```powershell
npm run semilla -- --restablecer equipo-01
```

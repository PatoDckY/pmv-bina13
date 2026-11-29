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

**Límites de esta protección:** revisa el texto de los `import` estáticos; no detecta `import()` dinámicos. Los repositorios y servicios llevan además `import "server-only"`, que hace fallar la compilación si llegan al navegador.

## Acceso y sesiones

```text
Formulario → iniciarSesionAccion → sesion.service → acceso.repository → accesos
                                        └→ core/auth (scrypt y cookie firmada)
```

| Ruta | Quién entra | Si no corresponde |
|---|---|---|
| `/` | Sin sesión | Con sesión, va a su página |
| `/equipo` | Rol `equipo` | Sin sesión va a `/`; el encargado, a `/encargado` |
| `/encargado` | Rol `encargado` | Sin sesión va a `/`; el equipo, a `/equipo` |

- **Contraseñas:** scrypt (N=32768, r=8, p=3) con sal aleatoria. Las genera el sistema: 16 caracteres, unos 79 bits.
- **Cookie** `pmv_sesion`: `httpOnly`, `sameSite=lax`, `secure` en producción, 8 horas. Firmada con HMAC-SHA256; contiene el identificador del acceso, la versión y la caducidad. No va cifrada y no incluye el rol ni el negocio.
- **En cada petición** se consulta el acceso: debe existir, estar activo y tener la misma versión. De ahí salen el rol y el negocio.
- **Cierre de sesiones:** restablecer, activar, desactivar o cerrar sesión aumentan la versión. Cerrar sesión cierra ese usuario en todos sus dispositivos y recarga la página. Si la base falla, solo se borra la cookie de ese navegador.
- **Bloqueo:** 5 intentos fallidos bloquean 15 minutos. El intento se cuenta antes de verificar, en una sola instrucción SQL.
- **Registro de errores:** las acciones y el cierre de sesión usan `core/errors/registro.ts`, que anota solo el tipo y el código. El mensaje de un error de consulta incluye los parámetros, entre ellos el hash. Los errores no capturados al cargar una página los registra Next.js completos; esas consultas son de lectura y no llevan hashes en sus parámetros.
- **Dos barreras:** las páginas y acciones comprueban el rol con `exigirRol`; los servicios del panel lo vuelven a exigir.

## Captura de jornadas y pedidos

| Ruta | Contenido |
|---|---|
| `/equipo/jornadas` | Lista |
| `/equipo/jornadas/nueva` | Formulario y resumen |
| `/equipo/jornadas/[id]` | Datos, pedidos, preparación y correcciones |

- Las reglas puras (`model/reglas.ts`) se usan en el formulario y **otra vez en el servidor**, con la fecha del servidor.
- Los servicios exigen el rol `equipo` y comprueban que negocio, jornada y pedido existan y correspondan. Un identificador inválido en la dirección muestra «no existe».
- Agregar o editar un pedido cambia dos tablas con `db.batch`: el pedido y `actualizada_en`. La segunda solo actúa si la jornada está preparada y el pedido quedó en ella.
- Las condiciones se repiten dentro del SQL y en disparadores, porque sin transacciones interactivas algo puede cambiar entre la consulta y la escritura.
- Las fechas se convierten con `Intl` a `America/Mexico_City` (`shared/lib/fecha.ts`), sin dependencias.

## Vista del encargado y seguimiento

```text
/encargado → seguimiento.service → seguimiento.repository → jornadas, pedidos, seguimientos
Navegador (vista visible) → registrarConsultaAccion → eventos
Formulario → registrarSeguimientoAccion → seguimientos
```

- El negocio sale de la sesión. Cada acción exige el rol `encargado` y comprueba que la jornada recibida sea la de hoy de ese negocio. El `INSERT` repite en una sola instrucción las condiciones de pedido, jornada, negocio, fecha, preparación y estado.
- Cada escritura toca una sola tabla, así que no hace falta `db.batch`.
- **Doble envío:** el navegador genera el identificador del seguimiento. Repetir el mismo envío no inserta otra fila; cambiar cualquier dato genera un identificador nuevo.
- **Primera consulta:** la registra un efecto del navegador cuando la pestaña está visible. Preparar o precargar la página no ejecuta efectos. Un índice único impide repetirla.
- En escritorio la lista va a la izquierda y el formulario acompaña a la derecha. En pantallas angostas el formulario queda debajo y se desplaza a la vista al elegir.
- El equipo ve la consulta y los seguimientos en `/equipo/jornadas/[id]`.

## Observación diaria (X01)

| Ruta | Contenido |
|---|---|
| `/equipo/jornadas/[id]/observacion` | Formulario o registro revisado, junto a la consulta y los seguimientos del sistema |

- Solo el rol `equipo`: la página, las acciones y el servicio lo exigen. Las consultas del encargado no leen estas tablas.
- Cada escritura toca una tabla; no hace falta `db.batch`.
- **Versiones:** el borrador se guarda solo si `actualizada_en` sigue siendo la que se estaba editando. Una corrección se guarda solo si su número está libre.
- **Reintentos:** si no se pudo escribir pero lo guardado es igual a lo enviado, se responde éxito.
- **Sin guardar:** `shared/lib/sin-guardar.ts` lo mantiene en la memoria de la pestaña (nunca en el almacenamiento del navegador). Cerrar sesión y la pantalla de inicio lo borran.
- La base pone las horas e impide editar lo revisado y borrar (disparadores de la 0007).
- Lo que registró el sistema se muestra al lado y no llena ningún campo.
- Los datos faltantes se calculan con una regla del Model; no se calcula uso completo.

## Indicadores y exportación

| Ruta | Contenido |
|---|---|
| `/equipo/indicadores` | Resultados, jornadas piloto y correcciones de elegibilidad |
| `/equipo/indicadores/csv` | Descarga del archivo (Route Handler) |

- `model/calculo.ts` y `model/csv.ts` son puros: reciben datos y «hoy», y se prueban sin base.
- El repositorio filtra siempre por origen `piloto`; el servicio arma la observación vigente y las fechas.
- La página, la descarga y el servicio exigen el rol `equipo`.
- El CSV no se guarda en caché ni se precarga.
- Nada del resultado se guarda en la base: se calcula en cada petición.

## Carpetas

```text
src/
  app/(publico)                        inicio de sesión (/)
  app/(equipo)/equipo                  accesos y jornadas
  app/(encargado)/encargado            pendientes de hoy y seguimiento
  features/<nombre>/                   model, actions, viewmodel, view/components
  core/auth                            contraseñas, token y cookie
  core/config                          entorno validado, versión y zona horaria
  core/db                              esquema y cliente de Drizzle
  core/errors                          errores de permiso, de uso y registro seguro
  shared/ui                            encabezado, navegación, opciones sí/no y carga
  shared/lib                           fechas, textos y envío de formularios
drizzle/                               migraciones generadas
scripts/                               semilla de negocios y usuarios del equipo
tests/                                 pruebas (apoyo/, acceso/, jornadas/, seguimientos/, observaciones/, indicadores/, db/, recorrido/)
docs/                                  documentación
```

Las carpetas vacías contienen un `.gitkeep` para que Git las conserve.

## Decisiones

| Decisión | Motivo |
|---|---|
| Producción en un proyecto de Neon aparte | Empieza vacío, con contraseña y cuota propias |
| Funciones de Vercel en `cle1` | Junto a la base (`us-east-2`) |
| Solo `main` publica | Las vistas previas no deben tocar la base de producción |
| Driver HTTP de Neon | Pide una consulta por petición, adecuado para Vercel. No admite transacciones interactivas |
| Varias escrituras con `db.batch` | Se ejecutan juntas. Con identificadores UUID se conocen antes de insertar, así que un registro puede referir a otro |
| Reglas de datos también en la base | Restricciones `unique` y `check` protegen aunque falle el código |
| Cliente de base de datos y entorno se crean al primer uso | `npm run build` funciona sin secretos |
| `schema.ts` sin `server-only` | `drizzle-kit` lo carga fuera de Next.js. El cliente sí lo lleva |
| Listas de valores (roles, orígenes, estados) en `model/` | Una sola definición para la base de datos y la interfaz |
| `cacheComponents` y `partialPrefetching` activados | Vienen en la plantilla de Next.js 16.4.6. Ver la nota siguiente |
| Atkinson Hyperlegible con `next/font` | Distingue caracteres parecidos. Se descarga al compilar; el navegador no consulta a Google |
| Sesión sin `use cache: private` | Un acceso desactivado no debe seguir valiendo por una copia guardada |
| `await connection()` al leer la cookie | La caducidad usa la hora actual, que no puede calcularse al preparar páginas |
| Sin librería de autenticación | scrypt y HMAC de `node:crypto` cubren el alcance sin dependencias |
| `clave.ts` y `usuario.ts` con imports relativos | También los ejecuta el script de semilla fuera de Next.js |

**Con `cacheComponents`:** leer cookies o datos en cada petición exige envolver esa parte en `<Suspense>`. Las páginas ocultas conservan su estado en el navegador, por eso la contraseña se borra al salir y al cerrar sesión se recarga la página.

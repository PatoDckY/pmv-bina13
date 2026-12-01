# Pruebas

## Código

Pruebas con Vitest. Se ejecutan con `npm test`.

| Carpeta o archivo | Qué prueba |
|---|---|
| `entorno.test.ts` | Variables de entorno |
| `acceso/clave-y-token.test.ts` | Contraseñas, firma de la sesión y usuarios |
| `acceso/sesion-y-permisos.test.ts` | Inicio de sesión, bloqueo, cierre y permisos por rol y negocio |
| `acceso/fallos-y-panel.test.ts` | Registro de errores sin datos sensibles, cierre de sesión con la base fallando y aviso de acceso desactivado |
| `jornadas/reglas.test.ts` | Elegibilidad, fechas, piloto, folios, datos faltantes y avisos |
| `jornadas/formularios.test.tsx` | Folio y cantidad sin recorte, y errores que se borran al salir de la página |
| `jornadas/permisos.test.ts` | Un encargado o alguien sin sesión no puede capturar |
| `seguimientos/reglas.test.ts` | Jornada elegida, pedidos visibles, texto de la acción y cambio de día |
| `seguimientos/permisos.test.ts` | Solo el encargado usa sus acciones, con el negocio de la sesión |
| `seguimientos/consulta.test.ts` | La consulta se avisa solo cuando la vista se muestra |
| `observaciones/reglas.test.ts` | Datos faltantes, cero válido, minutos, textos sin recorte y revisión |
| `observaciones/permisos.test.ts` | El encargado y alguien sin sesión no leen ni escriben observaciones |
| `observaciones/sin-guardar.test.ts` | Lo escrito se conserva, avisa antes de salir de la pestaña y se borra al cerrar sesión |
| `observaciones/revisada-por-otra.test.tsx` | Lo no guardado sigue a la vista si otra persona revisa la observación |
| `indicadores/calculo.test.ts` | Uso completo, selección, ventana, veredictos, carga y diagnóstico |
| `indicadores/csv.test.ts` | Fórmulas, faltantes, columnas y formato |
| `indicadores/permisos.test.ts` | El encargado y alguien sin sesión no leen indicadores, no descargan ni excluyen |
| `texto-largo.test.tsx` | Los textos libres parten las palabras largas |
| `destino.test.ts` | `npm run destino` no muestra secretos, y la región y ramas de `vercel.json` |
| `apoyo/` | Base de datos en memoria y dobles de Next.js |

Estas pruebas usan una base **en memoria** o simulada. El SQL de los repositorios se comprueba en el recorrido.

## Recorrido con consultas reales

```powershell
npm run test:recorrido
```

`recorrido/ejecutar.mjs` corre cada archivo `*.recorrido.ts` con los servicios y repositorios reales, cada uno en una base desechable nueva con la semilla: `captura.recorrido.ts` (equipo), `observacion.recorrido.ts` (borrador, versiones, reintentos, revisión, correcciones y vista del encargado), `indicadores.recorrido.ts` (jornadas piloto **solo en la base desechable**, cálculo, CSV y exclusión), `seguimiento.recorrido.ts` (aislamiento entre negocios, acciones llamadas directamente, doble envío, cambio de día y jornada sin preparar), `practica.recorrido.ts` (`npm run practica`: simulación, negativas sin `DATABASE_URL` o con otro endpoint, 10 jornadas con uso completo y carga dentro de la meta, indicadores «No calculable», vista de cada encargado y segunda carga rechazada) y `practica-piloto.recorrido.ts` (se niega con una jornada `piloto`). `apoyo-practica.ts` ejecuta el script con una dirección local ficticia. `recorrido/neon-local.mjs` es un adaptador **solo para pruebas**: atiende en local las peticiones del driver de Neon y bloquea cualquier dirección `neon.tech`. No comprueba la red ni Neon.

## Base de datos

```powershell
npm run test:db
```

| Archivo | Qué hace |
|---|---|
| `db/servidor-local.mjs` | Crea un PostgreSQL temporal, aplica las migraciones de `drizzle/` y lo borra al terminar |
| `db/ejecutar.mjs` | Ejecuta las pruebas de restricciones en ese servidor |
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

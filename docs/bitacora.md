# Bitácora

| Fecha | Versión | Cambio | Motivo |
|---|---|---|---|
| 2026-11-25 | 0.1.0 | Proyecto creado con `create-next-app@16.4.6` en una carpeta temporal `pmv` y movido a `PMV` | npm no admite mayúsculas y Windows no permitió renombrar la carpeta en uso |
| 2026-11-25 | 0.1.0 | Se usó `--disable-git` | No crear un repositorio ni un commit sin autorización |
| 2026-11-25 | 0.1.0 | `@types/node` pasó de la línea 20 a la 24 | Vitest 5 no se instala con la 20 |
| 2026-11-25 | 0.1.0 | Estructura MVVM, reglas de ESLint, entorno validado, esquema, migración generada y prueba mínima | Fase 0 |
| 2026-11-25 | 0.1.0 | Se reemplazó la página de la plantilla por una provisional y se quitaron sus iconos y fuentes | No publicar contenido de ejemplo |
| 2026-11-25 | 0.1.0 | Se agregó `correcciones_elegibilidad` y un disparador que impide reescribir la elegibilidad; se confirmaron estados y responsables. La migración inicial se regeneró (nunca se había aplicado) | La elegibilidad no se reescribe y las correcciones se anotan aparte |
| 2026-11-25 | 0.1.0 | Se aplicaron las 2 migraciones en la base de desarrollo de Neon y se probaron las protecciones con datos ficticios que no se guardaron | Confirmar que el esquema funciona en PostgreSQL |
| 2026-11-29 | 0.1.0 | Se creó la migración `0002_protecciones_inmutabilidad`: impide modificar `negocio_id`, `fecha`, `origen` y `version_app` de una jornada, impide editar, borrar o vaciar `correcciones_elegibilidad` y rechaza folios vacíos. Probada (22 de 22 casos) en PostgreSQL 18.6 local desechable; **no aplicada** en Neon | Faltaban estas protecciones en la fase 0 |
| 2026-11-29 | 0.1.0 | Se corrigió `uso-ia.md`: el prompt inicial y la redacción de las reglas se prepararon con apoyo de Claude; la revisión de la bina queda pendiente | La declaración anterior era incorrecta |
| 2026-11-29 | 0.1.0 | Se actualizó `DATABASE_URL` porque la anterior fue rechazada. La base a la que apunta ahora estaba vacía y se aplicaron ahí las migraciones 0000, 0001 y 0002. Protecciones probadas sin dejar datos | Dejar la base de desarrollo al día |
| 2026-11-29 | 0.1.0 | Migración `0003_texto_visible_y_borrado_piloto`: acción y motivo de corrección exigen un carácter visible y las jornadas `piloto` no se borran. **No aplicada** | Se aceptaban tabuladores o saltos de línea como texto y una jornada piloto sin datos podía borrarse |
| 2026-11-29 | 0.1.0 | Pruebas de la base guardadas en `tests/db/` con el comando `npm run test:db`, que solo usa un PostgreSQL local desechable. 45 de 45 casos | Poder repetir las pruebas sin tocar Neon |
| 2026-11-29 | 0.1.0 | Versiones exactas para `typescript`, `eslint`, `@types/node`, `@types/react` y `@types/react-dom` (las ya instaladas) | Que todas las instalaciones usen las mismas versiones |
| 2026-11-29 | 0.1.0 | Se anotó que la validación de folios debe rechazar caracteres invisibles; todavía no se programa | Hoy un folio de ancho cero se acepta |
| 2026-11-29 | 0.1.0 | Se aplicó la migración 0003 en la base de desarrollo. 12 de 12 casos con datos `demo` y `ensayo` que no se guardaron; el disparador de jornadas `piloto` se revisó por su definición | Dejar la base de desarrollo al día sin crear datos `piloto` de prueba |
| 2026-11-29 | 0.1.0 | Fase 1: inicio y cierre de sesión, panel de accesos, página provisional del encargado y script `npm run semilla` | Recorrido de acceso del PMV |
| 2026-11-29 | 0.1.0 | Migración `0004_acceso_con_usuario`: usuario, estado, versión de sesión y bloqueo; `hash_codigo` pasa a `hash_clave`. **No aplicada** | Datos necesarios para iniciar sesión |
| 2026-11-29 | 0.1.0 | Recorrido probado en el navegador contra un PostgreSQL local desechable. Se corrigieron un error de prerenderizado por usar la hora actual y datos que quedaban en memoria tras cerrar sesión | Comprobar la aplicación sin tocar Neon |
| 2026-11-29 | 0.1.0 | Se aplicó la migración 0004 en la base de desarrollo. 11 de 11 restricciones probadas con datos que no se guardaron. La semilla todavía no se ha ejecutado | Preparar la base para el inicio de sesión |
| 2026-11-29 | 0.1.0 | La bina ejecutó la semilla y probó el acceso en la base de desarrollo; reportó que todo funcionó | Cerrar la prueba funcional de la fase 1 |
| 2026-11-29 | 0.1.0 | El registro de errores anota solo tipo y código | El mensaje de un error de consulta podía incluir el hash de la contraseña |
| 2026-11-29 | 0.1.0 | Con el talón abierto no se crean ni restablecen accesos; avisa si el acceso está desactivado y toma el foco solo al aparecer. El formulario de inicio ya no se vacía en cada actualización | Evitar perder una contraseña y movimientos de foco inesperados |
| 2026-11-29 | 0.1.0 | Cerrar sesión borra la cookie y vuelve al inicio aunque falle la base. Probado en el navegador con una base local apagada | Antes, un fallo de la base dejaba la sesión abierta |
| 2026-11-29 | 0.2.0 | Fase 2: lista y alta de jornadas, correcciones, captura de pedidos y preparación; navegación entre accesos y jornadas | Capturar los datos del experimento |
| 2026-11-29 | 0.2.0 | Migración `0005_captura_jornadas_pedidos`: formato de folio, motivos y notas, fechas, jornadas piloto y protección tras preparar. **No aplicada** | Que la base exija lo mismo que la aplicación |
| 2026-11-29 | 0.2.0 | Recorrido guardado (`npm run test:recorrido`) con consultas reales en una base local, y recorrido en el navegador. No se creó ninguna jornada en la base de desarrollo | Comprobar el SQL de los repositorios sin tocar Neon |
| 2026-11-29 | 0.2.0 | Se aplicó la migración 0005 en la base de desarrollo. 18 de 18 casos con datos `demo` y `ensayo` que no se guardaron; las reglas `piloto` se revisaron por su definición | Dejar la base de desarrollo al día sin crear jornadas piloto |
| 2026-11-29 | 0.2.0 | La bina probó la captura de jornadas y pedidos en la base de desarrollo y reportó que funcionó | Cerrar la prueba funcional de la fase 2 |
| 2026-11-29 | 0.2.0 | Cantidad y folio ya no recortan lo escrito: un valor demasiado largo se rechaza con su mensaje | Escribir 12000 guardaba 1200 sin avisar |
| 2026-11-29 | 0.2.0 | Al salir de una página se borran los errores de pedidos, preparación y correcciones, y se ignoran las respuestas que lleguen después | El error seguía en pantalla al volver |
| 2026-11-29 | 0.3.0 | Fase 3: vista del encargado (jornada preparada de hoy), registro de seguimientos, primera consulta y revisión del equipo | Pasos 2 a 4 del recorrido del PMV |
| 2026-11-29 | 0.3.0 | Migración `0006_seguimiento_y_consulta`: estado en cada seguimiento, texto de la acción, consulta única, registros inmutables y seguimiento solo sobre pedidos abiertos de una jornada preparada. **No aplicada** | Que la base exija las reglas del seguimiento |
| 2026-11-29 | 0.3.0 | Motivos y notas ya no se recortan: un texto largo se rechaza con su mensaje | Mismo criterio que en folio y cantidad |
| 2026-11-29 | 0.3.0 | El recorrido usa una base desechable por archivo | Dos recorridos en la misma base fallaban según el orden |
| 2026-11-29 | 0.3.0 | Recorrido en el navegador con una base local desechable. Se corrigieron el panel de seguimiento, que podía quedar cortado en escritorio, y en celular, donde aparecía fuera de la pantalla | Que el formulario siempre se alcance |
| 2026-11-29 | 0.3.0 | Se aplicó la migración 0006 en la base de desarrollo. 17 de 17 casos con datos `demo` que no se guardaron; no se creó ninguna jornada piloto | Dejar la base de desarrollo al día |
| 2026-11-29 | 0.3.0 | La acción de seguimiento, los motivos y las notas parten las palabras largas (`wrap-anywhere`) | A 390 px, 60 letras seguidas ensanchaban la página hasta 564 px (encargado) y 872 px (jornada del equipo) |
| 2026-11-29 | 0.3.0 | Preparación para publicar: `vercel.json` (región `cle1`, solo `main`), `npm run destino`, `docs/publicacion.md` y regla de preguntar antes de cada push a `main`. Todavía no se crea nada en Neon ni en Vercel | Publicar en Vercel para ensayar, con una base de producción separada |
| 2026-11-29 | 0.3.0 | La nota de un pedido vuelve a separarse de su etiqueta («Nota: texto») | Se veía «Nota:texto» |
| 2026-11-29 | 0.3.0 | `docs/publicacion.md` describe lo publicado. Consultas de solo lectura: el sitio responde y la base nueva de Neon no tiene las tablas de la aplicación; falta confirmar a qué base apunta | La guía decía que no había proyecto ni base de producción |
| 2026-11-29 | 0.4.0 | Fase 4: observación diaria (X01) con borrador, revisión, correcciones completas y consulta de lo registrado por el sistema. Aprobamos en el chat la propuesta de edición y reglas | Paso 5 del recorrido del PMV |
| 2026-11-29 | 0.4.0 | Migración `0007_observacion_diaria`: rangos y textos, revisión explicada, versión guardada, lo revisado fijo, sin borrado y tabla de correcciones. 193 casos en local. **No aplicada** | Que la base exija las reglas de la observación |
| 2026-11-29 | 0.4.0 | Recorrido en el navegador con una base local desechable: borrador, revisión, corrección, 390 px sin desplazamiento horizontal y encargado devuelto a su página | Comprobar la fase sin tocar Neon |
| 2026-11-29 | 0.4.0 | Se aplicó la migración 0007 en la base de desarrollo. 18 de 18 casos en un bloque que se deshace, con una jornada `demo`; no quedó ningún dato ni se creó ninguna jornada piloto | Dejar la base de desarrollo al día |
| 2026-11-29 | 0.4.0 | Lo escrito en la observación sin guardar se conserva al cambiar de página, avisa antes de cerrar la pestaña y se borra al cerrar sesión | Se perdía sin avisar |
| 2026-11-29 | 0.4.0 | Migración `0008_correccion_explicada` y la misma regla en la aplicación. 203 casos en local. **No aplicada** | Una corrección podía dejar faltantes sin explicar |
| 2026-11-29 | 0.4.0 | Reintentar un envío que sí llegó cuenta como guardado, sin duplicar correcciones | Decía que no se habían guardado los cambios |
| 2026-11-29 | 0.4.0 | Se aplicó la migración 0008 en la base de desarrollo. 11 de 11 casos en un bloque que se deshace, con una jornada `demo`; no quedó ningún dato | Dejar la base de desarrollo al día |
| 2026-11-29 | 0.4.0 | La bina ejecutó `db:migrate` y `semilla` en la base de producción `neon-purple-pebble`. Las tablas y reglas se comprobaron con una lectura del esquema. El sitio publicado todavía no usa esa base | Separar producción de desarrollo |
| 2026-11-29 | 0.4.0 | La bina apuntó `DATABASE_URL` de Vercel a la base de producción, generó un `SESSION_SECRET` nuevo y dejó ambas variables solo en Production | El sitio publicado usaba otra base |
| 2026-11-29 | 0.4.0 | Publicada con la base de producción. La bina recorrió con `DEMO` y origen `demo` en computadora: equipo, encargado y observación; reportó que funcionó. Falta el celular. Sin jornadas piloto | Verificar la publicación |
| 2026-11-29 | 0.4.0 | Si otra persona revisa la observación, los cambios sin guardar se muestran para copiarlos y descartarlos. Probado en el navegador con dos pestañas y una base local. **Sin publicar** | El texto desaparecía y el navegador seguía preguntando si salir |
| 2026-11-29 | 0.5.0 | Fase 5: indicadores en el Model, pantalla, CSV y exclusión de jornadas piloto, con las seis decisiones del asesor y los detalles confirmados en el chat. Migración `0009_exclusion_jornada`, **no aplicada**. Probado solo en bases locales desechables | Paso 6 del recorrido del PMV |

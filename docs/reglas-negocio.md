# Reglas de negocio

Las reglas de **acceso**, de **captura de jornadas y pedidos**, de **consulta y seguimiento** de **observación diaria** y de **uso completo, indicadores y exportación** están programadas.

## Acceso

- No hay registro público. El equipo crea los accesos de encargado; los usuarios del equipo se crean con el script.
- Usuarios codificados (`equipo-01`, `neg-a-01`): sin nombres ni teléfonos.
- El sistema genera la contraseña y la muestra una sola vez. No se puede consultar después.
- El encargado siempre pertenece a un negocio y solo ve el suyo; el equipo no pertenece a ninguno.
- El rol y el negocio salen de la sesión.
- Una sesión dura 8 horas. Restablecer, desactivar, activar o cerrar sesión la invalidan.
- Cerrar sesión siempre borra la cookie del navegador y vuelve al inicio. Si la base falla en ese momento, una copia de la cookie en otro lugar sigue sirviendo hasta que caduque (8 horas como máximo).
- Con una contraseña a la vista no se crean ni restablecen otros accesos. Restablecer un acceso desactivado no lo activa, y el panel lo avisa.
- 5 intentos fallidos bloquean 15 minutos. Restablecer la contraseña quita el bloqueo.
- El mensaje de error es el mismo para usuario inexistente, contraseña incorrecta, acceso desactivado o bloqueado.
- Desde el panel nadie puede desactivar ni restablecer su propio acceso.

Para el experimento: si un encargado no puede entrar en una jornada elegible (también por bloqueo), es una **falla de acceso** y permanece en el denominador.

## Jornada y elegibilidad

- Una jornada pertenece a un negocio.
- Es **elegible** si el negocio opera, hay al menos un pedido abierto o sin confirmar y está prevista una decisión de seguimiento.
- La elegibilidad se registra **antes** de mostrar la vista y no se reescribe. Una corrección se anota aparte.
- Cada jornada guarda la versión de la aplicación y su origen: `demo`, `ensayo` o `piloto`. **Solo `piloto` cuenta en los resultados.**
- Zona horaria: `America/Mexico_City`.

## Captura de jornadas (equipo)

- Solo el rol `equipo` captura jornadas, correcciones y pedidos. El encargado no puede.
- La elegibilidad la calcula la aplicación con tres preguntas; las tres deben ser «sí». Se guarda el resultado, no cada respuesta.
- Si no es elegible, el motivo es obligatorio. Si es elegible no se guarda motivo.
- Antes de guardar se muestra un resumen: la jornada no se puede editar.
- La fecha es hoy por defecto y nunca futura.
- Una jornada `piloto` solo puede ser de hoy, nunca del negocio `DEMO` y requiere una confirmación aparte.
- Cada jornada guarda la versión de la aplicación.
- No hay dos jornadas con el mismo negocio, fecha y origen; la aplicación enlaza la existente.
- Una corrección se agrega con motivo y queda en el historial. El original no cambia.

## Captura de pedidos (equipo)

- Folio: de 1 a 20 caracteres `A-Z`, `0-9` y guion. Las letras sin acento se convierten a mayúsculas; los espacios y otros símbolos se rechazan. Único por jornada.
- Cantidad: entero de 1 a 9999.
- Un dato que falta (cantidad, estado u hora) queda vacío, nunca cero, y exige una nota. Si no falta nada, no se guarda nota.
- La hora de actualización se captura con día, en hora de Ciudad de México, y no puede ser futura.
- Motivos y notas: al menos una letra o un número, hasta 300 caracteres, con aviso de no escribir datos personales.

## Preparación

- Antes de preparar se puede editar o borrar un pedido.
- Después solo se agregan pedidos o se cambian cantidad, estado, hora y nota, y se actualiza `actualizada_en`. La preparación no se deshace.
- Si una jornada elegible no tiene pedidos pendientes ni sin confirmar, se avisa al preparar. La elegibilidad no cambia.
- Editar un pedido reemplaza el valor anterior: no queda historial.

## Vista del encargado

- Solo ve la jornada **preparada** de **hoy** (Ciudad de México) de su negocio, sea o no elegible. «Hoy» se calcula en cada petición.
- Si hay varias, se muestra `piloto`, luego `ensayo`, luego `demo`. Si no es `piloto`, la pantalla lo indica. Sin jornada preparada, lo dice.
- Lista los pedidos pendientes y sin confirmar con folio, cantidad, estado y hora de actualización. Lo que falta se muestra «Sin dato».
- Los pedidos sin estado van aparte y no admiten seguimiento. Los cerrados no se muestran.
- Nunca ve notas, motivos, correcciones ni observaciones: sus consultas no leen esas columnas ni tablas.
- La lista no cambia sola; el botón **Actualizar** la vuelve a cargar.

## Seguimiento

- Necesita un pedido, una acción (1 a 300 caracteres, con al menos una letra o un número) y un responsable: `encargado`, `mostrador` o `repartidor`. Nada viene elegido.
- La pantalla avisa que no se escriban datos personales. El texto no se recorta: si es largo, se rechaza.
- Registrar **no cambia el pedido**: sigue pendiente hasta que el negocio verifique.
- Se guarda el estado que tenía el pedido en ese momento.
- Un pedido admite varios seguimientos. No se editan ni se borran.
- Enviar dos veces el mismo formulario guarda uno solo.
- Si cambió el día, o la jornada o el pedido ya no corresponden, se rechaza y se pide actualizar.
- El equipo los ve en la jornada, solo lectura.

## Primera consulta

- Se guarda el evento `vista_consultada` una sola vez por jornada, con la versión de la aplicación.
- Lo envía el navegador cuando la vista está visible; precargar la página no lo registra.
- Se registra aunque la jornada no tenga pedidos pendientes. Sin jornada preparada no hay evento.
- La hora indica que la pantalla **se mostró**, no que se leyó.
- Si el envío falla, queda **faltante**; se vuelve a intentar al abrir la vista otra vez.

## Observación diaria (X01)

- Solo el equipo, desde una jornada **preparada**, sea o no elegible. Una por jornada.
- Campos: consultó, identificó folio pendiente, tipo de ayuda, paso donde se ayudó, minutos de preparación, corrección y permisos, falla de acceso, incidente y explicación.
- Nada viene elegido y una respuesta se puede quitar. Lo vacío queda **faltante**, nunca «no» ni cero. El cero sí es un valor.
- Faltantes posibles: consultó, folio, ayuda, los tres minutos y falla de acceso.
- Minutos: enteros de 0 a 1440. Textos: al menos una letra o un número, hasta 300 caracteres; no se recortan.
- El paso solo se anota si la ayuda es de navegación o decisión dictada.
- Incidente vacío significa sin dato; si no hubo, se escribe «Ninguno».
- Es **borrador** hasta marcarla como revisada. Revisar con faltantes exige explicación.
- **Revisada no se edita.** Un error se anota con una corrección: motivo y todos los datos como debieron quedar. El original no cambia y las correcciones no se editan ni se borran.
- Una corrección con faltantes exige explicación, igual que al revisar.
- Ninguna observación se borra.
- Si otra persona guardó antes, no se pisa: se avisa y hay que partir de lo nuevo.
- Reintentar un envío que sí llegó (lo guardado es igual a lo enviado) cuenta como guardado y no duplica correcciones.
- Lo escrito sin guardar se conserva al cambiar de página dentro de la aplicación. El navegador avisa antes de recargar o cerrar la pestaña. Se borra al cerrar sesión o al mostrarse el inicio de sesión.
- Si otra persona la marca como revisada mientras hay cambios sin guardar, se muestran para copiarlos, con un botón para descartarlos.
- La primera consulta y los seguimientos del sistema se muestran solo para consulta.
- El encargado no la ve ni puede llamarla.

## Uso completo

Se cumplen todas:

1. Consultó la vista.
2. Identificó un folio pendiente.
3. Registró una acción.
4. Registró un responsable.
5. La decisión no fue dictada.

- La ayuda de navegación se anota, pero no lo invalida.
- Abrir la pantalla, por sí solo, no es uso completo.
- Una falla de acceso en una jornada elegible permanece en el denominador. Si impide la tarea, el uso es incompleto.
- Se **calcula** con una regla del Model; no se captura a mano.

## Datos faltantes

Un dato perdido es "faltante": nunca se convierte en éxito ni en fracaso, y vuelve **no concluyente** el resultado.

## Indicadores

| Indicador | Cálculo | Meta |
|---|---|---|
| Principal | jornadas con uso completo ÷ jornadas elegibles × 100 | ≥ 80 % global y en cada negocio |
| Protección de carga | jornadas con preparación + corrección + permisos ≤ 20 minutos-persona | en al menos el 80 % de las jornadas |
| Diagnóstico | porcentaje de jornadas con ayuda de navegación | sin meta |

- Se toman las primeras 5 jornadas elegibles de cada negocio, en una ventana de hasta 2 semanas.
- Sin jornadas elegibles, el indicador es **"no calculable"**.

Las precisiones están en «Decisiones acordadas» y «Detalles del cálculo». Siempre se muestran numerador y denominador; el porcentaje solo cuando hay resultado.

## Exclusión de una jornada piloto

- Solo el equipo, solo jornadas `piloto`, con motivo (hasta 300 caracteres).
- No se deshace ni se edita. La jornada no se borra.
- No cuenta en los indicadores ni abre la ventana; sigue en la pantalla y en el CSV, con su motivo.
- El encargado deja de verla y no admite consultas ni seguimientos nuevos.
- No se puede crear otra `piloto` de ese negocio en esa fecha.

## Exportación CSV

- Solo el equipo. Una fila por jornada `piloto`, cuente o no, con su situación.
- Sin nombres, teléfonos, domicilios, usuarios ni identificadores. Los textos libres (acciones, motivos, incidente y explicación) salen como se escribieron: conviene revisarlos antes de compartir.
- Un dato que falta se escribe `faltante`, nunca 0. `no aplica` indica que no corresponde.
- Los resultados solo se llenan en las jornadas que cuentan.
- Fechas `AAAA-MM-DD` y `AAAA-MM-DD HH:mm` en Ciudad de México.
- UTF-8 con marca, comas y todo entre comillas. Un texto que parezca fórmula (empieza con `=`, `+`, `-`, `@`, tabulador o salto) lleva un apóstrofo delante.

## Lo que ya protege la base de datos

| Regla | Restricción |
|---|---|
| Folio único por jornada | `pedidos_folio_por_jornada` |
| Una jornada por negocio, fecha y origen | `jornadas_negocio_fecha_origen` |
| Una observación por jornada | llave primaria `jornada_id` |
| El encargado tiene negocio y el equipo no (0004) | `accesos_negocio_segun_rol` |
| Usuario obligatorio y único (0004) | `accesos_usuario_unico` |
| Usuario de 3 a 32 caracteres: minúsculas, números y guion (0004) | `accesos_usuario_valido` |
| La contraseña se guarda como hash scrypt, nunca vacía ni en texto (0004) | `accesos_hash_clave_valido` |
| Intentos no negativos y versión de sesión desde 1 (0004) | `accesos_intentos_no_negativos`, `accesos_version_sesion_positiva` |
| Cantidad mayor que cero, si existe | `pedidos_cantidad_positiva` |
| Minutos de 0 a 1440, si existen (0007) | `observaciones_minutos_en_rango` |
| La acción tiene al menos una letra o número y hasta 300 caracteres (0006) | `seguimientos_accion_valida` |
| Solo se sigue un pedido pendiente o sin confirmar de una jornada preparada; se copia su estado (0006) | disparador `seguimientos_alta_valida`, `seguimientos_estado_abierto` |
| Los seguimientos no se editan, borran ni vacían (0006) | disparadores `seguimientos_inmutables`, `seguimientos_sin_vaciado` |
| Una sola primera consulta por jornada (0006) | índice `eventos_primera_consulta` |
| Los eventos no se editan, borran ni vacían (0006) | disparadores `eventos_inmutables`, `eventos_sin_vaciado` |
| Textos de la observación con letra o número y hasta 300 (0007) | `observaciones_paso_valido`, `observaciones_incidente_valido`, `observaciones_explicacion_valida` |
| El paso solo con ayuda (0007) | `observaciones_paso_solo_con_ayuda` |
| Revisar con faltantes exige explicación (0007) | `observaciones_revision_explicada` |
| Observación solo de jornada preparada, sin cambiar de jornada, revisada fija y horas puestas por la base (0007) | disparador `observaciones_validas` |
| Las observaciones no se borran ni vacían (0007) | disparadores `observaciones_sin_borrado`, `observaciones_sin_vaciado` |
| Correcciones con motivo, número único y las mismas reglas de datos (0007) | restricciones `correcciones_observacion_*` |
| Una corrección con faltantes exige explicación (0008) | `correcciones_observacion_explicada` |
| Exclusión solo de `piloto`, con motivo y hora puesta por la base (0009) | `exclusiones_jornada_motivo_valido`, disparador `exclusiones_jornada_alta_valida` |
| Las exclusiones no se editan, borran ni vacían (0009) | disparadores `exclusiones_jornada_inmutables`, `exclusiones_jornada_sin_vaciado` |
| Una jornada excluida no admite seguimientos ni consultas (0009) | disparadores `seguimientos_sin_excluidas`, `eventos_sin_excluidas` |
| Solo se corrige lo revisado; las correcciones no se editan, borran ni vacían (0007) | disparadores `correcciones_observacion_alta_valida`, `correcciones_observacion_inmutables`, `correcciones_observacion_sin_vaciado` |
| Elegibilidad, motivo y hora de registro no se reescriben | disparador `jornadas_elegibilidad_inmutable` |
| El motivo de una corrección tiene al menos una letra o número (0005) | `correcciones_elegibilidad_motivo_no_vacio` |
| Las jornadas `piloto` no se borran (0003) | disparador `jornadas_piloto_sin_borrado` |
| Negocio, fecha, origen y versión de una jornada no se modifican (0002) | disparador `jornadas_identidad_inmutable` |
| Las correcciones no se editan ni se borran (0002) | disparador `correcciones_elegibilidad_inmutables` |
| La tabla de correcciones no se vacía (0002) | disparador `correcciones_elegibilidad_sin_vaciado` |
| Folio con formato `A-Z`, `0-9` y guion, de 1 a 20 (0005) | `pedidos_folio_valido` |
| Motivo de jornada obligatorio si no es elegible y con letra o número (0005) | `jornadas_motivo_valido` |
| Nota con letra o número (0005) | `pedidos_nota_valida` |
| Nota obligatoria si falta cantidad, estado u hora (0005) | `pedidos_nota_si_falta_dato` |
| Sin fechas futuras; `piloto` solo de hoy y nunca `DEMO` (0005) | disparador `jornadas_alta_valida` |
| La preparación no se deshace (0005) | disparador `jornadas_preparacion_fija` |
| Tras preparar no se borran pedidos ni cambian folio o jornada (0005) | disparador `pedidos_preparados_protegidos` |

La marca indica la migración que agregó o cambió la regla.

Todas están aplicadas en la base de desarrollo (2026-11-29). Las de la 0009 que exigirían una jornada `piloto` solo se probaron en local; en desarrollo se revisó que estén definidas. Las demás se probaron allí con datos `demo` y `ensayo` que no se guardaron. Las reglas sobre jornadas `piloto` (solo de hoy, nunca `DEMO`, sin borrado) solo se probaron en local; en la base de desarrollo se revisó que estén definidas.

`npm run test:db` comprueba las protecciones y `npm run test:recorrido` el recorrido de la aplicación.

Consecuencias que la aplicación debe respetar:

- Una jornada capturada con negocio, fecha, origen o versión equivocados no se puede editar. Conviene confirmar esos datos antes de guardar.
- Una jornada `piloto` no se borra (0003). Una jornada `demo` o `ensayo` solo se puede borrar si no tiene datos asociados; si tiene correcciones, nunca, porque las correcciones no se borran.
- Una jornada registrada como `piloto` por error se queda: no se puede borrar ni cambiar de origen. Se excluye del cálculo con motivo.
- Una corrección equivocada se resuelve agregando otra.
- Un seguimiento equivocado se resuelve registrando otro.
- Desde la 0006, una jornada con consulta o seguimientos no se puede borrar, aunque sea de prueba.
- Quien administra la base puede desactivar los disparadores; protegen contra errores, no contra el administrador.

## Caracteres invisibles

- **Folios:** resuelto con la 0005 y en la aplicación; solo se aceptan `A-Z`, `0-9` y guion.
- **Motivos y notas:** deben tener al menos una letra o un número, así que un texto solo invisible se rechaza. Pueden contener invisibles mezclados con texto.
- **Acción de seguimiento:** resuelto en la aplicación y con la 0006: exige una letra o un número.

## Decisiones tomadas (2026-11-25)

| Tema | Decisión |
|---|---|
| Corrección de elegibilidad | Tabla `correcciones_elegibilidad`; el valor original no se toca |
| No reescritura | Disparador en la base, además de la regla que tendrá el servicio |
| Estados del pedido | `pendiente`, `sin_confirmar`, `cerrado` (el negocio ya verificó) |
| Roles responsables | `encargado`, `mostrador`, `repartidor` |
| `observaciones.folio` | Sí/no: identificó un folio pendiente |
| `seguimientos.accion` | Texto libre; la interfaz avisará que no se escriban datos personales |

## Decisiones tomadas (2026-11-29)

| Tema | Decisión |
|---|---|
| Respuestas de elegibilidad | Se guarda solo el resultado y el motivo |
| Reglas nuevas de captura | También protegidas en la base (migración 0005) |
| Versión | `0.2.0` desde la fase 2 |
| Consulta | Se registra aunque no haya pendientes |
| Jornada no elegible | El encargado también la ve si está preparada |
| Lista del encargado | Botón **Actualizar** |
| Textos largos | Motivos y notas avisan en lugar de recortarse |
| Versión | `0.3.0` desde la fase 3 |
| Observación revisada | No se edita; correcciones completas con motivo |
| Revisar con faltantes | Permitido, con explicación obligatoria |
| Incidente vacío | Sin dato; «Ninguno» si no hubo |
| Guardados simultáneos | Se rechaza la versión vieja |
| Corrección con faltantes | Exige explicación (migración 0008) |
| Reintento idéntico | Cuenta como guardado |
| Lo no guardado | Se conserva en la memoria de la pestaña hasta cerrar sesión |
| Versión | `0.4.0` desde la fase 4 |

## Decisiones acordadas con el asesor (2026-11-29)

Para los indicadores. Programadas en la fase 5.

| # | Tema | Decisión |
|---|---|---|
| 1 | Elegibilidad corregida | Se calcula con la original; las correcciones se reportan aparte |
| 2 | Fuente del uso completo | Consulta, folio y ayuda salen de la observación; acción y responsable, de los seguimientos. Si la observación contradice al sistema, el dato queda faltante |
| 3 | Denominador y ventana | Los tres indicadores usan las mismas jornadas elegibles; 2 semanas desde la primera de cada negocio |
| 4 | `piloto` registrada por error | Se anota una exclusión con motivo, sin borrar, y se muestra en el CSV |
| 5 | Bloqueo de acceso | Se anota como falla de acceso; la jornada sigue contando |
| 6 | Observación corregida | Se usa la última corrección; un borrador cuenta como faltante |

## Detalles del cálculo (confirmados por la bina, 2026-11-29)

| | Tema | Regla |
|---|---|---|
| A | Una condición es «no» y otra falta | Uso incompleto: lo faltante ya no puede cambiarlo. Sin ningún «no» y con algo faltante, la jornada queda faltante |
| B | Qué es contradicción | Consulta «sí» sin evento; consulta «no» con evento; folio «no» con un seguimiento de un pedido que estaba pendiente. Los seguimientos de pedidos sin confirmar sí cuentan como acción y responsable |
| C | Ventana | Desde la primera jornada `piloto` elegible y no excluida del negocio: ese día y los 13 siguientes; de ellas, las 5 primeras |
| D | Veredicto | Con alguna jornada faltante, el negocio y el global son «no concluyente». Un negocio sin jornadas elegibles es «no calculable» y deja el global «no concluyente». Con menos de 5 y la ventana abierta, «provisional» |
| E | Exclusión | Solo jornadas `piloto`; no se deshace; el encargado deja de ver esa jornada. No se puede crear otra `piloto` del mismo negocio y día |
| F | Protección de carga | Suma conocida mayor que 20: no cumple, aunque falte un minuto. Si no pasa de 20 y falta alguno: faltante. La meta se juzga en el global y se muestra por negocio |

Además, **por confirmar**: una decisión dictada no cuenta como ayuda de navegación, porque el campo admite un solo tipo de ayuda.

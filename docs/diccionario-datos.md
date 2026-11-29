# Diccionario de datos

Fuente: `src/core/db/schema.ts`. Migraciones:

| Archivo en `drizzle/` | Contenido | Base de desarrollo |
|---|---|---|
| `0000_esquema_inicial.sql` | Tablas | Aplicada el 2026-11-29 |
| `0001_elegibilidad_inmutable.sql` | Disparador de elegibilidad | Aplicada el 2026-11-29 |
| `0002_protecciones_inmutabilidad.sql` | Jornada y correcciones inmutables, folio no vacío | Aplicada el 2026-11-29 |
| `0003_texto_visible_y_borrado_piloto.sql` | Acción y motivo con texto visible; jornadas piloto sin borrado | Aplicada el 2026-11-29 |
| `0004_acceso_con_usuario.sql` | Usuario, estado y sesión en `accesos` | Aplicada el 2026-11-29 |
| `0005_captura_jornadas_pedidos.sql` | Formato de folio, textos, notas, fechas, piloto y preparación | Aplicada el 2026-11-29 |
| `0006_seguimiento_y_consulta.sql` | Estado en el seguimiento, texto de la acción, primera consulta única y registros inmutables | Aplicada el 2026-11-29 |
| `0007_observacion_diaria.sql` | Reglas de la observación, versión guardada y correcciones | Aplicada el 2026-11-29 |
| `0008_correccion_explicada.sql` | Una corrección con faltantes exige explicación | Aplicada el 2026-11-29 |
| `0009_exclusion_jornada.sql` | Exclusión de jornadas piloto y sus protecciones | Aplicada el 2026-11-29 |

"Nulo: sí" significa que el dato puede faltar. Nulo no es cero ni "no". Las horas se guardan con zona horaria. Los `id` son UUID.

## negocios

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| id | uuid | no | Llave primaria |
| codigo | `NEG-A`, `NEG-B`, `DEMO` | no | Código del negocio; único |
| es_demo | booleano | no | Negocio ficticio; por defecto falso |

## accesos

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| id | uuid | no | Llave primaria |
| negocio_id | uuid | sí | Negocio; obligatorio para el encargado y vacío para el equipo |
| rol | `equipo`, `encargado` | no | Rol |
| usuario | texto | no | Código generado; único; 3 a 32 caracteres entre minúsculas, números y guion |
| hash_clave | texto | no | Hash scrypt de la contraseña (antes `hash_codigo`); nunca la contraseña |
| activo | booleano | no | Si puede entrar; por defecto verdadero |
| version_sesion | entero | no | Al aumentar, se invalidan las sesiones abiertas; empieza en 1 |
| intentos_fallidos | entero | no | Intentos seguidos sin éxito; empieza en 0 |
| bloqueado_hasta | fecha y hora | sí | Fin del bloqueo temporal |

## jornadas

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| id | uuid | no | Llave primaria |
| negocio_id | uuid | no | Negocio |
| fecha | fecha | no | Día local de la jornada |
| origen | `demo`, `ensayo`, `piloto` | no | Solo `piloto` cuenta |
| elegible | booleano | no | Resultado de la elegibilidad |
| motivo | texto | sí | Por qué no es elegible; obligatorio en ese caso. Sin datos personales |
| elegibilidad_registrada_en | fecha y hora | no | Momento del registro |
| version_app | texto | no | Versión de la aplicación |
| preparada_en | fecha y hora | sí | Cuándo quedó preparada; no se cambia |
| actualizada_en | fecha y hora | sí | Último pedido agregado o cambiado después de preparar |

Única: negocio_id + fecha + origen.

`elegible`, `motivo` y `elegibilidad_registrada_en` no se pueden modificar después de insertar la jornada. Tampoco `negocio_id`, `fecha`, `origen` ni `version_app`.

Las jornadas `piloto` no se pueden borrar.

## correcciones_elegibilidad

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| id | uuid | no | Llave primaria |
| jornada_id | uuid | no | Jornada corregida |
| elegible_corregido | booleano | no | Valor que debió registrarse |
| motivo | texto | no | Razón de la corrección; sin datos personales. Al menos una letra o número (0005) |
| creado_en | fecha y hora | no | Momento de la corrección |

Las filas solo se agregan: no se editan, no se borran y la tabla no se vacía.

## exclusiones_jornada

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| jornada_id | uuid | no | Llave primaria; jornada `piloto` excluida |
| motivo | texto | no | Razón; 1 a 300 caracteres. Sin datos personales |
| creado_en | fecha y hora | no | Momento; lo pone la base |

Las filas solo se agregan. Los indicadores no se guardan: se calculan al pedirlos.

## pedidos

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| id | uuid | no | Llave primaria |
| jornada_id | uuid | no | Jornada |
| folio | texto | no | Folio codificado, único por jornada: 1 a 20 caracteres `A-Z`, `0-9` y guion (0005) |
| cantidad | entero | sí | Cantidad; mayor que cero (la aplicación admite hasta 9999) |
| estado | `pendiente`, `sin_confirmar`, `cerrado` | sí | Estado |
| nota_faltante | texto | sí | Obligatoria si falta cantidad, estado u hora; sin datos personales |
| actualizado_en | fecha y hora | sí | Cuándo se actualizó el dato, según el negocio |

## seguimientos

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| id | uuid | no | Llave primaria |
| pedido_id | uuid | no | Pedido |
| accion | texto | no | Decisión de seguimiento; sin datos personales. 1 a 300 caracteres con al menos una letra o número (0006) |
| responsable | `encargado`, `mostrador`, `repartidor` | no | Rol responsable |
| estado_pedido | `pendiente`, `sin_confirmar` | no | Estado que tenía el pedido al registrar; lo escribe la base (0006) |
| creado_en | fecha y hora | no | Momento del registro |

Las filas solo se agregan.

## observaciones (formato X01)

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| jornada_id | uuid | no | Llave primaria; una por jornada |
| consulta | booleano | sí | Consultó la vista |
| folio | booleano | sí | Identificó un folio pendiente |
| ayuda | `ninguna`, `navegacion`, `decision_dictada` | sí | Tipo de ayuda |
| paso_ayuda | texto | sí | Paso en el que se ayudó; solo si la ayuda es `navegacion` o `decision_dictada` |
| minutos_preparacion | entero | sí | Minutos-persona, de 0 a 1440 |
| minutos_correccion | entero | sí | Minutos-persona, de 0 a 1440 |
| minutos_permisos | entero | sí | Minutos-persona, de 0 a 1440 |
| falla_acceso | booleano | sí | Hubo falla de acceso |
| incidente | texto | sí | Incidente. Vacío es sin dato; «Ninguno» si no hubo |
| explicacion | texto | sí | Explicación |
| revisada_en | fecha y hora | sí | Momento de la revisión; vacío mientras es borrador. La pone la base (0007) |
| actualizada_en | fecha y hora | no | Último guardado; sirve de versión. La pone la base, en milisegundos (0007) |

Los textos tienen de 1 a 300 caracteres con al menos una letra o número. Una observación revisada no se edita y ninguna se borra. El encargado nunca ve esta tabla.

## correcciones_observacion

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| id | uuid | no | Llave primaria |
| jornada_id | uuid | no | Observación corregida (revisada) |
| numero | entero | no | Orden de la corrección, desde 1; único por jornada |
| consulta … explicacion | los mismos de `observaciones` | sí | **Todos** los datos como debieron quedar |
| motivo | texto | no | Razón de la corrección, 1 a 300 caracteres; sin datos personales |
| creado_en | fecha y hora | no | Momento; lo pone la base |

Si falta algún dato obligatorio, `explicacion` es obligatoria (0008). Las filas solo se agregan. El encargado nunca ve esta tabla.

## eventos

| Columna | Tipo | Nulo | Significado |
|---|---|---|---|
| id | uuid | no | Llave primaria |
| jornada_id | uuid | no | Jornada |
| tipo | texto | no | Tipo de evento. Por ahora solo `vista_consultada`: primera vez que la vista se mostró al encargado |
| creado_en | fecha y hora | no | Momento |
| version_app | texto | no | Versión de la aplicación |

Hay como máximo un `vista_consultada` por jornada y las filas solo se agregan (0006).

## Borrado

Ninguna relación borra en cascada: la base impide eliminar un registro que tenga datos dependientes. Además, no se pueden borrar las correcciones de elegibilidad, las jornadas `piloto` ni (desde la 0006) los seguimientos y eventos, ni (desde la 0007) las observaciones y sus correcciones.

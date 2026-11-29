# Reglas de negocio

Estas reglas están **documentadas, no programadas**. En la fase 0 la base de datos solo protege las que se indican al final.

## Jornada y elegibilidad

- Una jornada pertenece a un negocio.
- Es **elegible** si el negocio opera, hay al menos un pedido abierto o sin confirmar y está prevista una decisión de seguimiento.
- La elegibilidad se registra **antes** de mostrar la vista y no se reescribe. Una corrección se anota aparte.
- Cada jornada guarda la versión de la aplicación y su origen: `demo`, `ensayo` o `piloto`. **Solo `piloto` cuenta en los resultados.**
- Zona horaria: `America/Mexico_City`.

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

## Lo que ya protege la base de datos

| Regla | Restricción |
|---|---|
| Folio único por jornada | `pedidos_folio_por_jornada` |
| Una jornada por negocio, fecha y origen | `jornadas_negocio_fecha_origen` |
| Una observación por jornada | llave primaria `jornada_id` |
| Todo encargado tiene negocio | `accesos_encargado_con_negocio` |
| Cantidad mayor que cero, si existe | `pedidos_cantidad_positiva` |
| Minutos no negativos, si existen | `observaciones_minutos_no_negativos` |
| La acción de seguimiento tiene al menos un carácter visible (0003) | `seguimientos_accion_no_vacia` |
| Elegibilidad, motivo y hora de registro no se reescriben | disparador `jornadas_elegibilidad_inmutable` |
| El motivo de una corrección tiene al menos un carácter visible (0003) | `correcciones_elegibilidad_motivo_no_vacio` |
| Las jornadas `piloto` no se borran (0003) | disparador `jornadas_piloto_sin_borrado` |
| Negocio, fecha, origen y versión de una jornada no se modifican (0002) | disparador `jornadas_identidad_inmutable` |
| Las correcciones no se editan ni se borran (0002) | disparador `correcciones_elegibilidad_inmutables` |
| La tabla de correcciones no se vacía (0002) | disparador `correcciones_elegibilidad_sin_vaciado` |
| El folio tiene al menos un carácter visible (0002) | `pedidos_folio_no_vacio` |

La marca indica la migración que agregó o cambió la regla.

Todas están aplicadas en la base de desarrollo (2026-11-29). Allí se probaron con datos que no se guardaron; el borrado de una jornada `piloto` solo se probó en local, y en la base de desarrollo se revisó la definición del disparador.

`npm run test:db` comprueba todas estas protecciones.

Consecuencias que la aplicación debe respetar:

- Una jornada capturada con negocio, fecha, origen o versión equivocados no se puede editar. Conviene confirmar esos datos antes de guardar.
- Una jornada `piloto` no se borra (0003). Una jornada `demo` o `ensayo` solo se puede borrar si no tiene datos asociados; si tiene correcciones, nunca, porque las correcciones no se borran.
- Una jornada registrada como `piloto` por error se queda: no se puede borrar ni cambiar de origen. Falta definir cómo excluirla de los resultados.
- Una corrección equivocada se resuelve agregando otra.
- Quien administra la base puede desactivar los disparadores; protegen contra errores, no contra el administrador.

## Validación pendiente: caracteres invisibles

**La validación de folios debe rechazar también caracteres invisibles**, como el espacio de ancho cero (U+200B).

- Hoy no ocurre: la base acepta un folio formado solo por U+200B. La prueba lo registra como limitación conocida.
- Con la configuración regional de la base (`C.UTF-8`), `[:space:]` sí cubre el espacio, el tabulador y los saltos de línea, pero no U+200B.
- La regla de la acción y del motivo (0003) usa el mismo criterio y tiene la misma limitación.
- Falta decidir qué caracteres se rechazan, también cuando van mezclados con texto visible (un folio que se ve igual a otro y se considera distinto), y programarlo en el Model y en una migración nueva.

## Decisiones tomadas (2026-11-25)

| Tema | Decisión |
|---|---|
| Corrección de elegibilidad | Tabla `correcciones_elegibilidad`; el valor original no se toca |
| No reescritura | Disparador en la base, además de la regla que tendrá el servicio |
| Estados del pedido | `pendiente`, `sin_confirmar`, `cerrado` (el negocio ya verificó) |
| Roles responsables | `encargado`, `mostrador`, `repartidor` |
| `observaciones.folio` | Sí/no: identificó un folio pendiente |
| `seguimientos.accion` | Texto libre; la interfaz avisará que no se escriban datos personales |

## Decisiones pendientes (revisar con el asesor)

1. **Corrección e indicador.** ¿El cálculo usa la elegibilidad original o la corregida?
2. **Fuente del uso completo.** Cómo se combinan `observaciones.consulta`, los `eventos` y los `seguimientos`, y qué pasa si se contradicen.
3. **Indicadores.** Denominador de la protección de carga y del diagnóstico (todas las jornadas o solo las elegibles) y desde cuándo corre la ventana de 2 semanas.
4. **Jornada `piloto` registrada por error.** Cómo se excluye del cálculo sin borrarla.

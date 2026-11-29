# Alcance

## Objetivo

Probar la hipótesis del experimento EXP-01: el encargado utiliza un registro común para identificar un pedido pendiente y registrar una decisión de seguimiento con folio y responsable.

## Dentro del PMV

| Paso | Quién | Qué | Estado |
|---|---|---|---|
| 1 | Equipo | Verificar elegibilidad y capturar folio, cantidad, estado y hora | Programado (fase 2) |
| 2 | Encargado | Consultar pendientes | Pendiente |
| 3 | Encargado | Elegir folio y registrar acción y responsable | Pendiente |
| 4 | Sistema | Guardar el seguimiento; el pedido sigue pendiente hasta la verificación del negocio | Pendiente |
| 5 | Equipo | Registrar la observación diaria (X01) | Pendiente |
| 6 | Equipo | Revisar indicadores y exportar CSV | Pendiente |

## Fuera de alcance

Pedidos de compradores, catálogo, GPS, pagos e integración con WhatsApp.

## Fase 0

Proyecto inicializado, carpetas, reglas de ESLint, variables de entorno validadas, esquema, migraciones, pruebas de la base y documentación.

## Fase 2 (actual)

Incluye: navegación entre accesos y jornadas, lista y alta de jornadas, correcciones de elegibilidad, captura de pedidos y marca de preparada.

No incluye: vista del encargado, seguimientos, observaciones, eventos, indicadores, exportación ni publicación. Tampoco borrar ni editar jornadas.

Estado: la bina probó la fase en la base de desarrollo el 2026-11-29 y reportó que funcionó. Queda pendiente revisar las reglas, el código y el diseño.

## Fase 1

Incluye: inicio y cierre de sesión, roles `equipo` y `encargado`, panel del equipo para crear, restablecer, activar y desactivar accesos, script de semilla y página provisional del encargado.

No incluye: registro público, creación de usuarios del equipo desde el panel, cambio de contraseña por el propio usuario, jornadas, pedidos, observaciones, indicadores ni publicación.

Estado: la bina probó el recorrido en la base de desarrollo el 2026-11-29 y reportó que funcionó. Queda pendiente revisar el código y el diseño.

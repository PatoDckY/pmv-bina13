# Alcance

## Objetivo

Probar la hipótesis del experimento EXP-01: el encargado utiliza un registro común para identificar un pedido pendiente y registrar una decisión de seguimiento con folio y responsable.

## Dentro del PMV

| Paso | Quién | Qué | Estado |
|---|---|---|---|
| 1 | Equipo | Verificar elegibilidad y capturar folio, cantidad, estado y hora | Programado (fase 2) |
| 2 | Encargado | Consultar pendientes | Programado (fase 3) |
| 3 | Encargado | Elegir folio y registrar acción y responsable | Programado (fase 3) |
| 4 | Sistema | Guardar el seguimiento; el pedido sigue pendiente hasta la verificación del negocio | Programado (fase 3) |
| 5 | Equipo | Registrar la observación diaria (X01) | Programado (fase 4) |
| 6 | Equipo | Revisar indicadores y exportar CSV | Programado (fase 5) |

## Fuera de alcance

Pedidos de compradores, catálogo, GPS, pagos e integración con WhatsApp.

## Fase 0

Proyecto inicializado, carpetas, reglas de ESLint, variables de entorno validadas, esquema, migraciones, pruebas de la base y documentación.

## Fase 5 (actual)

Incluye: uso completo por jornada, indicador principal, protección de carga, diagnóstico, exclusión de jornadas piloto registradas por error, pantalla de indicadores y descarga CSV.

No incluye: gráficas, filtros por fechas ni deshacer una exclusión. Tampoco jornadas piloto de prueba en desarrollo o producción.

Estado: probada en bases locales desechables y en el navegador con una base local. La migración 0009 está aplicada en las bases de desarrollo y de producción; publicada; la bina revisó que Indicadores muestre «No calculable». Faltan el CSV en Excel, el celular y la revisión de cálculo, código y diseño.

## Fase 4

Incluye: observación diaria (X01) sobre una jornada preparada, borrador, revisión, correcciones y consulta de lo que registró el sistema.

No incluye: uso completo, indicadores ni exportación. Tampoco jornadas piloto de prueba.

Estado: probada en bases locales desechables y en el navegador con una base local. Las migraciones 0007 y 0008 están aplicadas en las bases de desarrollo y de producción; la bina la probó en la publicada con datos `demo` y reportó que funcionó; falta probarla en celular y revisar reglas, código y diseño.

## Fase 3

Incluye: vista del encargado con la jornada preparada de hoy, pedidos pendientes y sin confirmar, registro de seguimientos, registro de la primera consulta y revisión de ambos por el equipo.

No incluye: observaciones (X01), uso completo, indicadores, exportación ni publicación. Tampoco editar o borrar seguimientos, ni que el encargado cambie un pedido.

Estado: probada en bases locales desechables. La migración 0006 está aplicada en la base de desarrollo; la bina todavía no ha probado la fase.

## Fase 2

Incluye: navegación entre accesos y jornadas, lista y alta de jornadas, correcciones de elegibilidad, captura de pedidos y marca de preparada.

No incluía: vista del encargado, seguimientos, observaciones, eventos, indicadores, exportación ni publicación. Tampoco borrar ni editar jornadas.

Estado: la bina probó la fase en la base de desarrollo el 2026-11-29 y reportó que funcionó. Queda pendiente revisar las reglas, el código y el diseño.

## Fase 1

Incluye: inicio y cierre de sesión, roles `equipo` y `encargado`, panel del equipo para crear, restablecer, activar y desactivar accesos, script de semilla y página provisional del encargado.

No incluye: registro público, creación de usuarios del equipo desde el panel, cambio de contraseña por el propio usuario, jornadas, pedidos, observaciones, indicadores ni publicación.

Estado: la bina probó el recorrido en la base de desarrollo el 2026-11-29 y reportó que funcionó. Queda pendiente revisar el código y el diseño.

# Alcance

## Objetivo

Probar la hipótesis del experimento EXP-01: el encargado utiliza un registro común para identificar un pedido pendiente y registrar una decisión de seguimiento con folio y responsable.

## Dentro del PMV

| Paso | Quién | Qué | Estado |
|---|---|---|---|
| 1 | Equipo | Verificar elegibilidad y capturar folio, cantidad, estado y hora | Pendiente |
| 2 | Encargado | Consultar pendientes | Pendiente |
| 3 | Encargado | Elegir folio y registrar acción y responsable | Pendiente |
| 4 | Sistema | Guardar el seguimiento; el pedido sigue pendiente hasta la verificación del negocio | Pendiente |
| 5 | Equipo | Registrar la observación diaria (X01) | Pendiente |
| 6 | Equipo | Revisar indicadores y exportar CSV | Pendiente |

## Fuera de alcance

Pedidos de compradores, catálogo, GPS, pagos e integración con WhatsApp.

## Fase 0 (actual)

Incluye: proyecto inicializado, carpetas, reglas de ESLint, validación de variables de entorno, esquema, migraciones aplicadas en la base de desarrollo, pruebas de la base en local, una prueba mínima y documentación.

No incluye: pantallas, funcionalidades, acceso, semilla de datos ni publicación.

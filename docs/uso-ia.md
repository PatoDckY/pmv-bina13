# Uso de IA

| Fecha | Herramienta | Qué apoyó | Qué revisamos o cambiamos nosotros | Qué falta comprobar |
|---|---|---|---|---|
| Antes de la fase 0 | Claude | El prompt inicial y la redacción de las reglas de negocio se prepararon con apoyo de Claude a partir de nuestros documentos | **Pendiente** | Cotejar el prompt y las reglas con nuestros documentos |
| 2026-11-25 | Claude Code (Claude Sonnet 5.5) | Fase 0: creación del proyecto, estructura, reglas de ESLint, configuración de Drizzle y Vitest, propuesta de esquema y documentación. Con autorización en el chat: aplicó las migraciones 0000 y 0001 y probó la conexión y sus protecciones | **Pendiente** | Revisar el código y los documentos; resolver las decisiones pendientes de `reglas-negocio.md` |
| 2026-11-29 | Claude Code (Claude Sonnet 5.5) | Migración 0002 (jornada y correcciones inmutables, folios no vacíos), sus pruebas en una base local desechable y actualización de documentos. Con autorización en el chat: aplicó las migraciones 0000 a 0002 en la base de desarrollo (que estaba vacía) y probó sus protecciones | **Pendiente** | Revisar el SQL; confirmar en Neon que es la rama de desarrollo |
| 2026-11-29 | Claude (chat) | Revisó la fase 0, la migración 0002 y el repositorio, detectó protecciones faltantes y redactó los prompts de corrección | **Pendiente** | Revisar sus hallazgos y los prompts |
| 2026-11-29 | Claude Code (Claude Sonnet 5.5) | Migración 0003, pruebas de la base en `tests/db/`, versiones fijas y actualización de documentos. Con autorización en el chat: aplicó la 0003 en la base de desarrollo y la verificó | **Pendiente** | Revisar el SQL y las pruebas; resolver los caracteres invisibles |

Completen la cuarta columna cuando hagan su revisión.

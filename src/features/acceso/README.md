# Acceso

Inicio y cierre de sesión y administración de accesos. Tabla: `accesos`.

| Archivo | Qué hace |
|---|---|
| `model/sesion.service.ts` | Iniciar y cerrar sesión; `exigirRol` |
| `model/acceso.service.ts` | Panel: crear, restablecer, activar y desactivar |
| `model/acceso.repository.ts` | Consultas a la base |
| `model/*.ts` restantes | Tipos y reglas puras |
| `actions/` | Server Actions: comprueban rol y validan |
| `viewmodel/` | Estado de las pantallas |
| `view/` | Pantallas y componentes |

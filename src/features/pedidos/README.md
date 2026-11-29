# Pedidos

Captura manual por el equipo: folio, cantidad, estado, hora y nota. No incluye pedidos hechos por compradores. La consulta del encargado todavía no existe.
Tabla: `pedidos`.

| Archivo | Qué hace |
|---|---|
| `model/reglas.ts` | Folio, datos faltantes y aviso al preparar |
| `model/pedido.service.ts` | Casos de uso con permisos |
| `model/pedido.repository.ts` | Consultas y `db.batch` |
| `actions/`, `viewmodel/`, `view/` | Server Actions, estado y pantallas |

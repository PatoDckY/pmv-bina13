# Scripts

`semilla.mts` (`npm run semilla`) crea los negocios y administra usuarios del equipo. Escribe en la base de `DATABASE_URL`. Las opciones están en el `README.md` principal.

Muestra las contraseñas una sola vez en la terminal y no las guarda en archivos. No crea datos de campo ni jornadas.

`destino.mjs` (`npm run destino`) dice a qué base apunta la ventana (origen, endpoint, servidor y base) sin conectarse ni mostrar la contraseña.

## Datos de práctica

`practica.mts` (`npm run practica`) carga **10 jornadas `ensayo`**, 5 de NEG-A y 5 de NEG-B, en 5 días seguidos que terminan el día de la carga (Ciudad de México). Sirven para ver la aplicación con datos; no cuentan en los indicadores, que siguen en «No calculable». **Solo la bina lo ejecuta contra producción.**

```powershell
npm run practica -- --simular
```

Muestra el plan sin conectarse a ninguna base.

```powershell
npm run practica -- --endpoint ep-...
```

Carga en la base de `DATABASE_URL`. El endpoint es el que muestra `npm run destino`.

| Protección | Cómo |
|---|---|
| Base correcta | `DATABASE_URL` debe estar definida **en la ventana** (nunca se lee `.env.local`) y su endpoint debe ser igual al de `--endpoint` |
| Nunca con datos reales | Se niega si existe cualquier jornada `piloto` |
| Una sola carga | Se niega si ya hay jornadas `ensayo` de NEG-A o NEG-B |
| Todo o nada | Todas las escrituras van en un solo `db.batch` |
| Datos coherentes | Antes de escribir valida cada jornada, pedido, seguimiento y observación con las reglas del Model; comprueba uso completo y carga ≤ 20 minutos-persona con `evaluarUso` y `evaluarCarga`, la continuidad de folios y el orden de las horas |
| Sin secretos | No muestra la dirección ni contraseñas; no crea, cambia ni borra accesos |

La historia de cada negocio (folios, cantidades, seguimientos, cierres, la ayuda de navegación y el único dato faltante, A-109 sin hora) está en `HISTORIAS`, dentro del script, y fue aprobada en el chat el 2026-11-30.

Horas: elegibilidad 08:00, pedidos 08:10, preparación 08:25, consulta 09:00, seguimientos 09:10 y 09:20, cierres 13:00 y 13:30. Si se carga antes de las 09:30, las de hoy se cuentan hacia atrás desde la carga; antes de la 01:00 se niega. Las horas de la observación las pone la base al cargar.

**No se puede deshacer desde la aplicación**: una jornada con consulta, seguimientos u observación no se borra.

Para ver la jornada de hoy como encargado, NEG-A y NEG-B necesitan un acceso de encargado (se crea en el panel del equipo).

Las pruebas (`tests/recorrido/practica*.recorrido.ts`) lo ejecutan solo contra la base local desechable.

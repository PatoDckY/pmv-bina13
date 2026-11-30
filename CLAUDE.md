@AGENTS.md

# PMV Bina 13

Proyecto académico (Integradora, 10.º B, Bina 13). Responde en español y actúa como guía: explica cada decisión con palabras sencillas.

## Contexto

Las purificadoras de agua de la región de Huejutla reciben pedidos por llamada, WhatsApp, mostrador y repartidor, y los controlan en libreta. El PMV es un **servicio concierge** (EXP-01). Hipótesis: el encargado utiliza un registro común para identificar un pedido pendiente y registrar una decisión de seguimiento con folio y responsable.

Recorrido: el equipo captura la jornada → el encargado consulta pendientes → registra acción y responsable → el pedido sigue pendiente hasta que el negocio verifique → el equipo registra la observación (X01) → el equipo revisa indicadores y exporta CSV.

**Fuera de alcance:** pedidos de compradores, catálogo, GPS, pagos e integración con WhatsApp.

## Reglas que no se rompen

Detalle completo en `docs/reglas-negocio.md`.

- La elegibilidad se registra antes de mostrar la vista y no se reescribe.
- Uso completo = consultó + identificó folio pendiente + acción + responsable + decisión no dictada. Se calcula en el Model; no se captura.
- Un dato perdido es "faltante": ni éxito ni fracaso, y vuelve no concluyente el resultado.
- Solo las jornadas `piloto` cuentan. Zona horaria `America/Mexico_City`.
- No inventes datos de campo. Todo dato de prueba es `demo` o `ensayo`.

## Arquitectura (MVVM)

`View → ViewModel → Actions → Service → Repository → DB`. Detalle en `docs/arquitectura.md`.

- Solo `*.screen.tsx` conecta vista y ViewModel.
- Repositorios (`*.repository.ts`), servicios (`*.service.ts`) y cliente de base de datos usan `import "server-only"`.
- View y ViewModel nunca importan repositorios ni `core/db`.
- No agregues abstracciones que el alcance no necesite.

## Diseño

- Sencillo y pensado primero para escritorio; sin desplazamiento horizontal a 320, 390, 768 y 1366 px. Referencia visual (datos ficticios): `docs/diseno/maquetas/`. Si difiere de la app en textos, etiquetas accesibles, formatos, campos o estados, manda la app.
- Solo tema claro. Colores como variables en `src/app/globals.css`: `tinta` (texto), `suave`, `barra`, `garrafon`, `garrafon-oscuro`, `garrafon-claro`, `seleccion`, `fondo`, `linea`, `borde` (campos), `activo`, `atencion`, `peligro`.
- Reutiliza las clases de ese archivo: `.boton*`, `.campo`, `.superficie`, `.titulo`, `.titulo-seccion`, `.titulo-bloque`, `.apoyo`, `.enlace`, `.opcion`, `.segmentos`, `.estado`, `.pastilla`, `.bloque`, `.franja-acciones`, `.aviso-*`.
- Letra Atkinson Hyperlegible; la variante monoespaciada para códigos, usuarios, contraseñas y folios. Título de página de 40 px y de sección de 22 px, peso 800.
- Equipo: menú lateral de 232 px desde 1024 px y arriba en pantallas angostas. Encargado: barra superior, lista y panel lateral fijo. Las listas se acomodan según su propio ancho (consultas de contenedor).
- El garrafón es un solo componente decorativo (`shared/ui/garrafon.tsx`); la información siempre va escrita al lado.
- Alineado a la izquierda. Textos en español, directos; los botones dicen lo que hacen. Los estados se leen en texto, no solo por color. En la vista del encargado ningún pedido se resalta como urgente.
- Foco visible, contraste AA y controles de al menos 44 px.

## Acceso (desde la fase 1)

- El rol y el negocio salen de la sesión (`exigirRol`), nunca de la URL ni de un formulario. Cada página y cada Server Action lo comprueban.
- Lo que lea la sesión va dentro de `<Suspense>`; no se usa `use cache` con datos de la sesión.

## Seguridad y privacidad

- Sin nombres, teléfonos ni domicilios. Negocios y folios codificados.
- Secretos solo en `.env.local`. Nunca pidas, muestres ni escribas `DATABASE_URL`.
- Cada Server Action comprueba rol y negocio. Un encargado nunca ve datos de otro negocio ni las notas del observador.

## Forma de trabajo

- Pregunta antes de aplicar migraciones, crear recursos en la nube o publicar.
- **Cada push a `main` publica en producción (Vercel): pregunta siempre antes de ese push**, aunque sea un cambio grande. Ver `docs/publicacion.md`.
- Commit local y push a otras ramas: hazlos sin preguntar cuando consideres que hay un cambio grande (no uno por cada ajuste) y solo si no hay errores: `lint`, `typecheck`, `test`, `build` y, si cambió la base, `test:db` deben pasar, sin secretos en lo que se sube. Avisa qué se subió. Fuera de esos casos, pregunta.
- Las migraciones y la semilla de producción las ejecuta la bina, nunca Claude.
- Si algo falla, muestra el error real.
- Versiones fijas, sin beta ni RC. Avisa antes de cambiar una.
- El driver HTTP de Neon no admite transacciones interactivas: usa `db.batch`.
- Antes de terminar: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db`, `npm run test:recorrido`, `npm run build`.
- Registra los cambios en `docs/bitacora.md` y el apoyo de IA en `docs/uso-ia.md`.

-- Pruebas de las protecciones de la base. Todos los datos son ficticios (demo / ensayo /
-- piloto de prueba) y viven dentro de una transacción que termina en ROLLBACK.
-- No se ejecuta a mano: lo lanza `npm run test:db` contra una base local desechable.
\set ON_ERROR_STOP on
\set QUIET on
\pset pager off

BEGIN;

-- Segunda barrera: fuera de la base desechable, se detiene antes de tocar nada.
DO $$
BEGIN
	IF current_database() <> 'pmv_prueba_desechable' THEN
		RAISE EXCEPTION 'Estas pruebas solo corren en la base local desechable.';
	END IF;
END
$$;

CREATE TEMP TABLE resultados (n serial, ok boolean, caso text, detalle text);

-- esperado = NULL: debe permitirse. En otro caso es el nombre de la restricción que debe
-- rechazar la orden ('' para el disparador de 0001, que no informa nombre).
-- Cada orden permitida se deshace para que los casos no dependan unos de otros.
CREATE FUNCTION pg_temp.probar(caso text, orden text, esperado text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE restriccion text;
BEGIN
	BEGIN
		EXECUTE orden;
		RAISE EXCEPTION USING ERRCODE = 'P0099';
	EXCEPTION
		WHEN SQLSTATE 'P0099' THEN
			INSERT INTO resultados (ok, caso, detalle) VALUES (esperado IS NULL, caso, 'permitido');
		WHEN integrity_constraint_violation THEN
			GET STACKED DIAGNOSTICS restriccion = CONSTRAINT_NAME;
			INSERT INTO resultados (ok, caso, detalle)
				VALUES (restriccion IS NOT DISTINCT FROM esperado, caso,
					'rechazado ' || coalesce(nullif(restriccion, ''), '(sin nombre de restricción)'));
	END;
END;
$$;

-- Datos base
INSERT INTO negocios (id, codigo, es_demo) VALUES
	('00000000-0000-0000-0000-000000000001', 'DEMO', true),
	('00000000-0000-0000-0000-000000000002', 'NEG-A', false);

-- a: demo con datos. b: piloto con datos. c, d, e: sin datos dependientes.
INSERT INTO jornadas (id, negocio_id, fecha, origen, elegible, version_app) VALUES
	('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000001', '2000-01-01', 'demo', true, 'prueba'),
	('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000002', (now() AT TIME ZONE 'America/Mexico_City')::date, 'piloto', true, 'prueba'),
	('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000001', '2000-01-02', 'demo', true, 'prueba'),
	('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-000000000001', '2000-01-02', 'ensayo', true, 'prueba'),
	('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-000000000002', (now() AT TIME ZONE 'America/Mexico_City')::date, 'ensayo', true, 'prueba');
-- La "e" es la piloto sin datos: se crea aparte porque comparte negocio y fecha con "b".
DELETE FROM jornadas WHERE id = '00000000-0000-0000-0000-00000000000e';
INSERT INTO negocios (id, codigo, es_demo) VALUES ('00000000-0000-0000-0000-000000000003', 'NEG-B', false);
INSERT INTO jornadas (id, negocio_id, fecha, origen, elegible, version_app) VALUES
	('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-000000000003', (now() AT TIME ZONE 'America/Mexico_City')::date, 'piloto', true, 'prueba');

INSERT INTO pedidos (id, jornada_id, folio, nota_faltante) VALUES
	('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'F-1', 'sin dato'),
	('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-00000000000b', 'F-1', 'sin dato');
INSERT INTO observaciones (jornada_id) VALUES ('00000000-0000-0000-0000-00000000000a');
INSERT INTO correcciones_elegibilidad (jornada_id, elegible_corregido, motivo) VALUES
	('00000000-0000-0000-0000-00000000000a', false, 'prueba');

-- f: jornada preparada con un pedido pendiente, uno cerrado y uno sin estado.
INSERT INTO jornadas (id, negocio_id, fecha, origen, elegible, version_app) VALUES
	('00000000-0000-0000-0000-00000000000f', '00000000-0000-0000-0000-000000000001', '2000-01-04', 'demo', true, 'prueba');
INSERT INTO pedidos (id, jornada_id, folio, cantidad, estado, actualizado_en, nota_faltante) VALUES
	('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-00000000000f', 'S-1', 1, 'pendiente', now(), NULL),
	('00000000-0000-0000-0000-000000000052', '00000000-0000-0000-0000-00000000000f', 'S-2', 1, 'cerrado', now(), NULL),
	('00000000-0000-0000-0000-000000000053', '00000000-0000-0000-0000-00000000000f', 'S-3', NULL, NULL, NULL, 'sin dato'),
	('00000000-0000-0000-0000-000000000054', '00000000-0000-0000-0000-00000000000f', 'S-4', 1, 'sin_confirmar', now(), NULL);
UPDATE jornadas SET preparada_en = now() WHERE id = '00000000-0000-0000-0000-00000000000f';

-- Un acceso existente, para probar usuarios repetidos y cambios.
INSERT INTO accesos (id, rol, usuario, hash_clave) VALUES
	('00000000-0000-0000-0000-0000000000a1', 'equipo', 'equipo-01', 'scrypt$prueba');

-- Oculta los avisos y la salida de cada caso; el resumen se muestra al final.
SET LOCAL client_min_messages = warning;
\o :nulo

-- Atajos para escribir los casos
\set ja '''00000000-0000-0000-0000-00000000000a'''
\set pa '''00000000-0000-0000-0000-0000000000f1'''

-- ---------- 0000: restricciones básicas
SELECT pg_temp.probar('folio válido',
	format('INSERT INTO pedidos (jornada_id, folio, nota_faltante) VALUES (%L, %L, ''sin dato'')', :ja, 'F-2'));
SELECT pg_temp.probar('folio repetido en la jornada',
	format('INSERT INTO pedidos (jornada_id, folio, nota_faltante) VALUES (%L, %L, ''sin dato'')', :ja, 'F-1'), 'pedidos_folio_por_jornada');
SELECT pg_temp.probar('jornada repetida (negocio, fecha, origen)',
	$q$INSERT INTO jornadas (negocio_id, fecha, origen, elegible, version_app) VALUES ('00000000-0000-0000-0000-000000000001', '2000-01-01', 'demo', true, 'prueba')$q$,
	'jornadas_negocio_fecha_origen');
SELECT pg_temp.probar('segunda observación de la jornada',
	format('INSERT INTO observaciones (jornada_id) VALUES (%L)', :ja), 'observaciones_pkey');
SELECT pg_temp.probar('cantidad cero',
	format('UPDATE pedidos SET cantidad = 0 WHERE id = %L', :pa), 'pedidos_cantidad_positiva');
SELECT pg_temp.probar('minutos negativos',
	format('UPDATE observaciones SET minutos_permisos = -1 WHERE jornada_id = %L', :ja), 'observaciones_minutos_no_negativos');
-- ---------- 0001: la elegibilidad no se reescribe
SELECT pg_temp.probar('cambiar elegible',
	format('UPDATE jornadas SET elegible = false WHERE id = %L', :ja), '');
SELECT pg_temp.probar('cambiar motivo de elegibilidad',
	format('UPDATE jornadas SET motivo = %L WHERE id = %L', 'otro', :ja), '');
SELECT pg_temp.probar('cambiar hora de elegibilidad',
	format('UPDATE jornadas SET elegibilidad_registrada_en = now() - interval %L WHERE id = %L', '1 day', :ja), '');

-- ---------- 0002: identidad, correcciones y folios
SELECT pg_temp.probar('actualizar preparada_en y actualizada_en',
	format('UPDATE jornadas SET preparada_en = now(), actualizada_en = now() WHERE id = %L', :ja));
SELECT pg_temp.probar('reescribir los mismos valores de identidad',
	format('UPDATE jornadas SET negocio_id = negocio_id, fecha = fecha, origen = origen, version_app = version_app WHERE id = %L', :ja));
SELECT pg_temp.probar('cambiar negocio_id',
	format('UPDATE jornadas SET negocio_id = %L WHERE id = %L', '00000000-0000-0000-0000-000000000002', :ja), 'jornadas_identidad_inmutable');
SELECT pg_temp.probar('cambiar fecha',
	format('UPDATE jornadas SET fecha = %L WHERE id = %L', '2000-02-01', :ja), 'jornadas_identidad_inmutable');
SELECT pg_temp.probar('cambiar origen',
	format('UPDATE jornadas SET origen = %L WHERE id = %L', 'piloto', :ja), 'jornadas_identidad_inmutable');
SELECT pg_temp.probar('cambiar version_app',
	format('UPDATE jornadas SET version_app = %L WHERE id = %L', 'otra', :ja), 'jornadas_identidad_inmutable');
SELECT pg_temp.probar('agregar otra corrección',
	format('INSERT INTO correcciones_elegibilidad (jornada_id, elegible_corregido, motivo) VALUES (%L, true, %L)', :ja, 'prueba 2'));
SELECT pg_temp.probar('editar una corrección',
	$q$UPDATE correcciones_elegibilidad SET motivo = 'otro'$q$, 'correcciones_elegibilidad_inmutables');
SELECT pg_temp.probar('borrar una corrección',
	$q$DELETE FROM correcciones_elegibilidad$q$, 'correcciones_elegibilidad_inmutables');
SELECT pg_temp.probar('vaciar las correcciones',
	$q$TRUNCATE correcciones_elegibilidad$q$, 'correcciones_elegibilidad_sin_vaciado');
SELECT pg_temp.probar('folio vacío',
	format('INSERT INTO pedidos (jornada_id, folio, nota_faltante) VALUES (%L, %L, ''sin dato'')', :ja, ''), 'pedidos_folio_valido');
SELECT pg_temp.probar('folio con espacios, tabulador y saltos',
	format('INSERT INTO pedidos (jornada_id, folio, nota_faltante) VALUES (%L, %L, ''sin dato'')', :ja, E' \t\r\n'), 'pedidos_folio_valido');

\set ps '''00000000-0000-0000-0000-000000000051'''
-- ---------- 0003: acción y motivo con texto visible
SELECT pg_temp.probar('acción válida',
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', :ps, 'llamar', 'encargado'));
SELECT pg_temp.probar('acción con texto rodeado de saltos',
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', :ps, E'\n\tllamar\n', 'encargado'));

SELECT pg_temp.probar('acción ' || v.nombre,
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', :ps, v.texto, 'encargado'),
	'seguimientos_accion_valida')
FROM (VALUES ('vacía', ''), ('solo espacios', '   '), ('solo tabuladores', E'\t\t'),
	('solo saltos de línea', E'\n\r\n'), ('mezcla de blancos', E' \t\r\n\f\x0B')) AS v(nombre, texto);

SELECT pg_temp.probar('motivo de corrección ' || v.nombre,
	format('INSERT INTO correcciones_elegibilidad (jornada_id, elegible_corregido, motivo) VALUES (%L, true, %L)', :ja, v.texto),
	'correcciones_elegibilidad_motivo_no_vacio')
FROM (VALUES ('vacío', ''), ('solo espacios', '   '), ('solo tabuladores', E'\t\t'),
	('solo saltos de línea', E'\n\r\n'), ('mezcla de blancos', E' \t\r\n\f\x0B')) AS v(nombre, texto);

-- ---------- 0003: borrado de jornadas
SELECT pg_temp.probar('borrar jornada demo sin datos',
	$q$DELETE FROM jornadas WHERE id = '00000000-0000-0000-0000-00000000000c'$q$);
SELECT pg_temp.probar('borrar jornada ensayo sin datos',
	$q$DELETE FROM jornadas WHERE id = '00000000-0000-0000-0000-00000000000d'$q$);
SELECT pg_temp.probar('borrar jornada piloto sin datos',
	$q$DELETE FROM jornadas WHERE id = '00000000-0000-0000-0000-00000000000e'$q$, 'jornadas_piloto_sin_borrado');
SELECT pg_temp.probar('borrar jornada piloto con datos',
	$q$DELETE FROM jornadas WHERE id = '00000000-0000-0000-0000-00000000000b'$q$, 'jornadas_piloto_sin_borrado');
SELECT pg_temp.probar('borrado en lote que incluye una piloto',
	$q$DELETE FROM jornadas WHERE id IN ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000e')$q$, 'jornadas_piloto_sin_borrado');
SELECT pg_temp.probar('cambiar piloto a demo para poder borrarla',
	$q$UPDATE jornadas SET origen = 'demo' WHERE id = '00000000-0000-0000-0000-00000000000e'$q$, 'jornadas_identidad_inmutable');
SELECT pg_temp.probar('vaciar jornadas en cascada',
	$q$TRUNCATE jornadas CASCADE$q$, 'correcciones_elegibilidad_sin_vaciado');
SELECT pg_temp.probar('vaciar negocios en cascada',
	$q$TRUNCATE negocios CASCADE$q$, 'correcciones_elegibilidad_sin_vaciado');
SELECT pg_temp.probar('borrar jornada demo con datos dependientes',
	format('DELETE FROM jornadas WHERE id = %L', :ja), 'correcciones_elegibilidad_jornada_id_jornadas_id_fk');

-- ---------- 0004: accesos
\set negocio '''00000000-0000-0000-0000-000000000001'''
\set acceso '''00000000-0000-0000-0000-0000000000a1'''

SELECT pg_temp.probar('encargado con negocio',
	format('INSERT INTO accesos (rol, negocio_id, usuario, hash_clave) VALUES (%L, %L, %L, %L)', 'encargado', :negocio, 'demo-01', 'scrypt$prueba'));
SELECT pg_temp.probar('equipo sin negocio',
	format('INSERT INTO accesos (rol, usuario, hash_clave) VALUES (%L, %L, %L)', 'equipo', 'equipo-02', 'scrypt$prueba'));
SELECT pg_temp.probar('encargado sin negocio',
	format('INSERT INTO accesos (rol, usuario, hash_clave) VALUES (%L, %L, %L)', 'encargado', 'demo-02', 'scrypt$prueba'),
	'accesos_negocio_segun_rol');
SELECT pg_temp.probar('equipo con negocio',
	format('INSERT INTO accesos (rol, negocio_id, usuario, hash_clave) VALUES (%L, %L, %L, %L)', 'equipo', :negocio, 'equipo-03', 'scrypt$prueba'),
	'accesos_negocio_segun_rol');
SELECT pg_temp.probar('usuario repetido',
	format('INSERT INTO accesos (rol, usuario, hash_clave) VALUES (%L, %L, %L)', 'equipo', 'equipo-01', 'scrypt$prueba'),
	'accesos_usuario_unico');
SELECT pg_temp.probar('sin usuario',
	format('INSERT INTO accesos (rol, hash_clave) VALUES (%L, %L)', 'equipo', 'scrypt$prueba'), '');

SELECT pg_temp.probar('usuario ' || v.nombre,
	format('INSERT INTO accesos (rol, usuario, hash_clave) VALUES (%L, %L, %L)', 'equipo', v.texto, 'scrypt$prueba'),
	'accesos_usuario_valido')
FROM (VALUES ('vacío', ''), ('solo espacios', '   '), ('con mayúsculas', 'Equipo-02'),
	('con espacio', 'equipo 02'), ('con salto de línea', E'equipo-02\n'), ('con ancho cero', U&'equipo-02\200B'),
	('demasiado corto', 'ab'), ('demasiado largo', repeat('a', 33))) AS v(nombre, texto);

SELECT pg_temp.probar('contraseña ' || v.nombre,
	format('UPDATE accesos SET hash_clave = %L WHERE id = %L', v.texto, :acceso),
	'accesos_hash_clave_valido')
FROM (VALUES ('vacía', ''), ('solo espacios', '   '), ('en texto plano', 'secreta123')) AS v(nombre, texto);

SELECT pg_temp.probar('intentos fallidos negativos',
	format('UPDATE accesos SET intentos_fallidos = -1 WHERE id = %L', :acceso), 'accesos_intentos_no_negativos');
SELECT pg_temp.probar('versión de sesión cero',
	format('UPDATE accesos SET version_sesion = 0 WHERE id = %L', :acceso), 'accesos_version_sesion_positiva');
SELECT pg_temp.probar('desactivar y bloquear un acceso',
	format('UPDATE accesos SET activo = false, bloqueado_hasta = now(), version_sesion = 2 WHERE id = %L', :acceso));
SELECT pg_temp.probar('valores iniciales de un acceso nuevo',
	format('DO $v$ BEGIN IF NOT EXISTS (SELECT 1 FROM accesos WHERE id = %L AND activo AND version_sesion = 1 AND intentos_fallidos = 0 AND bloqueado_hasta IS NULL) THEN RAISE EXCEPTION USING ERRCODE = %L; END IF; END $v$', :acceso, '23514'));

-- ---------- 0005: folios, motivos y notas
\set demo '''00000000-0000-0000-0000-000000000001'''
\set nega '''00000000-0000-0000-0000-000000000002'''
\set pil '''00000000-0000-0000-0000-00000000000b'''

SELECT pg_temp.probar('folio válido ' || v.f,
	format('INSERT INTO pedidos (jornada_id, folio, nota_faltante) VALUES (%L, %L, %L)', :ja, v.f, 'sin dato'))
FROM (VALUES ('A'), ('7'), ('AB-0012'), (repeat('Z', 20))) AS v(f);

SELECT pg_temp.probar('folio ' || v.nombre,
	format('INSERT INTO pedidos (jornada_id, folio, nota_faltante) VALUES (%L, %L, %L)', :ja, v.f, 'sin dato'),
	'pedidos_folio_valido')
FROM (VALUES ('en minúsculas', 'a-1'), ('con espacio', 'A 1'), ('con guion bajo', 'A_1'),
	('con eñe', 'Ñ-1'), ('con acento', 'Á1'), ('de 21 caracteres', repeat('A', 21)),
	('con salto al final', E'A1\n'), ('de ancho cero', U&'\200B'), ('mezclado con ancho cero', U&'A\200B1')) AS v(nombre, f);

SELECT pg_temp.probar('motivo de jornada ' || v.nombre,
	format('INSERT INTO jornadas (negocio_id, fecha, origen, elegible, motivo, version_app) VALUES (%L, %L, %L, false, %L, %L)', :demo, '2000-03-01', 'demo', v.m, 'prueba'),
	'jornadas_motivo_valido')
FROM (VALUES ('ausente si no es elegible', NULL), ('vacío', ''), ('solo signos', '...!?'), ('invisible', U&'\200B')) AS v(nombre, m);

SELECT pg_temp.probar('jornada no elegible con motivo ' || v.m,
	format('INSERT INTO jornadas (negocio_id, fecha, origen, elegible, motivo, version_app) VALUES (%L, %L, %L, false, %L, %L)', :demo, '2000-03-01', 'demo', v.m, 'prueba'))
FROM (VALUES ('No abrió'), ('ñ'), ('3')) AS v(m);

SELECT pg_temp.probar('corrección con motivo ' || v.nombre,
	format('INSERT INTO correcciones_elegibilidad (jornada_id, elegible_corregido, motivo) VALUES (%L, true, %L)', :ja, v.m),
	'correcciones_elegibilidad_motivo_no_vacio')
FROM (VALUES ('de solo signos', '--'), ('invisible', U&'\200B')) AS v(nombre, m);

SELECT pg_temp.probar('nota de solo signos',
	format('UPDATE pedidos SET nota_faltante = %L WHERE id = %L', '??', :pa), 'pedidos_nota_valida');
SELECT pg_temp.probar('quitar la nota si faltan datos',
	format('UPDATE pedidos SET nota_faltante = NULL WHERE id = %L', :pa), 'pedidos_nota_si_falta_dato');
SELECT pg_temp.probar('falta solo la hora y no hay nota',
	format('INSERT INTO pedidos (jornada_id, folio, cantidad, estado) VALUES (%L, %L, 2, %L)', :ja, 'N-1', 'pendiente'),
	'pedidos_nota_si_falta_dato');
SELECT pg_temp.probar('pedido completo sin nota',
	format('INSERT INTO pedidos (jornada_id, folio, cantidad, estado, actualizado_en) VALUES (%L, %L, 2, %L, now())', :ja, 'N-2', 'pendiente'));

-- ---------- 0005: fechas y jornadas piloto
SELECT pg_temp.probar('jornada con fecha futura',
	format('INSERT INTO jornadas (negocio_id, fecha, origen, elegible, version_app) VALUES (%L, (now() AT TIME ZONE ''America/Mexico_City'')::date + 1, %L, true, %L)', :demo, 'demo', 'prueba'),
	'jornadas_fecha_no_futura');
SELECT pg_temp.probar('jornada ensayo de hoy para DEMO',
	format('INSERT INTO jornadas (negocio_id, fecha, origen, elegible, version_app) VALUES (%L, (now() AT TIME ZONE ''America/Mexico_City'')::date, %L, true, %L)', :demo, 'ensayo', 'prueba'));
SELECT pg_temp.probar('piloto de ayer',
	format('INSERT INTO jornadas (negocio_id, fecha, origen, elegible, version_app) VALUES (%L, (now() AT TIME ZONE ''America/Mexico_City'')::date - 1, %L, true, %L)', :nega, 'piloto', 'prueba'),
	'jornadas_piloto_solo_hoy');
SELECT pg_temp.probar('piloto para DEMO',
	format('INSERT INTO jornadas (negocio_id, fecha, origen, elegible, version_app) VALUES (%L, (now() AT TIME ZONE ''America/Mexico_City'')::date, %L, true, %L)', :demo, 'piloto', 'prueba'),
	'jornadas_piloto_sin_demo');

-- ---------- 0005: después de preparar (se prepara la jornada "a" solo en estos casos)
SELECT pg_temp.probar('borrar un pedido antes de preparar',
	format('DELETE FROM pedidos WHERE id = %L', :pa));
SELECT pg_temp.probar('cambiar el folio antes de preparar',
	format('UPDATE pedidos SET folio = %L WHERE id = %L', 'F-9', :pa));
UPDATE jornadas SET preparada_en = now() WHERE id = :ja;
SELECT pg_temp.probar('deshacer la preparación',
	format('UPDATE jornadas SET preparada_en = NULL WHERE id = %L', :ja), 'jornadas_preparacion_fija');
SELECT pg_temp.probar('cambiar la hora de preparación',
	format('UPDATE jornadas SET preparada_en = now() - interval %L WHERE id = %L', '1 hour', :ja), 'jornadas_preparacion_fija');
SELECT pg_temp.probar('actualizar actualizada_en ya preparada',
	format('UPDATE jornadas SET actualizada_en = now() WHERE id = %L', :ja));
SELECT pg_temp.probar('borrar un pedido ya preparada',
	format('DELETE FROM pedidos WHERE id = %L', :pa), 'pedidos_preparada_sin_borrado');
SELECT pg_temp.probar('cambiar el folio ya preparada',
	format('UPDATE pedidos SET folio = %L WHERE id = %L', 'F-9', :pa), 'pedidos_preparada_folio_fijo');
SELECT pg_temp.probar('sacar un pedido de la jornada preparada',
	format('UPDATE pedidos SET jornada_id = %L WHERE id = %L', :pil, :pa), 'pedidos_preparada_folio_fijo');
SELECT pg_temp.probar('meter un pedido a una jornada preparada',
	format('UPDATE pedidos SET jornada_id = %L, folio = %L WHERE id = %L', :ja, 'F-8', '00000000-0000-0000-0000-0000000000f2'), 'pedidos_preparada_folio_fijo');
SELECT pg_temp.probar('agregar un pedido ya preparada',
	format('INSERT INTO pedidos (jornada_id, folio, nota_faltante) VALUES (%L, %L, %L)', :ja, 'F-7', 'sin dato'));
SELECT pg_temp.probar('cambiar cantidad, estado, hora y nota ya preparada',
	format('UPDATE pedidos SET cantidad = 3, estado = %L, actualizado_en = now(), nota_faltante = NULL WHERE id = %L', 'cerrado', :pa));

-- ---------- 0006: texto de la acción
SELECT pg_temp.probar('acción de ' || v.nombre,
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', :ps, v.a, 'encargado'),
	'seguimientos_accion_valida')
FROM (VALUES ('solo signos', '...'), ('ancho cero', U&'\200B'), ('301 caracteres', repeat('a', 301))) AS v(nombre, a);
SELECT pg_temp.probar('acción de ' || v.nombre,
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', :ps, v.a, 'encargado'))
FROM (VALUES ('un carácter', 'a'), ('300 caracteres', repeat('ñ', 300))) AS v(nombre, a);

-- ---------- 0006: sobre qué pedidos
SELECT pg_temp.probar('seguimiento de pedido sin confirmar', format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', '00000000-0000-0000-0000-000000000054', 'llamar', 'mostrador'));
SELECT pg_temp.probar('seguimiento de pedido cerrado', format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', '00000000-0000-0000-0000-000000000052', 'llamar', 'mostrador'), 'seguimientos_pedido_no_abierto');
SELECT pg_temp.probar('seguimiento de pedido sin estado', format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', '00000000-0000-0000-0000-000000000053', 'llamar', 'mostrador'), 'seguimientos_pedido_no_abierto');
SELECT pg_temp.probar('seguimiento sin preparar la jornada', format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', '00000000-0000-0000-0000-0000000000f2', 'llamar', 'mostrador'), 'seguimientos_jornada_sin_preparar');

-- Un seguimiento y un evento guardados para probar que no cambian.
INSERT INTO seguimientos (pedido_id, accion, responsable, estado_pedido) VALUES
	('00000000-0000-0000-0000-000000000054', 'llamar', 'encargado', 'pendiente');
INSERT INTO eventos (jornada_id, tipo, version_app) VALUES
	('00000000-0000-0000-0000-00000000000f', 'vista_consultada', 'prueba');
SELECT pg_temp.probar('la base copia el estado real, no el enviado',
	$q$DO $v$ BEGIN IF NOT EXISTS (SELECT 1 FROM seguimientos WHERE pedido_id = '00000000-0000-0000-0000-000000000054' AND estado_pedido = 'sin_confirmar') THEN RAISE EXCEPTION USING ERRCODE = '23514'; END IF; END $v$$q$);
SELECT pg_temp.probar('varios seguimientos del mismo pedido', format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', '00000000-0000-0000-0000-000000000054', 'llamar otra vez', 'mostrador'));
SELECT pg_temp.probar('editar un seguimiento', $q$UPDATE seguimientos SET accion = 'otra'$q$, 'seguimientos_inmutables');
SELECT pg_temp.probar('borrar un seguimiento', $q$DELETE FROM seguimientos$q$, 'seguimientos_inmutables');
SELECT pg_temp.probar('vaciar los seguimientos', $q$TRUNCATE seguimientos$q$, 'seguimientos_sin_vaciado');
SELECT pg_temp.probar('el pedido sigue igual tras el seguimiento',
	$q$DO $v$ BEGIN IF NOT EXISTS (SELECT 1 FROM pedidos WHERE id = '00000000-0000-0000-0000-000000000054' AND estado = 'sin_confirmar') THEN RAISE EXCEPTION USING ERRCODE = '23514'; END IF; END $v$$q$);

-- ---------- 0006: eventos
SELECT pg_temp.probar('segunda primera consulta',
	$q$INSERT INTO eventos (jornada_id, tipo, version_app) VALUES ('00000000-0000-0000-0000-00000000000f', 'vista_consultada', 'prueba')$q$,
	'eventos_primera_consulta');
SELECT pg_temp.probar('otro tipo de evento en la misma jornada',
	$q$INSERT INTO eventos (jornada_id, tipo, version_app) VALUES ('00000000-0000-0000-0000-00000000000f', 'otro', 'prueba')$q$);
SELECT pg_temp.probar('editar un evento', $q$UPDATE eventos SET creado_en = now() - interval '1 day'$q$, 'eventos_inmutables');
SELECT pg_temp.probar('borrar un evento', $q$DELETE FROM eventos$q$, 'eventos_inmutables');
SELECT pg_temp.probar('vaciar los eventos', $q$TRUNCATE eventos$q$, 'eventos_sin_vaciado');

\o
\echo
SELECT CASE WHEN ok THEN 'OK ' ELSE 'MAL' END AS r, caso, detalle FROM resultados ORDER BY n;
SELECT count(*) FILTER (WHERE ok) AS correctos, count(*) AS total, bool_and(ok) AS todo_bien
FROM resultados \gset
\echo :correctos de :total casos correctos

\if :todo_bien
	ROLLBACK;
\else
	DO $$ BEGIN RAISE EXCEPTION 'Hay protecciones que no se comportan como se esperaba.'; END $$;
\endif

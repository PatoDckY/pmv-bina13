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
	('00000000-0000-0000-0000-000000000002', 'NEG-A', true);

-- a: demo con datos. b: piloto con datos. c, d, e: sin datos dependientes.
INSERT INTO jornadas (id, negocio_id, fecha, origen, elegible, version_app) VALUES
	('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000001', '2000-01-01', 'demo', true, 'prueba'),
	('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000001', '2000-01-01', 'piloto', true, 'prueba'),
	('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000001', '2000-01-02', 'demo', true, 'prueba'),
	('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-000000000001', '2000-01-02', 'ensayo', true, 'prueba'),
	('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-000000000001', '2000-01-02', 'piloto', true, 'prueba');

INSERT INTO pedidos (id, jornada_id, folio) VALUES
	('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'F-1'),
	('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-00000000000b', 'F-1');
INSERT INTO observaciones (jornada_id) VALUES ('00000000-0000-0000-0000-00000000000a');
INSERT INTO correcciones_elegibilidad (jornada_id, elegible_corregido, motivo) VALUES
	('00000000-0000-0000-0000-00000000000a', false, 'prueba');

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
	format('INSERT INTO pedidos (jornada_id, folio) VALUES (%L, %L)', :ja, 'F-2'));
SELECT pg_temp.probar('folio repetido en la jornada',
	format('INSERT INTO pedidos (jornada_id, folio) VALUES (%L, %L)', :ja, 'F-1'), 'pedidos_folio_por_jornada');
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
	format('INSERT INTO pedidos (jornada_id, folio) VALUES (%L, %L)', :ja, ''), 'pedidos_folio_no_vacio');
SELECT pg_temp.probar('folio con espacios, tabulador y saltos',
	format('INSERT INTO pedidos (jornada_id, folio) VALUES (%L, %L)', :ja, E' \t\r\n'), 'pedidos_folio_no_vacio');

-- ---------- 0003: acción y motivo con texto visible
SELECT pg_temp.probar('acción válida',
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', :pa, 'llamar', 'encargado'));
SELECT pg_temp.probar('acción con texto rodeado de saltos',
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', :pa, E'\n\tllamar\n', 'encargado'));

SELECT pg_temp.probar('acción ' || v.nombre,
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', :pa, v.texto, 'encargado'),
	'seguimientos_accion_no_vacia')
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
	$q$DELETE FROM jornadas WHERE fecha = '2000-01-02'$q$, 'jornadas_piloto_sin_borrado');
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

-- ---------- Limitación conocida: los caracteres invisibles todavía se aceptan.
-- Cuando se corrija, estos casos deben pasar a esperar un rechazo.
SELECT pg_temp.probar('LIMITACIÓN: folio de ancho cero (U+200B)',
	format('INSERT INTO pedidos (jornada_id, folio) VALUES (%L, %L)', :ja, U&'\200B'));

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

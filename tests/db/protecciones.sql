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
-- Borrador de observación de la jornada "f".
INSERT INTO observaciones (jornada_id) VALUES ('00000000-0000-0000-0000-00000000000f');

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
	format('INSERT INTO observaciones (jornada_id) VALUES (%L)', '00000000-0000-0000-0000-00000000000f'), 'observaciones_pkey');
SELECT pg_temp.probar('cantidad cero',
	format('UPDATE pedidos SET cantidad = 0 WHERE id = %L', :pa), 'pedidos_cantidad_positiva');
SELECT pg_temp.probar('minutos negativos',
	format('UPDATE observaciones SET minutos_permisos = -1 WHERE jornada_id = %L', '00000000-0000-0000-0000-00000000000f'), 'observaciones_minutos_en_rango');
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

-- ---------- 0007: observación en borrador (jornada "f")
\set jf '''00000000-0000-0000-0000-00000000000f'''
\set jg '''00000000-0000-0000-0000-000000000010'''
INSERT INTO jornadas (id, negocio_id, fecha, origen, elegible, version_app) VALUES
	(:jg, '00000000-0000-0000-0000-000000000001', '2000-01-05', 'demo', true, 'prueba');
UPDATE jornadas SET preparada_en = now() WHERE id = :jg;

SELECT pg_temp.probar('observación de una jornada sin preparar',
	$q$INSERT INTO observaciones (jornada_id) VALUES ('00000000-0000-0000-0000-00000000000c')$q$, 'observaciones_jornada_sin_preparar');
SELECT pg_temp.probar('observación vacía de una jornada preparada',
	format('INSERT INTO observaciones (jornada_id) VALUES (%L)', :jg));
SELECT pg_temp.probar('cambiar la observación de jornada',
	format('UPDATE observaciones SET jornada_id = %L WHERE jornada_id = %L', :jg, :jf), 'observaciones_jornada_fija');
SELECT pg_temp.probar('borrar un borrador',
	format('DELETE FROM observaciones WHERE jornada_id = %L', :jf), 'observaciones_sin_borrado');

SELECT pg_temp.probar(c.col || ' = ' || v.n,
	format('UPDATE observaciones SET %I = %s WHERE jornada_id = %L', c.col, v.n, :jf), v.esperado)
FROM (VALUES ('minutos_preparacion'), ('minutos_correccion'), ('minutos_permisos')) AS c(col),
	(VALUES (0, NULL), (1440, NULL), (-1, 'observaciones_minutos_en_rango'), (1441, 'observaciones_minutos_en_rango')) AS v(n, esperado);

SELECT pg_temp.probar(c.col || ' ' || v.nombre,
	format('UPDATE observaciones SET ayuda = %L, %I = %L WHERE jornada_id = %L', 'navegacion', c.col, v.t, :jf),
	CASE WHEN v.valido THEN NULL ELSE c.restriccion END)
FROM (VALUES ('paso_ayuda', 'observaciones_paso_valido'), ('incidente', 'observaciones_incidente_valido'),
		('explicacion', 'observaciones_explicacion_valida')) AS c(col, restriccion),
	(VALUES ('de un carácter', 'a', true), ('de 300 caracteres', repeat('ñ', 300), true),
		('de 301 caracteres', repeat('a', 301), false), ('vacío', '', false), ('de solo signos', '...', false),
		('invisible', U&'\200B', false)) AS v(nombre, t, valido);

SELECT pg_temp.probar('paso con ayuda ' || v.nombre,
	format('UPDATE observaciones SET ayuda = %L, paso_ayuda = %L WHERE jornada_id = %L', v.ayuda, 'Paso 2', :jf), v.esperado)
FROM (VALUES ('de navegación', 'navegacion', NULL), ('de decisión dictada', 'decision_dictada', NULL),
	('ninguna', 'ninguna', 'observaciones_paso_solo_con_ayuda'), ('sin dato', NULL, 'observaciones_paso_solo_con_ayuda')) AS v(nombre, ayuda, esperado);

-- ---------- 0007: revisar
SELECT pg_temp.probar('revisar completa y sin explicación',
	format($q$UPDATE observaciones SET consulta = true, folio = false, ayuda = 'ninguna', minutos_preparacion = 0,
		minutos_correccion = 0, minutos_permisos = 0, falla_acceso = false, revisada_en = now() WHERE jornada_id = %L$q$, :jf));
SELECT pg_temp.probar('revisar sin datos ni explicación',
	format('UPDATE observaciones SET revisada_en = now() WHERE jornada_id = %L', :jf), 'observaciones_revision_explicada');
SELECT pg_temp.probar('revisar con un solo faltante sin explicación',
	format($q$UPDATE observaciones SET consulta = true, folio = false, ayuda = 'ninguna', minutos_preparacion = 0,
		minutos_correccion = 0, minutos_permisos = 0, revisada_en = now() WHERE jornada_id = %L$q$, :jf),
	'observaciones_revision_explicada');
SELECT pg_temp.probar('revisar con faltantes explicados',
	format('UPDATE observaciones SET explicacion = %L, revisada_en = now() WHERE jornada_id = %L', 'No se midió', :jf));
SELECT pg_temp.probar('la base pone las horas, no quien escribe',
	format($q$DO $v$ DECLARE r record; antes timestamptz; BEGIN
		SELECT actualizada_en INTO antes FROM observaciones WHERE jornada_id = %1$L;
		UPDATE observaciones SET explicacion = 'x', revisada_en = '1999-01-01', actualizada_en = '1999-01-01'
		WHERE jornada_id = %1$L RETURNING * INTO r;
		IF r.actualizada_en <= antes OR r.revisada_en <> r.actualizada_en
			OR r.actualizada_en <> date_trunc('milliseconds', r.actualizada_en) THEN
			RAISE EXCEPTION USING ERRCODE = '23514';
		END IF;
	END $v$$q$, :jf));

-- Una observación revisada que se queda, en la jornada "g".
INSERT INTO observaciones (jornada_id, explicacion, revisada_en) VALUES (:jg, 'Sin datos', now());

SELECT pg_temp.probar('revisada: ' || v.nombre,
	format('UPDATE observaciones SET %s WHERE jornada_id = %L', v.cambio, :jg), 'observaciones_revisada_fija')
FROM (VALUES ('editar un dato', 'consulta = true'), ('quitar la revisión', 'revisada_en = NULL'),
	('cambiar la hora de revisión', 'revisada_en = now()'), ('reescribir lo mismo', 'explicacion = explicacion')) AS v(nombre, cambio);
SELECT pg_temp.probar('borrar una revisada',
	format('DELETE FROM observaciones WHERE jornada_id = %L', :jg), 'observaciones_sin_borrado');
SELECT pg_temp.probar('vaciar las observaciones', 'TRUNCATE observaciones CASCADE', 'observaciones_sin_vaciado');

-- ---------- 0007: correcciones
\set alta 'INSERT INTO correcciones_observacion (jornada_id, numero, motivo, explicacion) VALUES (%L, %s, %L, ''sin datos'')'
SELECT pg_temp.probar('corregir un borrador',
	format(:'alta', :jf, 1, 'prueba'), 'correcciones_observacion_sin_revisar');
SELECT pg_temp.probar('corregir una jornada sin observación',
	format(:'alta', :ja, 1, 'prueba'), 'correcciones_observacion_jornada_id_observaciones_jornada_id_fk');
SELECT pg_temp.probar('corregir una revisada', format(:'alta', :jg, 1, 'prueba'));
SELECT pg_temp.probar('corrección número cero', format(:'alta', :jg, 0, 'prueba'), 'correcciones_observacion_numero_positivo');
SELECT pg_temp.probar('motivo de corrección de observación ' || v.nombre,
	format(:'alta', :jg, 1, v.m), 'correcciones_observacion_motivo_valido')
FROM (VALUES ('vacío', ''), ('de solo signos', '--'), ('invisible', U&'\200B'), ('de 301 caracteres', repeat('a', 301))) AS v(nombre, m);

SELECT pg_temp.probar('corrección con ' || v.nombre,
	format('INSERT INTO correcciones_observacion (jornada_id, numero, motivo, %s) VALUES (%L, 1, %L, %s)', v.cols, :jg, 'prueba', v.vals), v.esperado)
FROM (VALUES
	('minutos de más', 'explicacion, minutos_permisos', $s$'x', 1441$s$, 'correcciones_observacion_minutos_en_rango'),
	('paso sin ayuda', 'explicacion, paso_ayuda', $s$'x', 'Paso 2'$s$, 'correcciones_observacion_paso_solo_con_ayuda'),
	('paso de solo signos', 'explicacion, ayuda, paso_ayuda', $s$'x', 'navegacion', '..'$s$, 'correcciones_observacion_paso_valido'),
	('incidente vacío', 'explicacion, incidente', $s$'x', ''$s$, 'correcciones_observacion_incidente_valido'),
	('explicación larga', 'explicacion', $s$repeat('a', 301)$s$, 'correcciones_observacion_explicacion_valida'),
	('minutos en cero', 'explicacion, minutos_permisos', $s$'x', 0$s$, NULL)) AS v(nombre, cols, vals, esperado);

INSERT INTO correcciones_observacion (jornada_id, numero, motivo, explicacion, creado_en) VALUES (:jg, 1, 'prueba', 'sin datos', '1999-01-01');
SELECT pg_temp.probar('la base pone la hora de la corrección',
	$q$DO $v$ BEGIN IF EXISTS (SELECT 1 FROM correcciones_observacion WHERE creado_en < now()) THEN RAISE EXCEPTION USING ERRCODE = '23514'; END IF; END $v$$q$);
SELECT pg_temp.probar('dos correcciones con el mismo número', format(:'alta', :jg, 1, 'otra'), 'correcciones_observacion_numero');
SELECT pg_temp.probar('segunda corrección', format(:'alta', :jg, 2, 'otra'));
SELECT pg_temp.probar('editar una corrección de observación',
	$q$UPDATE correcciones_observacion SET motivo = 'otro'$q$, 'correcciones_observacion_inmutables');
SELECT pg_temp.probar('borrar una corrección de observación',
	'DELETE FROM correcciones_observacion', 'correcciones_observacion_inmutables');
SELECT pg_temp.probar('vaciar las correcciones de observación',
	'TRUNCATE correcciones_observacion', 'correcciones_observacion_sin_vaciado');

-- ---------- 0008: una corrección con faltantes exige explicarlos
-- Los siete datos obligatorios; en cada caso se omite uno.
CREATE TEMP TABLE obligatorios (col text, valor text);
INSERT INTO obligatorios VALUES ('consulta', 'true'), ('folio', 'false'), ('ayuda', $s$'ninguna'$s$),
	('minutos_preparacion', '0'), ('minutos_correccion', '0'), ('minutos_permisos', '0'), ('falla_acceso', 'false');

SELECT pg_temp.probar('corrección completa sin explicación',
	format('INSERT INTO correcciones_observacion (jornada_id, numero, motivo, %s) VALUES (%L, 3, %L, %s)',
		string_agg(col, ', '), :jg, 'prueba', string_agg(valor, ', ')))
FROM obligatorios;
SELECT pg_temp.probar('corrección sin ' || falta.col || ' y sin explicación',
	format('INSERT INTO correcciones_observacion (jornada_id, numero, motivo, %s) VALUES (%L, 3, %L, %s)',
		string_agg(o.col, ', '), :jg, 'prueba', string_agg(o.valor, ', ')),
	'correcciones_observacion_explicada')
FROM obligatorios AS falta JOIN obligatorios AS o ON o.col <> falta.col GROUP BY falta.col;
SELECT pg_temp.probar('corrección vacía sin explicación',
	format('INSERT INTO correcciones_observacion (jornada_id, numero, motivo) VALUES (%L, 3, %L)', :jg, 'prueba'),
	'correcciones_observacion_explicada');
SELECT pg_temp.probar('corrección vacía con explicación', format(:'alta', :jg, 3, 'prueba'));

-- ---------- 0009: exclusión de jornadas piloto (jornada "e")
\set je '''00000000-0000-0000-0000-00000000000e'''
\set excluir 'INSERT INTO exclusiones_jornada (jornada_id, motivo) VALUES (%L, %L)'
INSERT INTO pedidos (id, jornada_id, folio, cantidad, estado, actualizado_en) VALUES
	('00000000-0000-0000-0000-0000000000e1', :je, 'P-1', 1, 'pendiente', now());
UPDATE jornadas SET preparada_en = now() WHERE id = :je;

SELECT pg_temp.probar('seguimiento antes de excluir',
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', '00000000-0000-0000-0000-0000000000e1', 'llamar', 'mostrador'));
SELECT pg_temp.probar('excluir una jornada ' || v.nombre,
	format(:'excluir', v.j, 'prueba'), 'exclusiones_jornada_solo_piloto')
FROM (VALUES ('demo', :jg), ('ensayo o demo sin datos', '00000000-0000-0000-0000-00000000000d')) AS v(nombre, j);
SELECT pg_temp.probar('excluir una jornada que no existe',
	format(:'excluir', '00000000-0000-0000-0000-0000000000ff', 'prueba'), 'exclusiones_jornada_jornada_id_jornadas_id_fk');
SELECT pg_temp.probar('excluir con motivo ' || v.nombre,
	format(:'excluir', :je, v.m), 'exclusiones_jornada_motivo_valido')
FROM (VALUES ('vacío', ''), ('de solo signos', '--'), ('invisible', U&'\200B'), ('de 301 caracteres', repeat('a', 301))) AS v(nombre, m);
SELECT pg_temp.probar('excluir sin motivo',
	format('INSERT INTO exclusiones_jornada (jornada_id) VALUES (%L)', :je), '');
SELECT pg_temp.probar('excluir una piloto', format(:'excluir', :je, 'Registrada por error'));

INSERT INTO exclusiones_jornada (jornada_id, motivo, creado_en) VALUES (:je, 'Registrada por error', '1999-01-01');
SELECT pg_temp.probar('la base pone la hora de la exclusión',
	$q$DO $v$ BEGIN IF EXISTS (SELECT 1 FROM exclusiones_jornada WHERE creado_en < now()) THEN RAISE EXCEPTION USING ERRCODE = '23514'; END IF; END $v$$q$);
SELECT pg_temp.probar('excluir dos veces', format(:'excluir', :je, 'otra'), 'exclusiones_jornada_pkey');
SELECT pg_temp.probar('editar una exclusión',
	$q$UPDATE exclusiones_jornada SET motivo = 'otro'$q$, 'exclusiones_jornada_inmutables');
SELECT pg_temp.probar('borrar una exclusión', 'DELETE FROM exclusiones_jornada', 'exclusiones_jornada_inmutables');
SELECT pg_temp.probar('vaciar las exclusiones', 'TRUNCATE exclusiones_jornada', 'exclusiones_jornada_sin_vaciado');
SELECT pg_temp.probar('seguimiento en una excluida',
	format('INSERT INTO seguimientos (pedido_id, accion, responsable) VALUES (%L, %L, %L)', '00000000-0000-0000-0000-0000000000e1', 'llamar', 'mostrador'),
	'seguimientos_sin_excluidas');
SELECT pg_temp.probar('consulta en una excluida',
	format('INSERT INTO eventos (jornada_id, tipo, version_app) VALUES (%L, %L, %L)', :je, 'vista_consultada', 'prueba'),
	'eventos_sin_excluidas');
SELECT pg_temp.probar('borrar una jornada excluida',
	format('DELETE FROM jornadas WHERE id = %L', :je), 'jornadas_piloto_sin_borrado');
SELECT pg_temp.probar('observación de una jornada excluida',
	format('INSERT INTO observaciones (jornada_id) VALUES (%L)', :je));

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

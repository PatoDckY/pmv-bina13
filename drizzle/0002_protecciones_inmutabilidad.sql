-- 1. Folios vacíos: exige al menos un carácter visible.
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_folio_no_vacio" CHECK ("pedidos"."folio" ~ '[^[:space:]]');
--> statement-breakpoint
-- 2. Datos de identidad de la jornada: negocio, fecha, origen y versión.
CREATE FUNCTION "impedir_cambio_identidad_jornada"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'No se pueden modificar negocio_id, fecha, origen ni version_app de una jornada.'
		USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "jornadas_identidad_inmutable"
BEFORE UPDATE ON "jornadas"
FOR EACH ROW
WHEN (
	OLD."negocio_id" IS DISTINCT FROM NEW."negocio_id"
	OR OLD."fecha" IS DISTINCT FROM NEW."fecha"
	OR OLD."origen" IS DISTINCT FROM NEW."origen"
	OR OLD."version_app" IS DISTINCT FROM NEW."version_app"
)
EXECUTE FUNCTION "impedir_cambio_identidad_jornada"();
--> statement-breakpoint
-- 3. Las correcciones solo se agregan: no se editan ni se borran.
CREATE FUNCTION "impedir_cambio_correcciones"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'Las correcciones de elegibilidad no se editan ni se borran: agrega otra correccion.'
		USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "correcciones_elegibilidad_inmutables"
BEFORE UPDATE OR DELETE ON "correcciones_elegibilidad"
FOR EACH ROW
EXECUTE FUNCTION "impedir_cambio_correcciones"();
--> statement-breakpoint
-- TRUNCATE vacía la tabla sin pasar por el disparador anterior.
CREATE TRIGGER "correcciones_elegibilidad_sin_vaciado"
BEFORE TRUNCATE ON "correcciones_elegibilidad"
FOR EACH STATEMENT
EXECUTE FUNCTION "impedir_cambio_correcciones"();

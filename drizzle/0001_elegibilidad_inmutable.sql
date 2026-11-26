-- La elegibilidad registrada no se reescribe; las correcciones van en
-- la tabla correcciones_elegibilidad.
CREATE FUNCTION "impedir_reescritura_elegibilidad"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'La elegibilidad no se reescribe: registra una correccion en correcciones_elegibilidad.'
		USING ERRCODE = 'check_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "jornadas_elegibilidad_inmutable"
BEFORE UPDATE ON "jornadas"
FOR EACH ROW
WHEN (
	OLD."elegible" IS DISTINCT FROM NEW."elegible"
	OR OLD."motivo" IS DISTINCT FROM NEW."motivo"
	OR OLD."elegibilidad_registrada_en" IS DISTINCT FROM NEW."elegibilidad_registrada_en"
)
EXECUTE FUNCTION "impedir_reescritura_elegibilidad"();

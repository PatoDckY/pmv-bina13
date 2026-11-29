-- 1. Motivo y acción: exigen al menos un carácter visible.
--    Antes usaban length(trim()), que solo quitaba espacios.
ALTER TABLE "correcciones_elegibilidad" DROP CONSTRAINT "correcciones_elegibilidad_motivo_no_vacio";--> statement-breakpoint
ALTER TABLE "seguimientos" DROP CONSTRAINT "seguimientos_accion_no_vacia";--> statement-breakpoint
ALTER TABLE "correcciones_elegibilidad" ADD CONSTRAINT "correcciones_elegibilidad_motivo_no_vacio" CHECK ("correcciones_elegibilidad"."motivo" ~ '[^[:space:]]');--> statement-breakpoint
ALTER TABLE "seguimientos" ADD CONSTRAINT "seguimientos_accion_no_vacia" CHECK ("seguimientos"."accion" ~ '[^[:space:]]');--> statement-breakpoint
-- 2. Las jornadas piloto no se borran; demo y ensayo sí.
CREATE FUNCTION "impedir_borrado_jornada_piloto"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'Las jornadas de origen piloto no se borran.'
		USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "jornadas_piloto_sin_borrado"
BEFORE DELETE ON "jornadas"
FOR EACH ROW
WHEN (OLD."origen" = 'piloto')
EXECUTE FUNCTION "impedir_borrado_jornada_piloto"();

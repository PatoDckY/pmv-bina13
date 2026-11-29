-- Observación diaria: borrador editable, revisada fija y correcciones aparte.
CREATE TABLE "correcciones_observacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jornada_id" uuid NOT NULL,
	"numero" integer NOT NULL,
	"consulta" boolean,
	"folio" boolean,
	"ayuda" "tipo_ayuda",
	"paso_ayuda" text,
	"minutos_preparacion" integer,
	"minutos_correccion" integer,
	"minutos_permisos" integer,
	"falla_acceso" boolean,
	"incidente" text,
	"explicacion" text,
	"motivo" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "correcciones_observacion_numero" UNIQUE("jornada_id","numero"),
	CONSTRAINT "correcciones_observacion_numero_positivo" CHECK ("correcciones_observacion"."numero" >= 1),
	CONSTRAINT "correcciones_observacion_motivo_valido" CHECK ("correcciones_observacion"."motivo" ~ '[[:alnum:]]' AND char_length("correcciones_observacion"."motivo") <= 300),
	CONSTRAINT "correcciones_observacion_minutos_en_rango" CHECK ("correcciones_observacion"."minutos_preparacion" BETWEEN 0 AND 1440 AND "correcciones_observacion"."minutos_correccion" BETWEEN 0 AND 1440 AND "correcciones_observacion"."minutos_permisos" BETWEEN 0 AND 1440),
	CONSTRAINT "correcciones_observacion_paso_valido" CHECK ("correcciones_observacion"."paso_ayuda" ~ '[[:alnum:]]' AND char_length("correcciones_observacion"."paso_ayuda") <= 300),
	CONSTRAINT "correcciones_observacion_incidente_valido" CHECK ("correcciones_observacion"."incidente" ~ '[[:alnum:]]' AND char_length("correcciones_observacion"."incidente") <= 300),
	CONSTRAINT "correcciones_observacion_explicacion_valida" CHECK ("correcciones_observacion"."explicacion" ~ '[[:alnum:]]' AND char_length("correcciones_observacion"."explicacion") <= 300),
	CONSTRAINT "correcciones_observacion_paso_solo_con_ayuda" CHECK ("correcciones_observacion"."paso_ayuda" IS NULL OR ("correcciones_observacion"."ayuda" IS NOT NULL AND "correcciones_observacion"."ayuda" <> 'ninguna'))
);
--> statement-breakpoint
ALTER TABLE "observaciones" DROP CONSTRAINT "observaciones_minutos_no_negativos";--> statement-breakpoint
ALTER TABLE "observaciones" ADD COLUMN "actualizada_en" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "correcciones_observacion" ADD CONSTRAINT "correcciones_observacion_jornada_id_observaciones_jornada_id_fk" FOREIGN KEY ("jornada_id") REFERENCES "public"."observaciones"("jornada_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observaciones" ADD CONSTRAINT "observaciones_minutos_en_rango" CHECK ("observaciones"."minutos_preparacion" BETWEEN 0 AND 1440 AND "observaciones"."minutos_correccion" BETWEEN 0 AND 1440 AND "observaciones"."minutos_permisos" BETWEEN 0 AND 1440);--> statement-breakpoint
ALTER TABLE "observaciones" ADD CONSTRAINT "observaciones_paso_valido" CHECK ("observaciones"."paso_ayuda" ~ '[[:alnum:]]' AND char_length("observaciones"."paso_ayuda") <= 300);--> statement-breakpoint
ALTER TABLE "observaciones" ADD CONSTRAINT "observaciones_incidente_valido" CHECK ("observaciones"."incidente" ~ '[[:alnum:]]' AND char_length("observaciones"."incidente") <= 300);--> statement-breakpoint
ALTER TABLE "observaciones" ADD CONSTRAINT "observaciones_explicacion_valida" CHECK ("observaciones"."explicacion" ~ '[[:alnum:]]' AND char_length("observaciones"."explicacion") <= 300);--> statement-breakpoint
ALTER TABLE "observaciones" ADD CONSTRAINT "observaciones_paso_solo_con_ayuda" CHECK ("observaciones"."paso_ayuda" IS NULL OR ("observaciones"."ayuda" IS NOT NULL AND "observaciones"."ayuda" <> 'ninguna'));--> statement-breakpoint
ALTER TABLE "observaciones" ADD CONSTRAINT "observaciones_revision_explicada" CHECK ("observaciones"."revisada_en" IS NULL OR "observaciones"."explicacion" IS NOT NULL OR ("observaciones"."consulta" IS NOT NULL AND "observaciones"."folio" IS NOT NULL AND "observaciones"."ayuda" IS NOT NULL AND "observaciones"."minutos_preparacion" IS NOT NULL AND "observaciones"."minutos_correccion" IS NOT NULL AND "observaciones"."minutos_permisos" IS NOT NULL AND "observaciones"."falla_acceso" IS NOT NULL));
--> statement-breakpoint
-- Se crea sobre una jornada preparada y no cambia de jornada. Lo revisado no se
-- edita. Las horas las pone la base, no quien escribe.
CREATE FUNCTION "validar_observacion"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
	-- En milisegundos: es la precisión con la que la aplicación devuelve la versión.
	ahora timestamptz := date_trunc('milliseconds', clock_timestamp());
BEGIN
	IF TG_OP = 'INSERT' THEN
		IF EXISTS (SELECT 1 FROM "jornadas" WHERE "id" = NEW."jornada_id" AND "preparada_en" IS NULL) THEN
			RAISE EXCEPTION 'La jornada no esta preparada.'
				USING ERRCODE = 'check_violation', CONSTRAINT = 'observaciones_jornada_sin_preparar';
		END IF;
		NEW."actualizada_en" := ahora;
	ELSE
		IF OLD."revisada_en" IS NOT NULL THEN
			RAISE EXCEPTION 'Una observacion revisada no se edita: agrega una correccion.'
				USING ERRCODE = 'check_violation', CONSTRAINT = 'observaciones_revisada_fija';
		END IF;
		IF NEW."jornada_id" <> OLD."jornada_id" THEN
			RAISE EXCEPTION 'Una observacion no cambia de jornada.'
				USING ERRCODE = 'check_violation', CONSTRAINT = 'observaciones_jornada_fija';
		END IF;
		-- Siempre avanza, aunque dos guardados caigan en el mismo milisegundo.
		NEW."actualizada_en" := greatest(ahora, OLD."actualizada_en" + interval '1 millisecond');
	END IF;
	IF NEW."revisada_en" IS NOT NULL THEN
		NEW."revisada_en" := NEW."actualizada_en";
	END IF;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "observaciones_validas"
BEFORE INSERT OR UPDATE ON "observaciones"
FOR EACH ROW
EXECUTE FUNCTION "validar_observacion"();
--> statement-breakpoint
-- Solo se corrige una observación revisada; la hora la pone la base.
CREATE FUNCTION "validar_alta_correccion_observacion"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	IF EXISTS (SELECT 1 FROM "observaciones" WHERE "jornada_id" = NEW."jornada_id" AND "revisada_en" IS NULL) THEN
		RAISE EXCEPTION 'Solo se corrige una observacion revisada: edita el borrador.'
			USING ERRCODE = 'check_violation', CONSTRAINT = 'correcciones_observacion_sin_revisar';
	END IF;
	NEW."creado_en" := now();
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "correcciones_observacion_alta_valida"
BEFORE INSERT ON "correcciones_observacion"
FOR EACH ROW
EXECUTE FUNCTION "validar_alta_correccion_observacion"();
--> statement-breakpoint
-- Ninguna observación se borra. impedir_cambio_registro viene de 0006.
CREATE TRIGGER "observaciones_sin_borrado"
BEFORE DELETE ON "observaciones"
FOR EACH ROW
EXECUTE FUNCTION "impedir_cambio_registro"();
--> statement-breakpoint
CREATE TRIGGER "observaciones_sin_vaciado"
BEFORE TRUNCATE ON "observaciones"
FOR EACH STATEMENT
EXECUTE FUNCTION "impedir_cambio_registro"();
--> statement-breakpoint
CREATE TRIGGER "correcciones_observacion_inmutables"
BEFORE UPDATE OR DELETE ON "correcciones_observacion"
FOR EACH ROW
EXECUTE FUNCTION "impedir_cambio_registro"();
--> statement-breakpoint
CREATE TRIGGER "correcciones_observacion_sin_vaciado"
BEFORE TRUNCATE ON "correcciones_observacion"
FOR EACH STATEMENT
EXECUTE FUNCTION "impedir_cambio_registro"();

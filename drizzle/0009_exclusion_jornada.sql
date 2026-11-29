-- Exclusión de una jornada piloto registrada por error: con motivo y sin borrar.
CREATE TABLE "exclusiones_jornada" (
	"jornada_id" uuid PRIMARY KEY NOT NULL,
	"motivo" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exclusiones_jornada_motivo_valido" CHECK ("exclusiones_jornada"."motivo" ~ '[[:alnum:]]' AND char_length("exclusiones_jornada"."motivo") <= 300)
);
--> statement-breakpoint
ALTER TABLE "exclusiones_jornada" ADD CONSTRAINT "exclusiones_jornada_jornada_id_jornadas_id_fk" FOREIGN KEY ("jornada_id") REFERENCES "public"."jornadas"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
-- Solo se excluye una jornada piloto; la hora la pone la base.
CREATE FUNCTION "validar_alta_exclusion"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	IF EXISTS (SELECT 1 FROM "jornadas" WHERE "id" = NEW."jornada_id" AND "origen" <> 'piloto') THEN
		RAISE EXCEPTION 'Solo se excluye una jornada piloto.'
			USING ERRCODE = 'check_violation', CONSTRAINT = 'exclusiones_jornada_solo_piloto';
	END IF;
	NEW."creado_en" := now();
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "exclusiones_jornada_alta_valida"
BEFORE INSERT ON "exclusiones_jornada"
FOR EACH ROW
EXECUTE FUNCTION "validar_alta_exclusion"();
--> statement-breakpoint
-- No se deshace. impedir_cambio_registro viene de 0006.
CREATE TRIGGER "exclusiones_jornada_inmutables"
BEFORE UPDATE OR DELETE ON "exclusiones_jornada"
FOR EACH ROW
EXECUTE FUNCTION "impedir_cambio_registro"();
--> statement-breakpoint
CREATE TRIGGER "exclusiones_jornada_sin_vaciado"
BEFORE TRUNCATE ON "exclusiones_jornada"
FOR EACH STATEMENT
EXECUTE FUNCTION "impedir_cambio_registro"();
--> statement-breakpoint
-- Una jornada excluida no admite seguimientos ni consultas nuevas.
CREATE FUNCTION "impedir_registro_en_excluida"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
	jornada uuid;
BEGIN
	IF TG_TABLE_NAME = 'eventos' THEN
		jornada := NEW."jornada_id";
	ELSE
		SELECT "jornada_id" INTO jornada FROM "pedidos" WHERE "id" = NEW."pedido_id";
	END IF;
	IF EXISTS (SELECT 1 FROM "exclusiones_jornada" WHERE "jornada_id" = jornada) THEN
		RAISE EXCEPTION 'La jornada esta excluida.'
			USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME;
	END IF;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "seguimientos_sin_excluidas"
BEFORE INSERT ON "seguimientos"
FOR EACH ROW
EXECUTE FUNCTION "impedir_registro_en_excluida"();
--> statement-breakpoint
CREATE TRIGGER "eventos_sin_excluidas"
BEFORE INSERT ON "eventos"
FOR EACH ROW
EXECUTE FUNCTION "impedir_registro_en_excluida"();

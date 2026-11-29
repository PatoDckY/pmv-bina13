-- Captura de jornadas y pedidos. Requiere que los datos existentes ya cumplan.
-- Folio con formato fijo; motivos y notas con una letra o número.
ALTER TABLE "correcciones_elegibilidad" DROP CONSTRAINT "correcciones_elegibilidad_motivo_no_vacio";--> statement-breakpoint
ALTER TABLE "pedidos" DROP CONSTRAINT "pedidos_folio_no_vacio";--> statement-breakpoint
ALTER TABLE "correcciones_elegibilidad" ADD CONSTRAINT "correcciones_elegibilidad_motivo_no_vacio" CHECK ("correcciones_elegibilidad"."motivo" ~ '[[:alnum:]]');--> statement-breakpoint
ALTER TABLE "jornadas" ADD CONSTRAINT "jornadas_motivo_valido" CHECK (("jornadas"."motivo" IS NULL AND "jornadas"."elegible") OR ("jornadas"."motivo" IS NOT NULL AND "jornadas"."motivo" ~ '[[:alnum:]]'));--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_folio_valido" CHECK ("pedidos"."folio" ~ '^[A-Z0-9-]{1,20}$');--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_nota_valida" CHECK ("pedidos"."nota_faltante" ~ '[[:alnum:]]');--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_nota_si_falta_dato" CHECK (("pedidos"."cantidad" IS NOT NULL AND "pedidos"."estado" IS NOT NULL AND "pedidos"."actualizado_en" IS NOT NULL) OR "pedidos"."nota_faltante" IS NOT NULL);
--> statement-breakpoint
-- Fechas: ninguna jornada futura; las piloto solo de hoy y nunca del negocio DEMO.
-- "Hoy" es la fecha en Ciudad de México al momento de insertar.
CREATE FUNCTION "validar_alta_jornada"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
	hoy date := (now() AT TIME ZONE 'America/Mexico_City')::date;
BEGIN
	IF NEW."fecha" > hoy THEN
		RAISE EXCEPTION 'Una jornada no puede tener fecha futura.'
			USING ERRCODE = 'check_violation', CONSTRAINT = 'jornadas_fecha_no_futura';
	END IF;
	IF NEW."origen" = 'piloto' THEN
		IF NEW."fecha" <> hoy THEN
			RAISE EXCEPTION 'Una jornada piloto solo puede ser de hoy.'
				USING ERRCODE = 'check_violation', CONSTRAINT = 'jornadas_piloto_solo_hoy';
		END IF;
		IF EXISTS (
			SELECT 1 FROM "negocios"
			WHERE "id" = NEW."negocio_id" AND ("es_demo" OR "codigo" = 'DEMO')
		) THEN
			RAISE EXCEPTION 'El negocio DEMO no admite jornadas piloto.'
				USING ERRCODE = 'check_violation', CONSTRAINT = 'jornadas_piloto_sin_demo';
		END IF;
	END IF;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "jornadas_alta_valida"
BEFORE INSERT ON "jornadas"
FOR EACH ROW
EXECUTE FUNCTION "validar_alta_jornada"();
--> statement-breakpoint
-- La preparación no se deshace ni cambia de hora.
CREATE FUNCTION "impedir_cambio_preparacion"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'La preparacion de una jornada no se deshace.'
		USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "jornadas_preparacion_fija"
BEFORE UPDATE ON "jornadas"
FOR EACH ROW
WHEN (OLD."preparada_en" IS NOT NULL AND OLD."preparada_en" IS DISTINCT FROM NEW."preparada_en")
EXECUTE FUNCTION "impedir_cambio_preparacion"();
--> statement-breakpoint
-- Tras preparar: no se borran pedidos ni cambian de folio o de jornada.
-- FOR SHARE hace esperar a una preparación simultánea.
CREATE FUNCTION "proteger_pedidos_preparados"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
	preparada boolean;
BEGIN
	SELECT "preparada_en" IS NOT NULL INTO preparada
	FROM "jornadas" WHERE "id" = OLD."jornada_id" FOR SHARE;

	IF TG_OP = 'DELETE' THEN
		IF preparada THEN
			RAISE EXCEPTION 'No se borran pedidos de una jornada preparada.'
				USING ERRCODE = 'check_violation', CONSTRAINT = 'pedidos_preparada_sin_borrado';
		END IF;
		RETURN OLD;
	END IF;

	IF NEW."jornada_id" <> OLD."jornada_id" THEN
		IF preparada OR EXISTS (
			SELECT 1 FROM "jornadas" WHERE "id" = NEW."jornada_id" AND "preparada_en" IS NOT NULL
		) THEN
			RAISE EXCEPTION 'Un pedido no entra ni sale de una jornada preparada.'
				USING ERRCODE = 'check_violation', CONSTRAINT = 'pedidos_preparada_folio_fijo';
		END IF;
	ELSIF preparada AND NEW."folio" <> OLD."folio" THEN
		RAISE EXCEPTION 'El folio no cambia en una jornada preparada.'
			USING ERRCODE = 'check_violation', CONSTRAINT = 'pedidos_preparada_folio_fijo';
	END IF;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "pedidos_preparados_protegidos"
BEFORE UPDATE OR DELETE ON "pedidos"
FOR EACH ROW
EXECUTE FUNCTION "proteger_pedidos_preparados"();

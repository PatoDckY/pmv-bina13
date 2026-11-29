-- Seguimiento del encargado y primera consulta. Requiere seguimientos vacío:
-- estado_pedido es obligatorio y no tiene valor por defecto.
ALTER TABLE "seguimientos" DROP CONSTRAINT "seguimientos_accion_no_vacia";--> statement-breakpoint
ALTER TABLE "seguimientos" ADD COLUMN "estado_pedido" "estado_pedido" NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "eventos_primera_consulta" ON "eventos" USING btree ("jornada_id") WHERE tipo = 'vista_consultada';--> statement-breakpoint
ALTER TABLE "seguimientos" ADD CONSTRAINT "seguimientos_accion_valida" CHECK ("seguimientos"."accion" ~ '[[:alnum:]]' AND char_length("seguimientos"."accion") <= 300);--> statement-breakpoint
ALTER TABLE "seguimientos" ADD CONSTRAINT "seguimientos_estado_abierto" CHECK ("seguimientos"."estado_pedido" IN ('pendiente', 'sin_confirmar'));
--> statement-breakpoint
-- Solo se sigue un pedido pendiente o sin confirmar de una jornada preparada, y se
-- copia su estado. FOR SHARE hace esperar a un cambio simultáneo del pedido.
CREATE FUNCTION "validar_alta_seguimiento"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
	estado_actual "estado_pedido";
	preparada timestamptz;
BEGIN
	SELECT p."estado", j."preparada_en" INTO estado_actual, preparada
	FROM "pedidos" p JOIN "jornadas" j ON j."id" = p."jornada_id"
	WHERE p."id" = NEW."pedido_id" FOR SHARE;

	IF NOT FOUND THEN
		RETURN NEW; -- la llave foránea lo rechaza
	END IF;
	IF preparada IS NULL THEN
		RAISE EXCEPTION 'La jornada del pedido no esta preparada.'
			USING ERRCODE = 'check_violation', CONSTRAINT = 'seguimientos_jornada_sin_preparar';
	END IF;
	IF estado_actual IS NULL OR estado_actual NOT IN ('pendiente', 'sin_confirmar') THEN
		RAISE EXCEPTION 'Solo se sigue un pedido pendiente o sin confirmar.'
			USING ERRCODE = 'check_violation', CONSTRAINT = 'seguimientos_pedido_no_abierto';
	END IF;
	NEW."estado_pedido" := estado_actual;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "seguimientos_alta_valida"
BEFORE INSERT ON "seguimientos"
FOR EACH ROW
EXECUTE FUNCTION "validar_alta_seguimiento"();
--> statement-breakpoint
-- Seguimientos y eventos solo se agregan.
CREATE FUNCTION "impedir_cambio_registro"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'Los registros de % no se editan ni se borran.', TG_TABLE_NAME
		USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "seguimientos_inmutables"
BEFORE UPDATE OR DELETE ON "seguimientos"
FOR EACH ROW
EXECUTE FUNCTION "impedir_cambio_registro"();
--> statement-breakpoint
CREATE TRIGGER "seguimientos_sin_vaciado"
BEFORE TRUNCATE ON "seguimientos"
FOR EACH STATEMENT
EXECUTE FUNCTION "impedir_cambio_registro"();
--> statement-breakpoint
CREATE TRIGGER "eventos_inmutables"
BEFORE UPDATE OR DELETE ON "eventos"
FOR EACH ROW
EXECUTE FUNCTION "impedir_cambio_registro"();
--> statement-breakpoint
CREATE TRIGGER "eventos_sin_vaciado"
BEFORE TRUNCATE ON "eventos"
FOR EACH STATEMENT
EXECUTE FUNCTION "impedir_cambio_registro"();

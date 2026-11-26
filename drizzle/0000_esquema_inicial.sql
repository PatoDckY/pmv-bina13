CREATE TYPE "public"."codigo_negocio" AS ENUM('NEG-A', 'NEG-B', 'DEMO');--> statement-breakpoint
CREATE TYPE "public"."estado_pedido" AS ENUM('pendiente', 'sin_confirmar', 'cerrado');--> statement-breakpoint
CREATE TYPE "public"."origen" AS ENUM('demo', 'ensayo', 'piloto');--> statement-breakpoint
CREATE TYPE "public"."responsable" AS ENUM('encargado', 'mostrador', 'repartidor');--> statement-breakpoint
CREATE TYPE "public"."rol" AS ENUM('equipo', 'encargado');--> statement-breakpoint
CREATE TYPE "public"."tipo_ayuda" AS ENUM('ninguna', 'navegacion', 'decision_dictada');--> statement-breakpoint
CREATE TABLE "accesos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"negocio_id" uuid,
	"rol" "rol" NOT NULL,
	"hash_codigo" text NOT NULL,
	CONSTRAINT "accesos_encargado_con_negocio" CHECK ("accesos"."rol" <> 'encargado' OR "accesos"."negocio_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "correcciones_elegibilidad" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jornada_id" uuid NOT NULL,
	"elegible_corregido" boolean NOT NULL,
	"motivo" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "correcciones_elegibilidad_motivo_no_vacio" CHECK (length(trim("correcciones_elegibilidad"."motivo")) > 0)
);
--> statement-breakpoint
CREATE TABLE "eventos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jornada_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"version_app" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jornadas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"negocio_id" uuid NOT NULL,
	"fecha" date NOT NULL,
	"origen" "origen" NOT NULL,
	"elegible" boolean NOT NULL,
	"motivo" text,
	"elegibilidad_registrada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"version_app" text NOT NULL,
	"preparada_en" timestamp with time zone,
	"actualizada_en" timestamp with time zone,
	CONSTRAINT "jornadas_negocio_fecha_origen" UNIQUE("negocio_id","fecha","origen")
);
--> statement-breakpoint
CREATE TABLE "negocios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"codigo" "codigo_negocio" NOT NULL,
	"es_demo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "negocios_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "observaciones" (
	"jornada_id" uuid PRIMARY KEY NOT NULL,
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
	"revisada_en" timestamp with time zone,
	CONSTRAINT "observaciones_minutos_no_negativos" CHECK ("observaciones"."minutos_preparacion" >= 0 AND "observaciones"."minutos_correccion" >= 0 AND "observaciones"."minutos_permisos" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pedidos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jornada_id" uuid NOT NULL,
	"folio" text NOT NULL,
	"cantidad" integer,
	"estado" "estado_pedido",
	"nota_faltante" text,
	"actualizado_en" timestamp with time zone,
	CONSTRAINT "pedidos_folio_por_jornada" UNIQUE("jornada_id","folio"),
	CONSTRAINT "pedidos_cantidad_positiva" CHECK ("pedidos"."cantidad" > 0)
);
--> statement-breakpoint
CREATE TABLE "seguimientos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pedido_id" uuid NOT NULL,
	"accion" text NOT NULL,
	"responsable" "responsable" NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "seguimientos_accion_no_vacia" CHECK (length(trim("seguimientos"."accion")) > 0)
);
--> statement-breakpoint
ALTER TABLE "accesos" ADD CONSTRAINT "accesos_negocio_id_negocios_id_fk" FOREIGN KEY ("negocio_id") REFERENCES "public"."negocios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "correcciones_elegibilidad" ADD CONSTRAINT "correcciones_elegibilidad_jornada_id_jornadas_id_fk" FOREIGN KEY ("jornada_id") REFERENCES "public"."jornadas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_jornada_id_jornadas_id_fk" FOREIGN KEY ("jornada_id") REFERENCES "public"."jornadas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jornadas" ADD CONSTRAINT "jornadas_negocio_id_negocios_id_fk" FOREIGN KEY ("negocio_id") REFERENCES "public"."negocios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observaciones" ADD CONSTRAINT "observaciones_jornada_id_jornadas_id_fk" FOREIGN KEY ("jornada_id") REFERENCES "public"."jornadas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_jornada_id_jornadas_id_fk" FOREIGN KEY ("jornada_id") REFERENCES "public"."jornadas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seguimientos" ADD CONSTRAINT "seguimientos_pedido_id_pedidos_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedidos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "correcciones_elegibilidad_jornada_idx" ON "correcciones_elegibilidad" USING btree ("jornada_id");--> statement-breakpoint
CREATE INDEX "eventos_jornada_idx" ON "eventos" USING btree ("jornada_id");--> statement-breakpoint
CREATE INDEX "seguimientos_pedido_idx" ON "seguimientos" USING btree ("pedido_id");
-- Acceso con usuario y contraseña. La tabla accesos debe estar vacía:
-- la columna usuario es obligatoria y no tiene valor por defecto.
ALTER TABLE "accesos" DROP CONSTRAINT "accesos_encargado_con_negocio";--> statement-breakpoint
ALTER TABLE "accesos" RENAME COLUMN "hash_codigo" TO "hash_clave";--> statement-breakpoint
ALTER TABLE "accesos" ADD COLUMN "usuario" text NOT NULL;--> statement-breakpoint
ALTER TABLE "accesos" ADD COLUMN "activo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "accesos" ADD COLUMN "version_sesion" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "accesos" ADD COLUMN "intentos_fallidos" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "accesos" ADD COLUMN "bloqueado_hasta" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "accesos" ADD CONSTRAINT "accesos_usuario_unico" UNIQUE("usuario");--> statement-breakpoint
ALTER TABLE "accesos" ADD CONSTRAINT "accesos_usuario_valido" CHECK ("accesos"."usuario" ~ '^[a-z0-9-]{3,32}$');--> statement-breakpoint
ALTER TABLE "accesos" ADD CONSTRAINT "accesos_hash_clave_valido" CHECK ("accesos"."hash_clave" LIKE 'scrypt$%');--> statement-breakpoint
ALTER TABLE "accesos" ADD CONSTRAINT "accesos_negocio_segun_rol" CHECK (("accesos"."rol" = 'encargado') = ("accesos"."negocio_id" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "accesos" ADD CONSTRAINT "accesos_version_sesion_positiva" CHECK ("accesos"."version_sesion" >= 1);--> statement-breakpoint
ALTER TABLE "accesos" ADD CONSTRAINT "accesos_intentos_no_negativos" CHECK ("accesos"."intentos_fallidos" >= 0);
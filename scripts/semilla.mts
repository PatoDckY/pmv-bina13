// Se ejecuta en la terminal de la bina; escribe en la base de DATABASE_URL: la de la
// ventana si está definida y, si no, la de .env.local. Comprueba con `npm run destino`.
//
//   npm run semilla                                   negocios y primer usuario del equipo
//   npm run semilla -- --nuevo-equipo                 otro usuario del equipo
//   npm run semilla -- --restablecer equipo-01        contraseña nueva para un usuario del equipo
//
// Las contraseñas se muestran una sola vez y no se guardan en ningún archivo.
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

import { generarClave, hashearClave } from "../src/core/auth/clave.ts";
import { CODIGOS_NEGOCIO } from "../src/features/jornadas/model/negocio.ts";
import { PREFIJO_EQUIPO, siguienteUsuario } from "../src/features/acceso/model/usuario.ts";

nextEnv.loadEnvConfig(process.cwd(), true, { info() {}, error() {} });

function mostrar(usuario: string, clave: string) {
  console.log("\nAnota estos datos ahora. La contraseña no se volverá a mostrar.");
  console.log(`  Usuario:    ${usuario}`);
  console.log(`  Contraseña: ${clave}\n`);
}

async function principal() {
  const [opcion, valor, ...sobrantes] = process.argv.slice(2);
  const valida =
    sobrantes.length === 0 &&
    ((opcion === undefined && valor === undefined) ||
      (opcion === "--nuevo-equipo" && valor === undefined) ||
      (opcion === "--restablecer" && valor !== undefined));
  if (!valida) {
    throw new Error("Opciones: (ninguna) | --nuevo-equipo | --restablecer <usuario>");
  }

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL en .env.local.");
  const sql = neon(url);

  if (opcion === "--restablecer") {
    const clave = generarClave();
    const filas = await sql`
      UPDATE accesos
      SET hash_clave = ${await hashearClave(clave)}, activo = true,
          version_sesion = version_sesion + 1, intentos_fallidos = 0, bloqueado_hasta = NULL
      WHERE usuario = ${valor} AND rol = 'equipo'
      RETURNING usuario`;
    if (filas.length === 0) {
      throw new Error("No existe un usuario del equipo con ese nombre.");
    }
    mostrar(String(filas[0].usuario), clave);
    return;
  }

  // Negocios: si ya existen, no se tocan.
  for (const codigo of CODIGOS_NEGOCIO) {
    const creados = await sql`
      INSERT INTO negocios (codigo, es_demo) VALUES (${codigo}, ${codigo === "DEMO"})
      ON CONFLICT (codigo) DO NOTHING
      RETURNING codigo`;
    console.log(`Negocio ${codigo}: ${creados.length ? "creado" : "ya existía"}`);
  }

  const equipo = await sql`SELECT usuario FROM accesos WHERE rol = 'equipo'`;
  if (equipo.length > 0 && opcion !== "--nuevo-equipo") {
    console.log("Ya existe un usuario del equipo; no se creó otro.");
    return;
  }

  const usuario = siguienteUsuario(
    PREFIJO_EQUIPO,
    equipo.map((fila) => String(fila.usuario)),
  );
  const clave = generarClave();
  await sql`
    INSERT INTO accesos (rol, usuario, hash_clave)
    VALUES ('equipo', ${usuario}, ${await hashearClave(clave)})`;
  mostrar(usuario, clave);
}

principal().catch((error: unknown) => {
  // No se imprime el objeto completo, para no exponer datos de conexión.
  console.error(`Error: ${error instanceof Error ? error.message : "desconocido"}`);
  process.exitCode = 1;
});

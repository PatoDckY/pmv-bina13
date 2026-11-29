// Dice a qué base apuntan `db:migrate` y `semilla`, sin conectarse.
// Nunca muestra el usuario, la contraseña ni la dirección completa.
//
//   npm run destino
import nextEnv from "@next/env";

// Igual que Next.js: una variable ya definida en la ventana tiene prioridad sobre .env.local.
const deLaVentana = Boolean(process.env.DATABASE_URL);
nextEnv.loadEnvConfig(process.cwd(), true, { info() {}, error() {} });

function principal() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("No hay DATABASE_URL en esta ventana ni en .env.local.");

  let direccion;
  try {
    direccion = new URL(url);
  } catch {
    // El error original incluye el valor: no se muestra.
    throw new Error("DATABASE_URL no es una dirección válida.");
  }
  if (!/^postgres(ql)?:$/.test(direccion.protocol) || !direccion.hostname) {
    throw new Error("DATABASE_URL no es una dirección de PostgreSQL.");
  }

  const [equipo, ...resto] = direccion.hostname.split(".");
  console.log(`Origen:   ${deLaVentana ? "variable de esta ventana" : ".env.local"}`);
  console.log(`Endpoint: ${equipo.replace(/-pooler$/, "")}`);
  console.log(`Servidor: ${resto.join(".")}`);
  console.log(`Base:     ${decodeURIComponent(direccion.pathname.slice(1))}`);
}

try {
  principal();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}

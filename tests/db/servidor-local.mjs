// PostgreSQL local, temporal y desechable, para las pruebas.
//
// Por seguridad NO lee .env.local ni DATABASE_URL: crea su propio servidor en una
// carpeta temporal, escucha solo en 127.0.0.1 y al detenerlo lo borra.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const BASE = "pmv_prueba_desechable";
const exe = process.platform === "win32" ? ".exe" : "";

// Carpeta con initdb: PG_BIN, instalaciones habituales o el PATH.
function buscarBinarios() {
  const instaladas = (padre, sufijo) =>
    existsSync(padre)
      ? readdirSync(padre)
          .sort((a, b) => Number(b) - Number(a))
          .map((v) => join(padre, v, sufijo))
      : [];
  const candidatas = [
    process.env.PG_BIN,
    ...instaladas("C:/Program Files/PostgreSQL", "bin"),
    ...instaladas("/usr/lib/postgresql", "bin"),
    ...(process.env.PATH ?? "").split(delimiter),
  ];
  const carpeta = candidatas.find((c) => c && existsSync(join(c, `initdb${exe}`)));
  if (!carpeta) {
    throw new Error("No se encontró PostgreSQL. Instálalo o define PG_BIN con su carpeta bin.");
  }
  return carpeta;
}

// Las variables PG* podrían redirigir psql a otro servidor: se eliminan.
const entorno = Object.fromEntries(
  Object.entries(process.env).filter(([nombre]) => !/^PG/i.test(nombre)),
);
entorno.PGCLIENTENCODING = "UTF8";

const puertoLibre = () =>
  new Promise((resolver, rechazar) => {
    const servidor = createServer().once("error", rechazar);
    servidor.listen(0, "127.0.0.1", () => {
      const { port } = servidor.address();
      servidor.close(() => resolver(port));
    });
  });

// Crea el servidor, la base y aplica las migraciones de drizzle/.
export async function levantarBaseLocal() {
  const bin = buscarBinarios();
  const herramienta = (nombre) => join(bin, nombre + exe);
  const carpeta = mkdtempSync(join(tmpdir(), "pmv-pg-"));
  const datos = join(carpeta, "datos");
  const registro = join(carpeta, "servidor.log");
  let encendido = false;

  function detener() {
    if (encendido) {
      spawnSync(herramienta("pg_ctl"), ["-D", datos, "-w", "-m", "fast", "stop"], {
        env: entorno,
        stdio: "ignore",
      });
      encendido = false;
    }
    rmSync(carpeta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    console.log("Servidor local detenido y carpeta temporal borrada.");
  }

  try {
    const puerto = await puertoLibre();

    // C.UTF-8 es la configuración regional que usa Neon (requiere PostgreSQL 17 o posterior).
    execFileSync(
      herramienta("initdb"),
      ["-D", datos, "-U", "postgres", "-A", "trust", "-E", "UTF8",
        "--locale=C", "--locale-provider=builtin", "--builtin-locale=C.UTF-8"],
      { env: entorno, stdio: "pipe" },
    );
    // stdio "ignore": en Windows el servidor heredaría las tuberías y el comando no terminaría.
    execFileSync(
      herramienta("pg_ctl"),
      ["-D", datos, "-l", registro, "-o", `-p ${puerto} -c listen_addresses=127.0.0.1 -c unix_socket_directories=`, "-w", "start"],
      { env: entorno, stdio: "ignore" },
    );
    encendido = true;

    const psql = (base, argumentos) => {
      const r = spawnSync(
        herramienta("psql"),
        ["-X", "-q", "-h", "127.0.0.1", "-p", String(puerto), "-U", "postgres", "-d", base,
          "-v", "ON_ERROR_STOP=1", ...argumentos],
        { env: entorno, stdio: "inherit" },
      );
      if (r.status !== 0) throw new Error(`psql terminó con código ${r.status}.`);
    };

    psql("postgres", ["-c", `CREATE DATABASE ${BASE}`]);

    // Se aplican en el mismo orden que usa drizzle-kit.
    const { entries } = JSON.parse(readFileSync(join(raiz, "drizzle", "meta", "_journal.json"), "utf8"));
    for (const { tag } of entries) {
      psql(BASE, ["--single-transaction", "-f", join(raiz, "drizzle", `${tag}.sql`)]);
      console.log(`Migración aplicada en la base local: ${tag}`);
    }

    return { puerto, psql, detener };
  } catch (error) {
    if (error.stderr?.length) console.error(error.stderr.toString());
    if (!encendido && existsSync(registro)) console.error(readFileSync(registro, "utf8"));
    detener();
    throw error;
  }
}

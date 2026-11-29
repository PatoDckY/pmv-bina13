// SOLO PARA PRUEBAS. El driver de Neon habla por HTTP; este adaptador atiende esas
// peticiones con el PostgreSQL desechable de 127.0.0.1 y bloquea cualquier base real.
// Se activa al importarlo y necesita PG_LOCAL_PUERTO.
import { connect } from "node:net";

const PUERTO = Number(process.env.PG_LOCAL_PUERTO);
if (!PUERTO) throw new Error("Falta PG_LOCAL_PUERTO: este adaptador es solo para pruebas.");
const BASE = "pmv_prueba_desechable";

const cstr = (s) => Buffer.concat([Buffer.from(s, "utf8"), Buffer.from([0])]);
const int16 = (n) => { const b = Buffer.alloc(2); b.writeInt16BE(n); return b; };
const int32 = (n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; };
const mensaje = (tipo, ...partes) => {
  const cuerpo = Buffer.concat(partes);
  return Buffer.concat([Buffer.from(tipo), int32(cuerpo.length + 4), cuerpo]);
};

// Conexión mínima del protocolo de PostgreSQL (autenticación "trust").
async function abrir() {
  const socket = connect(PUERTO, "127.0.0.1");
  let pendiente = Buffer.alloc(0);
  let esperando = null;

  socket.on("data", (trozo) => {
    pendiente = Buffer.concat([pendiente, trozo]);
    while (esperando && pendiente.length >= 5) {
      const largo = pendiente.readInt32BE(1);
      if (pendiente.length < largo + 1) break;
      const tipo = String.fromCharCode(pendiente[0]);
      const cuerpo = pendiente.subarray(5, largo + 1);
      pendiente = pendiente.subarray(largo + 1);
      esperando.recibir(tipo, cuerpo);
    }
  });
  socket.on("error", (e) => esperando?.fallar(e));

  // Envía bytes y reúne la respuesta hasta "ReadyForQuery".
  const intercambiar = (bytes) =>
    new Promise((resolver, rechazar) => {
      const salida = { command: "", rowCount: 0, fields: [], rows: [], rowAsArray: true };
      let error = null;
      esperando = {
        fallar: rechazar,
        recibir(tipo, c) {
          if (tipo === "T") {
            let p = 2;
            for (let i = 0; i < c.readInt16BE(0); i++) {
              const fin = c.indexOf(0, p);
              const name = c.toString("utf8", p, fin);
              p = fin + 1;
              salida.fields.push({
                name, tableID: c.readInt32BE(p), columnID: c.readInt16BE(p + 4),
                dataTypeID: c.readInt32BE(p + 6), dataTypeSize: c.readInt16BE(p + 10),
                dataTypeModifier: c.readInt32BE(p + 12), format: "text",
              });
              p += 18;
            }
          } else if (tipo === "D") {
            let p = 2;
            const fila = [];
            for (let i = 0; i < c.readInt16BE(0); i++) {
              const n = c.readInt32BE(p);
              p += 4;
              fila.push(n < 0 ? null : c.toString("utf8", p, p + n));
              if (n > 0) p += n;
            }
            salida.rows.push(fila);
          } else if (tipo === "C") {
            const partes = c.toString("utf8", 0, c.length - 1).split(" ");
            salida.command = partes[0];
            salida.rowCount = Number(partes.at(-1)) || 0;
          } else if (tipo === "E") {
            const campos = {};
            for (const parte of c.toString("utf8").split("\0")) {
              if (parte) campos[parte[0]] = parte.slice(1);
            }
            error = { message: campos.M, code: campos.C, constraint: campos.n };
          } else if (tipo === "Z") {
            esperando = null;
            if (error) rechazar(Object.assign(new Error(error.message), { pg: error }));
            else resolver(salida);
          }
        },
      };
      socket.write(bytes);
    });

  const inicio = Buffer.concat([
    int32(196608), cstr("user"), cstr("postgres"), cstr("database"), cstr(BASE),
    cstr("client_encoding"), cstr("UTF8"), Buffer.from([0]),
  ]);
  await intercambiar(Buffer.concat([int32(inicio.length + 4), inicio]));

  return {
    consultar(texto, parametros = []) {
      const valores = parametros.map((v) => {
        if (v === null || v === undefined) return int32(-1);
        const b = Buffer.from(typeof v === "object" ? JSON.stringify(v) : String(v), "utf8");
        return Buffer.concat([int32(b.length), b]);
      });
      return intercambiar(Buffer.concat([
        mensaje("P", cstr(""), cstr(texto), int16(0)),
        mensaje("B", cstr(""), cstr(""), int16(0), int16(valores.length), ...valores, int16(0)),
        mensaje("D", Buffer.from("P"), cstr("")),
        mensaje("E", cstr(""), int32(0)),
        mensaje("S"),
      ]));
    },
    cerrar: () => socket.end(mensaje("X")),
  };
}

// Un lote (db.batch) es una sola transacción, como en Neon.
async function atender(peticion) {
  const conexion = await abrir();
  try {
    if (!peticion.queries) return await conexion.consultar(peticion.query, peticion.params);

    await conexion.consultar("BEGIN");
    try {
      const results = [];
      for (const q of peticion.queries) results.push(await conexion.consultar(q.query, q.params));
      await conexion.consultar("COMMIT");
      return { results };
    } catch (error) {
      await conexion.consultar("ROLLBACK");
      throw error;
    }
  } finally {
    conexion.cerrar();
  }
}

const original = globalThis.fetch;

globalThis.fetch = async function (entrada, opciones) {
  const url = String(entrada?.url ?? entrada);
  if (/neon\.tech/i.test(url)) throw new Error("Prueba local: se bloqueó una conexión a Neon.");
  if (!/\.pmv-local\.test\/sql$/.test(url)) return original.call(this, entrada, opciones);

  const json = (cuerpo, status) =>
    new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });
  try {
    return json(await atender(JSON.parse(opciones.body)), 200);
  } catch (error) {
    return json(error.pg ?? { message: error.message }, 400);
  }
};

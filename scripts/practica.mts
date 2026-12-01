// Datos de PRÁCTICA (origen `ensayo`) para NEG-A y NEG-B: 5 jornadas por negocio que
// terminan hoy en Ciudad de México. Solo la bina lo ejecuta contra producción.
//
//   npm run practica -- --simular              muestra el plan, sin conectarse
//   npm run practica -- --endpoint ep-...      carga en la base de DATABASE_URL
//
// Para escribir, DATABASE_URL debe estar definida en esta ventana (nunca se lee
// .env.local) y el endpoint debe coincidir con el de esa dirección. Se niega si hay
// jornadas `piloto` o `ensayo` de NEG-A o NEG-B. Todo va en un solo db.batch: se guarda
// todo o nada. No toca accesos ni muestra la dirección o contraseñas.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

// El Model importa sin extensión (como lo resuelve Next.js). Node necesita ".ts".
registerHooks({
  resolve(especificador, contexto, siguiente) {
    try {
      return siguiente(especificador, contexto);
    } catch (error) {
      if (/^\.\.?\//.test(especificador) && !/\.[a-z]+$/i.test(especificador)) {
        return siguiente(`${especificador}.ts`, contexto);
      }
      throw error;
    }
  },
});

const { neon } = await import("@neondatabase/serverless");
const { drizzle } = await import("drizzle-orm/neon-http");
const { and, eq, inArray } = await import("drizzle-orm");
const schema = await import("../src/core/db/schema.ts");
const { fechaEnMexico, instanteALocal, localAInstante } = await import("../src/shared/lib/fecha.ts");
const { revisarJornada } = await import("../src/features/jornadas/model/reglas.ts");
const { revisarPedido, avisoSinPendientes } = await import("../src/features/pedidos/model/reglas.ts");
const { esquemaSeguimiento, admiteSeguimiento } = await import(
  "../src/features/seguimientos/model/reglas.ts"
);
const { revisarObservacion, errorSinExplicar } = await import(
  "../src/features/observaciones/model/reglas.ts"
);
const { evaluarUso, evaluarCarga, sumarDias, MINUTOS_DE_CARGA } = await import(
  "../src/features/indicadores/model/calculo.ts"
);

type Estado = "pendiente" | "sin_confirmar";
type Responsable = "encargado" | "mostrador" | "repartidor";
type Pedido = { folio: string; cantidad: number; estado: Estado; notaSinHora?: string };
type Seguimiento = { folio: string; accion: string; responsable: Responsable };
type Observacion = { preparacion: number; correccion: number; permisos: number; paso?: string };
type Dia = {
  pedidos: Pedido[];
  seguimientos: Seguimiento[];
  cierres: string[]; // folios que el negocio verificó después del seguimiento
  observacion: Observacion;
};

const P = (folio: string, cantidad: number, notaSinHora?: string): Pedido => ({
  folio,
  cantidad,
  estado: "pendiente",
  notaSinHora,
});
const SC = (folio: string, cantidad: number): Pedido => ({ folio, cantidad, estado: "sin_confirmar" });
const S = (folio: string, accion: string, responsable: Responsable): Seguimiento => ({
  folio,
  accion,
  responsable,
});

// La historia aprobada por la bina (2026-11-30). Día 1 es hace 4 días; día 5 es hoy.
const HISTORIAS: Record<"NEG-A" | "NEG-B", Dia[]> = {
  "NEG-A": [
    {
      pedidos: [P("A-101", 4), P("A-102", 6), SC("A-103", 2)],
      seguimientos: [
        S("A-101", "Llevar en la primera vuelta", "repartidor"),
        S("A-103", "Llamar para confirmar el pedido", "mostrador"),
      ],
      cierres: ["A-101"],
      observacion: { preparacion: 9, correccion: 2, permisos: 1 },
    },
    {
      pedidos: [P("A-102", 6), SC("A-103", 2), P("A-104", 3), P("A-105", 8)],
      seguimientos: [S("A-102", "Incluir en la vuelta de la tarde", "repartidor")],
      cierres: ["A-102"],
      observacion: {
        preparacion: 10,
        correccion: 3,
        permisos: 0,
        paso: "Ubicar el panel de seguimiento",
      },
    },
    {
      pedidos: [P("A-103", 2), P("A-104", 3), P("A-105", 8), SC("A-106", 5)],
      seguimientos: [
        S("A-103", "Separar 2 garrafones para que pasen a recoger", "mostrador"),
        S("A-105", "Revisar si alcanzan los garrafones llenos para 8", "encargado"),
      ],
      cierres: ["A-103"],
      observacion: { preparacion: 8, correccion: 1, permisos: 0 },
    },
    {
      pedidos: [P("A-104", 3), P("A-105", 8), SC("A-106", 5), P("A-107", 1)],
      seguimientos: [
        S("A-104", "Entregar en la vuelta de la mañana", "repartidor"),
        S("A-105", "Entregar ahora que ya hay garrafones llenos", "repartidor"),
      ],
      cierres: ["A-104", "A-105"],
      observacion: { preparacion: 8, correccion: 0, permisos: 0 },
    },
    {
      pedidos: [
        SC("A-106", 5),
        P("A-107", 1),
        P("A-108", 7),
        P("A-109", 4, "La hora de actualización no quedó anotada en la libreta."),
      ],
      seguimientos: [
        S("A-107", "Agregar a la ruta de la mañana", "repartidor"),
        S("A-106", "Volver a pedir confirmación", "mostrador"),
      ],
      cierres: [],
      observacion: { preparacion: 7, correccion: 0, permisos: 0 },
    },
  ],
  "NEG-B": [
    {
      pedidos: [P("B-201", 5), P("B-202", 10), P("B-203", 2), SC("B-204", 3)],
      seguimientos: [
        S("B-202", "Dividir la entrega en dos viajes", "encargado"),
        S("B-203", "Tener listos para que pasen a recoger", "mostrador"),
      ],
      cierres: ["B-203"],
      observacion: { preparacion: 11, correccion: 2, permisos: 2, paso: "Elegir el responsable" },
    },
    {
      pedidos: [P("B-201", 5), P("B-202", 10), SC("B-204", 3), P("B-205", 6)],
      seguimientos: [
        S("B-201", "Entregar en la ruta de la tarde", "repartidor"),
        S("B-204", "Llamar para confirmar el pedido", "mostrador"),
      ],
      cierres: ["B-201"],
      observacion: { preparacion: 9, correccion: 1, permisos: 0 },
    },
    {
      pedidos: [P("B-202", 10), SC("B-204", 3), P("B-205", 6), P("B-206", 1), SC("B-207", 4)],
      seguimientos: [S("B-202", "Completar la entrega en dos viajes", "repartidor")],
      cierres: ["B-202"],
      observacion: { preparacion: 9, correccion: 0, permisos: 0 },
    },
    {
      pedidos: [SC("B-204", 3), P("B-205", 6), P("B-206", 1), SC("B-207", 4), P("B-208", 9)],
      seguimientos: [
        S("B-205", "Entregar en la vuelta de la mañana", "repartidor"),
        S("B-206", "Avisar que ya está listo para recoger", "mostrador"),
      ],
      cierres: ["B-205", "B-206"],
      observacion: { preparacion: 8, correccion: 1, permisos: 0 },
    },
    {
      pedidos: [SC("B-204", 3), SC("B-207", 4), P("B-208", 9), P("B-209", 2), P("B-210", 6)],
      seguimientos: [
        S("B-208", "Revisar si alcanzan los garrafones llenos para 9", "encargado"),
        S("B-207", "Pedir confirmación del pedido", "mostrador"),
      ],
      cierres: [],
      observacion: { preparacion: 8, correccion: 0, permisos: 0 },
    },
  ],
};

const NEGOCIOS = ["NEG-A", "NEG-B"] as const;
const VERSION: string = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
).version;

type Horas = {
  elegibilidad: string;
  pedidos: string;
  preparacion: string;
  consulta: string;
  seguimientos: string[];
  cierres: string[];
};

// Horas locales "HH:mm". Hoy se usan las mismas si ya pasaron; si no, se cuentan hacia
// atrás desde la carga para que ninguna quede en el futuro.
function horasDelDia(fecha: string, hoy: string, ahora: Date): Horas {
  const fijas: Horas = {
    elegibilidad: "08:00",
    pedidos: "08:10",
    preparacion: "08:25",
    consulta: "09:00",
    seguimientos: ["09:10", "09:20"],
    cierres: ["13:00", "13:30"],
  };
  if (fecha !== hoy) return fijas;

  const horaActual = instanteALocal(ahora).slice(11);
  if (horaActual >= "09:30") return { ...fijas, cierres: [] };
  if (horaActual < "01:00") {
    throw new Error("Son menos de la 01:00 en Ciudad de México: espera y vuelve a intentarlo.");
  }
  const antes = (minutos: number) => instanteALocal(new Date(ahora.getTime() - minutos * 60_000)).slice(11);
  return {
    elegibilidad: antes(50),
    pedidos: antes(45),
    preparacion: antes(40),
    consulta: antes(30),
    seguimientos: [antes(20), antes(15)],
    cierres: [],
  };
}

const instante = (fecha: string, hora: string) => {
  const valor = localAInstante(`${fecha}T${hora}`);
  if (!valor) throw new Error(`Hora inválida: ${fecha} ${hora}.`);
  return valor;
};

type Plan = ReturnType<typeof armarPlan>;

// Arma y valida con las reglas del Model. Cualquier incoherencia detiene el script.
function armarPlan(ahora: Date, idsNegocio: Record<(typeof NEGOCIOS)[number], string>) {
  const hoy = fechaEnMexico(ahora);
  const fechas = [4, 3, 2, 1, 0].map((d) => sumarDias(hoy, -d));
  const negociosModel = NEGOCIOS.map((codigo) => ({ id: idsNegocio[codigo], esDemo: false }));
  const falla = (texto: string): never => {
    throw new Error(`Plan inválido: ${texto}`);
  };
  let faltantes = 0;

  const jornadas = NEGOCIOS.flatMap((negocio) => {
    const historia = HISTORIAS[negocio];
    if (historia.length !== fechas.length) falla(`${negocio} no tiene 5 días.`);

    return historia.map((dia, i) => {
      const fecha = fechas[i];
      const horas = horasDelDia(fecha, hoy, ahora);
      const id = crypto.randomUUID();
      const donde = `${negocio} ${fecha}`;

      const jornada = revisarJornada(
        {
          negocioId: idsNegocio[negocio],
          fecha,
          origen: "ensayo",
          opera: true,
          hayPendientes: true,
          decisionPrevista: true,
          motivo: "",
          confirmaPiloto: false,
        },
        negociosModel,
        hoy,
      );
      if (!jornada.ok) return falla(`${donde}: ${jornada.error}`);
      if (!jornada.datos.elegible) falla(`${donde} no es elegible.`);

      // Coherencia de la historia.
      if (dia.pedidos.length < 3 || dia.pedidos.length > 6) falla(`${donde}: de 3 a 6 pedidos.`);
      const folios = dia.pedidos.map((p) => p.folio);
      if (new Set(folios).size !== folios.length) falla(`${donde}: folio repetido.`);
      const prefijo = negocio === "NEG-A" ? "A-" : "B-";
      if (!folios.every((f) => f.startsWith(prefijo))) falla(`${donde}: folio de otro negocio.`);
      if (dia.pedidos.some((p) => !(Number.isInteger(p.cantidad) && p.cantidad >= 1 && p.cantidad <= 10))) {
        falla(`${donde}: cantidades de 1 a 10.`);
      }
      const anterior = historia[i - 1];
      if (anterior) {
        const siguen = anterior.pedidos.filter((p) => !anterior.cierres.includes(p.folio));
        for (const p of siguen) {
          const hoyMismo = dia.pedidos.find((x) => x.folio === p.folio);
          if (!hoyMismo || hoyMismo.cantidad !== p.cantidad) {
            falla(`${donde}: ${p.folio} sigue abierto y debe reaparecer con la misma cantidad.`);
          }
        }
        const nuevos = folios.filter((f) => !anterior.pedidos.some((p) => p.folio === f));
        if (nuevos.length === 0) falla(`${donde}: cada día entran pedidos nuevos.`);
        if (folios.some((f) => historia.slice(0, i).some((d) => d.cierres.includes(f)))) {
          falla(`${donde}: un pedido cerrado no vuelve a aparecer.`);
        }
      }
      for (const f of dia.cierres) {
        if (!dia.seguimientos.some((s) => s.folio === f)) falla(`${donde}: ${f} se cierra sin seguimiento.`);
      }
      if (dia.cierres.length > horas.cierres.length) falla(`${donde}: faltan horas de cierre.`);
      if (dia.seguimientos.length > horas.seguimientos.length) falla(`${donde}: faltan horas de seguimiento.`);

      const pedidos = dia.pedidos.map((p) => {
        const revision = revisarPedido(
          {
            folio: p.folio,
            cantidad: String(p.cantidad),
            estado: p.estado,
            actualizado: p.notaSinHora ? "" : `${fecha}T${horas.pedidos}`,
            nota: p.notaSinHora ?? "",
          },
          ahora,
        );
        if (!revision.ok) return falla(`${donde} ${p.folio}: ${revision.error}`);
        if (revision.datos.notaFaltante) faltantes++;
        return { id: crypto.randomUUID(), ...revision.datos };
      });
      if (avisoSinPendientes(true, pedidos)) falla(`${donde}: no hay pedidos por seguir.`);

      const seguimientos = dia.seguimientos.map((s, n) => {
        const pedido = pedidos.find((p) => p.folio === s.folio) ?? falla(`${donde}: no existe ${s.folio}.`);
        const leida = esquemaSeguimiento.safeParse({
          id: crypto.randomUUID(),
          jornadaId: id,
          pedidoId: pedido.id,
          accion: s.accion,
          responsable: s.responsable,
        });
        if (!leida.success) return falla(`${donde} ${s.folio}: ${leida.error.issues[0].message}`);
        if (!admiteSeguimiento(pedido.estado)) falla(`${donde}: ${s.folio} no admite seguimiento.`);
        return {
          ...leida.data,
          estadoPedido: pedido.estado as Estado,
          creadoEn: instante(fecha, horas.seguimientos[n]),
        };
      });

      const cierres = dia.cierres.map((folio, n) => ({
        pedidoId: pedidos.find((p) => p.folio === folio)!.id,
        folio,
        en: instante(fecha, horas.cierres[n]),
      }));

      const o = dia.observacion;
      const valores = revisarObservacion({
        consulta: true,
        folio: true,
        ayuda: o.paso ? "navegacion" : "ninguna",
        pasoAyuda: o.paso ?? "",
        minutosPreparacion: String(o.preparacion),
        minutosCorreccion: String(o.correccion),
        minutosPermisos: String(o.permisos),
        fallaAcceso: false,
        incidente: "Ninguno",
        explicacion: "",
      });
      if (!valores.ok) return falla(`${donde}: ${valores.error}`);
      const sinExplicar = errorSinExplicar(valores.datos, "revisar");
      if (sinExplicar) falla(`${donde}: ${sinExplicar}`);

      // Uso completo y carga con las reglas del Model, como si fuera piloto.
      const uso = evaluarUso({
        id,
        negocio,
        fecha,
        elegible: true,
        excluida: false,
        observacion: valores.datos,
        consultaRegistrada: true,
        seguimientos,
      });
      if (uso.resultado !== "completo" || uso.contradicciones.length > 0) {
        falla(`${donde}: el uso no queda completo.`);
      }
      if (!seguimientos.some((s) => s.estadoPedido === "pendiente")) {
        falla(`${donde}: falta un seguimiento de un pedido pendiente.`);
      }
      const carga = evaluarCarga(valores.datos);
      if (carga.resultado !== "cumple" || carga.total === null || carga.total > MINUTOS_DE_CARGA) {
        falla(`${donde}: la carga pasa de ${MINUTOS_DE_CARGA} minutos-persona.`);
      }

      const momentos = {
        elegibilidad: instante(fecha, horas.elegibilidad),
        preparacion: instante(fecha, horas.preparacion),
        consulta: instante(fecha, horas.consulta),
      };
      // Orden: elegibilidad, pedidos, preparación, consulta, seguimientos, cierres.
      const orden = [
        momentos.elegibilidad,
        ...pedidos.flatMap((p) => (p.actualizadoEn ? [p.actualizadoEn] : [])),
        momentos.preparacion,
        momentos.consulta,
        ...seguimientos.map((s) => s.creadoEn),
        ...cierres.map((c) => c.en),
      ];
      const ordenadas = orden.every((m, n) => n === 0 || orden[n - 1] <= m);
      if (!ordenadas || orden.at(-1)! > ahora) falla(`${donde}: horas fuera de orden o futuras.`);

      return {
        id,
        negocio,
        fecha,
        ...momentos,
        pedidos,
        seguimientos,
        cierres,
        observacion: valores.datos,
        carga: carga.total,
        uso: uso.resultado,
      };
    });
  });

  for (const negocio of NEGOCIOS) {
    const conAyuda = HISTORIAS[negocio].filter((d) => d.observacion.paso).length;
    if (conAyuda !== 1) falla(`${negocio}: debe haber una sola jornada con ayuda de navegación.`);
  }
  if (faltantes !== 1) falla("debe haber un solo dato faltante.");
  return { hoy, jornadas };
}

function mostrarPlan(plan: Plan) {
  const hora = (m: Date) => instanteALocal(m).slice(11);
  console.log(`Plan de práctica (origen ensayo, versión ${VERSION}), hoy ${plan.hoy}:\n`);
  for (const j of plan.jornadas) {
    const ayuda = j.observacion.ayuda === "navegacion" ? ` · navegación: ${j.observacion.pasoAyuda}` : "";
    console.log(
      `${j.negocio} ${j.fecha}  elegible ${hora(j.elegibilidad)} · preparada ${hora(j.preparacion)} · consulta ${hora(j.consulta)}`,
    );
    for (const p of j.pedidos) {
      const extra = p.notaFaltante ? ` (hora: Sin dato · ${p.notaFaltante})` : "";
      console.log(`  ${p.folio.padEnd(6)} ${p.estado!.padEnd(13)} ${String(p.cantidad).padStart(2)}${extra}`);
    }
    for (const s of j.seguimientos) {
      const folio = j.pedidos.find((p) => p.id === s.pedidoId)!.folio;
      console.log(`  ${hora(s.creadoEn)} seguimiento ${folio}: «${s.accion}» → ${s.responsable}`);
    }
    for (const c of j.cierres) console.log(`  ${hora(c.en)} cierre ${c.folio}`);
    console.log(`  Observación: carga ${j.carga} min${ayuda} · uso ${j.uso}\n`);
  }
  console.log(`Total: ${plan.jornadas.length} jornadas.`);
}

function leerOpciones(argumentos: string[]) {
  if (argumentos.length === 1 && argumentos[0] === "--simular") return { simular: true } as const;
  if (argumentos.length === 2 && argumentos[0] === "--endpoint") {
    if (!/^ep-[a-z0-9-]+$/.test(argumentos[1])) {
      throw new Error("El endpoint empieza con ep- y solo lleva minúsculas, números y guiones.");
    }
    return { simular: false, endpoint: argumentos[1] } as const;
  }
  throw new Error("Opciones: --simular | --endpoint ep-...");
}

// Solo de la ventana: este script nunca lee .env.local.
function direccionDeLaVentana(endpoint: string) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Define DATABASE_URL en esta ventana antes de cargar.");
  let direccion: URL;
  try {
    direccion = new URL(url);
  } catch {
    throw new Error("DATABASE_URL no es una dirección válida."); // sin mostrar el valor
  }
  if (!/^postgres(ql)?:$/.test(direccion.protocol) || !direccion.hostname) {
    throw new Error("DATABASE_URL no es una dirección de PostgreSQL.");
  }
  const propio = direccion.hostname.split(".")[0].replace(/-pooler$/, "");
  if (propio !== endpoint) {
    throw new Error("El endpoint no coincide con el de DATABASE_URL. Revisa `npm run destino`.");
  }
  return url;
}

async function principal() {
  const opciones = leerOpciones(process.argv.slice(2));
  const ahora = new Date();

  if (opciones.simular) {
    const ficticio = { "NEG-A": crypto.randomUUID(), "NEG-B": crypto.randomUUID() };
    mostrarPlan(armarPlan(ahora, ficticio));
    console.log("Simulación: no hubo conexión con ninguna base.");
    return;
  }

  const db = drizzle({ client: neon(direccionDeLaVentana(opciones.endpoint)), schema });
  const { jornadas, negocios, pedidos, eventos, seguimientos, observaciones } = schema;

  const piloto = await db.select({ id: jornadas.id }).from(jornadas).where(eq(jornadas.origen, "piloto")).limit(1);
  if (piloto.length > 0) throw new Error("La base tiene jornadas piloto: no se carga práctica.");

  const filas = await db
    .select({ id: negocios.id, codigo: negocios.codigo })
    .from(negocios)
    .where(inArray(negocios.codigo, [...NEGOCIOS]));
  const ids = Object.fromEntries(filas.map((f) => [f.codigo, f.id]));
  if (!ids["NEG-A"] || !ids["NEG-B"]) throw new Error("Faltan los negocios NEG-A o NEG-B: ejecuta la semilla.");

  const ensayo = await db
    .select({ id: jornadas.id })
    .from(jornadas)
    .where(and(eq(jornadas.origen, "ensayo"), inArray(jornadas.negocioId, [ids["NEG-A"], ids["NEG-B"]])))
    .limit(1);
  if (ensayo.length > 0) throw new Error("Ya hay jornadas ensayo de NEG-A o NEG-B: no se carga otra vez.");

  const plan = armarPlan(ahora, { "NEG-A": ids["NEG-A"], "NEG-B": ids["NEG-B"] });

  // Mismo orden que en la aplicación. Las horas de la observación las pone la base.
  const escrituras = plan.jornadas.flatMap((j) => [
    db.insert(jornadas).values({
      id: j.id,
      negocioId: ids[j.negocio],
      fecha: j.fecha,
      origen: "ensayo",
      elegible: true,
      motivo: null,
      elegibilidadRegistradaEn: j.elegibilidad,
      versionApp: VERSION,
    }),
    db.insert(pedidos).values(j.pedidos.map((p) => ({ ...p, jornadaId: j.id }))),
    db.update(jornadas).set({ preparadaEn: j.preparacion }).where(eq(jornadas.id, j.id)),
    db.insert(eventos).values({
      jornadaId: j.id,
      tipo: "vista_consultada",
      creadoEn: j.consulta,
      versionApp: VERSION,
    }),
    ...j.seguimientos.map((s) =>
      db.insert(seguimientos).values({
        id: s.id,
        pedidoId: s.pedidoId,
        accion: s.accion,
        responsable: s.responsable,
        estadoPedido: s.estadoPedido,
        creadoEn: s.creadoEn,
      }),
    ),
    ...j.cierres.flatMap((c) => [
      db.update(pedidos).set({ estado: "cerrado", actualizadoEn: c.en }).where(eq(pedidos.id, c.pedidoId)),
      db.update(jornadas).set({ actualizadaEn: c.en }).where(eq(jornadas.id, j.id)),
    ]),
    db.insert(observaciones).values({ jornadaId: j.id, ...j.observacion, revisadaEn: new Date() }),
  ]);
  const [primera, ...resto] = escrituras;
  await db.batch([primera, ...resto]);

  mostrarPlan(plan);
  console.log("Carga terminada: se guardaron las 10 jornadas en una sola operación.");
}

principal().catch((error: unknown) => {
  // Solo el mensaje: nunca el objeto completo, para no exponer datos de conexión.
  console.error(`Error: ${error instanceof Error ? error.message : "desconocido"}`);
  process.exitCode = 1;
});

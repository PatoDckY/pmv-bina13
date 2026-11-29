// Reglas puras de los indicadores (docs/reglas-negocio.md). Un dato faltante nunca
// se convierte en éxito ni en fracaso.
import { CODIGOS_NEGOCIO } from "../../jornadas/model/negocio";
import type { DatosObservacion } from "../../observaciones/model/reglas";
import type { EstadoPedido } from "../../pedidos/model/estado-pedido";

export const DIAS_DE_VENTANA = 14;
export const JORNADAS_POR_NEGOCIO = 5;
export const MINUTOS_DE_CARGA = 20;
export const META = 80;

// DEMO nunca tiene jornadas piloto.
export const NEGOCIOS_DEL_PILOTO = CODIGOS_NEGOCIO.filter((c) => c !== "DEMO");

// Una jornada de origen piloto con lo necesario para calcular.
export type JornadaPiloto = {
  id: string;
  negocio: string;
  fecha: string; // AAAA-MM-DD en Ciudad de México
  elegible: boolean; // registro original; las correcciones se reportan aparte
  excluida: boolean;
  // Última versión revisada. null si no hay observación o sigue en borrador.
  observacion: DatosObservacion | null;
  consultaRegistrada: boolean; // evento de primera consulta
  // Cada seguimiento lleva acción y responsable; aquí importa el estado que tenía.
  seguimientos: readonly { estadoPedido: EstadoPedido }[];
};

export type Condicion = "si" | "no" | "falta";

export type Uso = {
  consulta: Condicion;
  folio: Condicion;
  seguimiento: Condicion; // acción y responsable
  noDictada: Condicion;
  contradicciones: string[];
  resultado: "completo" | "incompleto" | "faltante";
};

export function evaluarUso(j: JornadaPiloto): Uso {
  const o = j.observacion;
  const contradicciones: string[] = [];

  let consulta: Condicion = "falta";
  if (o && o.consulta !== null) {
    if (o.consulta === j.consultaRegistrada) {
      consulta = o.consulta ? "si" : "no";
    } else {
      contradicciones.push(
        o.consulta
          ? "La observación dice que consultó, pero el sistema no registró la consulta."
          : "La observación dice que no consultó, pero el sistema registró la consulta.",
      );
    }
  }

  let folio: Condicion = "falta";
  if (o && o.folio !== null) {
    // Seguir un pedido pendiente contradice que no identificó ninguno. Seguir uno
    // sin confirmar no.
    if (!o.folio && j.seguimientos.some((s) => s.estadoPedido === "pendiente")) {
      contradicciones.push(
        "La observación dice que no identificó un folio pendiente, pero hay un seguimiento de un pedido pendiente.",
      );
    } else {
      folio = o.folio ? "si" : "no";
    }
  }

  const seguimiento: Condicion = j.seguimientos.length > 0 ? "si" : "no";
  const ayuda = o?.ayuda ?? null;
  const noDictada: Condicion =
    ayuda === null ? "falta" : ayuda === "decision_dictada" ? "no" : "si";

  // Un «no» ya decide: lo que falte no lo puede cambiar.
  const condiciones = [consulta, folio, seguimiento, noDictada];
  const resultado = condiciones.includes("no")
    ? "incompleto"
    : condiciones.includes("falta")
      ? "faltante"
      : "completo";

  return { consulta, folio, seguimiento, noDictada, contradicciones, resultado };
}

export type Carga = {
  resultado: "cumple" | "no_cumple" | "falta";
  total: number | null; // null si falta algún minuto
};

export function evaluarCarga(o: DatosObservacion | null): Carga {
  const minutos = [
    o?.minutosPreparacion ?? null,
    o?.minutosCorreccion ?? null,
    o?.minutosPermisos ?? null,
  ];
  const conocidos = minutos.reduce<number>((suma, m) => suma + (m ?? 0), 0);
  const completos = minutos.every((m) => m !== null);
  // Si lo conocido ya pasa del límite, lo que falte solo puede sumar.
  const resultado =
    conocidos > MINUTOS_DE_CARGA ? "no_cumple" : completos ? "cumple" : "falta";
  return { resultado, total: completos ? conocidos : null };
}

// Una decisión dictada no cuenta como navegación: solo se anota un tipo de ayuda.
export function evaluarNavegacion(o: DatosObservacion | null): Condicion {
  if (!o || o.ayuda === null) return "falta";
  return o.ayuda === "navegacion" ? "si" : "no";
}

export type Situacion =
  | "cuenta"
  | "excluida"
  | "no_elegible"
  | "fuera_de_ventana"
  | "despues_de_la_quinta";

export type Ventana = { inicio: string; fin: string; abierta: boolean };

export function sumarDias(fecha: string, dias: number): string {
  const instante = new Date(`${fecha}T00:00:00Z`);
  instante.setUTCDate(instante.getUTCDate() + dias);
  return instante.toISOString().slice(0, 10);
}

// Ventana de un negocio y situación de cada una de sus jornadas.
function seleccionar(jornadas: readonly JornadaPiloto[], hoy: string) {
  const ordenadas = [...jornadas].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const primera = ordenadas.find((j) => j.elegible && !j.excluida);
  const fin = primera && sumarDias(primera.fecha, DIAS_DE_VENTANA - 1);
  const ventana: Ventana | null = primera
    ? { inicio: primera.fecha, fin: fin!, abierta: hoy <= fin! }
    : null;

  const situaciones = new Map<string, Situacion>();
  const elegidas: JornadaPiloto[] = [];
  for (const j of ordenadas) {
    let situacion: Situacion = "cuenta";
    if (j.excluida) situacion = "excluida";
    else if (!j.elegible) situacion = "no_elegible";
    else if (j.fecha > fin!) situacion = "fuera_de_ventana";
    else if (elegidas.length >= JORNADAS_POR_NEGOCIO) situacion = "despues_de_la_quinta";
    else elegidas.push(j);
    situaciones.set(j.id, situacion);
  }
  return { ventana, elegidas, situaciones };
}

export type EstadoIndicador =
  | "no_calculable"
  | "no_concluyente"
  | "provisional"
  | "cumple"
  | "no_cumple"
  | "sin_meta";

export type Indicador = {
  numerador: number;
  denominador: number;
  faltantes: number;
  estado: EstadoIndicador;
  porcentaje: number | null; // null si no hay un resultado que mostrar
};

type Conteo = Pick<Indicador, "numerador" | "denominador" | "faltantes">;

const contar = (valores: readonly Condicion[]): Conteo => ({
  numerador: valores.filter((v) => v === "si").length,
  denominador: valores.length,
  faltantes: valores.filter((v) => v === "falta").length,
});

const sumar = (conteos: readonly Conteo[]): Conteo => ({
  numerador: conteos.reduce((n, c) => n + c.numerador, 0),
  denominador: conteos.reduce((n, c) => n + c.denominador, 0),
  faltantes: conteos.reduce((n, c) => n + c.faltantes, 0),
});

// Se compara con enteros: el redondeo no puede hacer cumplir una meta.
const alcanza = (c: Conteo) => c.numerador * 100 >= META * c.denominador;

function indicador(c: Conteo, estado: EstadoIndicador): Indicador {
  const conResultado = estado !== "no_calculable" && estado !== "no_concluyente";
  return {
    ...c,
    estado,
    porcentaje: conResultado ? Math.round((c.numerador * 1000) / c.denominador) / 10 : null,
  };
}

// "veredicto" es null cuando en ese nivel no se juzga una meta.
function evaluar(c: Conteo, provisional: boolean, veredicto: boolean | null): Indicador {
  if (c.denominador === 0) return indicador(c, "no_calculable");
  if (c.faltantes > 0) return indicador(c, "no_concluyente");
  if (provisional) return indicador(c, "provisional");
  if (veredicto === null) return indicador(c, "sin_meta");
  return indicador(c, veredicto ? "cumple" : "no_cumple");
}

function evaluarGlobal(
  negocios: readonly Indicador[],
  provisional: boolean,
  veredicto: (global: Conteo) => boolean | null,
): Indicador {
  const total = sumar(negocios);
  if (total.denominador === 0) return indicador(total, "no_calculable");
  // Un negocio sin jornadas elegibles deja el global sin conclusión.
  if (negocios.some((n) => n.denominador === 0)) return indicador(total, "no_concluyente");
  return evaluar(total, provisional, veredicto(total));
}

export type Indicadores = { principal: Indicador; carga: Indicador; diagnostico: Indicador };

export type ResultadoNegocio = Indicadores & { negocio: string; ventana: Ventana | null };

export type EvaluacionJornada = {
  situacion: Situacion;
  uso: Uso;
  carga: Carga;
  navegacion: Condicion;
};

export type Calculo = {
  global: Indicadores;
  negocios: ResultadoNegocio[];
  jornadas: Map<string, EvaluacionJornada>;
};

export function calcular(jornadas: readonly JornadaPiloto[], hoy: string): Calculo {
  const evaluaciones = new Map<string, EvaluacionJornada>();
  let provisional = false;

  const negocios = NEGOCIOS_DEL_PILOTO.map((negocio): ResultadoNegocio => {
    const propias = jornadas.filter((j) => j.negocio === negocio);
    const { ventana, elegidas, situaciones } = seleccionar(propias, hoy);
    for (const j of propias) {
      evaluaciones.set(j.id, {
        situacion: situaciones.get(j.id)!,
        uso: evaluarUso(j),
        carga: evaluarCarga(j.observacion),
        navegacion: evaluarNavegacion(j.observacion),
      });
    }

    const parcial = Boolean(ventana?.abierta) && elegidas.length < JORNADAS_POR_NEGOCIO;
    provisional ||= parcial;
    const de = elegidas.map((j) => evaluaciones.get(j.id)!);
    const principal = contar(
      de.map(({ uso }) =>
        uso.resultado === "completo" ? "si" : uso.resultado === "faltante" ? "falta" : "no",
      ),
    );
    const carga = contar(
      de.map(({ carga: c }) =>
        c.resultado === "cumple" ? "si" : c.resultado === "falta" ? "falta" : "no",
      ),
    );

    return {
      negocio,
      ventana,
      principal: evaluar(principal, parcial, alcanza(principal)),
      carga: evaluar(carga, parcial, null), // la meta se juzga en el global
      diagnostico: evaluar(contar(de.map((e) => e.navegacion)), parcial, null),
    };
  });

  return {
    negocios,
    jornadas: evaluaciones,
    global: {
      // La meta principal pide el global y cada negocio.
      principal: evaluarGlobal(
        negocios.map((n) => n.principal),
        provisional,
        (total) => alcanza(total) && negocios.every((n) => alcanza(n.principal)),
      ),
      carga: evaluarGlobal(negocios.map((n) => n.carga), provisional, alcanza),
      diagnostico: evaluarGlobal(negocios.map((n) => n.diagnostico), provisional, () => null),
    },
  };
}

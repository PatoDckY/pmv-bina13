// Sin "server-only": drizzle-kit carga este archivo fuera de Next.js.
// La protección está en client.ts y en las reglas de ESLint.
// Los imports son relativos para que drizzle-kit los resuelva sin alias.
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { ROLES } from "../../features/acceso/model/rol";
import { CODIGOS_NEGOCIO } from "../../features/jornadas/model/negocio";
import { ORIGENES } from "../../features/jornadas/model/origen";
import { TIPOS_AYUDA } from "../../features/observaciones/model/ayuda";
import { ESTADOS_PEDIDO } from "../../features/pedidos/model/estado-pedido";
import { RESPONSABLES } from "../../features/seguimientos/model/responsable";

export const codigoNegocioEnum = pgEnum("codigo_negocio", CODIGOS_NEGOCIO);
export const rolEnum = pgEnum("rol", ROLES);
export const origenEnum = pgEnum("origen", ORIGENES);
export const estadoPedidoEnum = pgEnum("estado_pedido", ESTADOS_PEDIDO);
export const responsableEnum = pgEnum("responsable", RESPONSABLES);
export const tipoAyudaEnum = pgEnum("tipo_ayuda", TIPOS_AYUDA);

// Todas las horas se guardan con zona; se muestran en America/Mexico_City.
const momento = (nombre: string) => timestamp(nombre, { withTimezone: true });

export const negocios = pgTable("negocios", {
  id: uuid("id").primaryKey().defaultRandom(),
  codigo: codigoNegocioEnum("codigo").notNull().unique(),
  esDemo: boolean("es_demo").notNull().default(false),
});

export const accesos = pgTable(
  "accesos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    negocioId: uuid("negocio_id").references(() => negocios.id),
    rol: rolEnum("rol").notNull(),
    // Código generado (neg-a-01, equipo-01): nunca nombres ni teléfonos.
    usuario: text("usuario").notNull(),
    // Resultado de scrypt; la contraseña nunca se guarda.
    hashClave: text("hash_clave").notNull(),
    activo: boolean("activo").notNull().default(true),
    // Al aumentar, las sesiones abiertas dejan de ser válidas.
    versionSesion: integer("version_sesion").notNull().default(1),
    intentosFallidos: integer("intentos_fallidos").notNull().default(0),
    bloqueadoHasta: momento("bloqueado_hasta"),
  },
  (t) => [
    unique("accesos_usuario_unico").on(t.usuario),
    // Solo minúsculas, números y guion: excluye espacios y caracteres invisibles.
    check("accesos_usuario_valido", sql`${t.usuario} ~ '^[a-z0-9-]{3,32}$'`),
    check("accesos_hash_clave_valido", sql`${t.hashClave} LIKE 'scrypt$%'`),
    check(
      "accesos_negocio_segun_rol",
      sql`(${t.rol} = 'encargado') = (${t.negocioId} IS NOT NULL)`,
    ),
    check("accesos_version_sesion_positiva", sql`${t.versionSesion} >= 1`),
    check("accesos_intentos_no_negativos", sql`${t.intentosFallidos} >= 0`),
  ],
);

export const jornadas = pgTable(
  "jornadas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    negocioId: uuid("negocio_id")
      .notNull()
      .references(() => negocios.id),
    fecha: date("fecha").notNull(),
    origen: origenEnum("origen").notNull(),
    elegible: boolean("elegible").notNull(),
    motivo: text("motivo"),
    elegibilidadRegistradaEn: momento("elegibilidad_registrada_en").notNull().defaultNow(),
    versionApp: text("version_app").notNull(),
    preparadaEn: momento("preparada_en"),
    actualizadaEn: momento("actualizada_en"),
  },
  (t) => [
    unique("jornadas_negocio_fecha_origen").on(t.negocioId, t.fecha, t.origen),
    // Sin motivo solo si es elegible; si hay motivo, con una letra o un número.
    check(
      "jornadas_motivo_valido",
      sql`(${t.motivo} IS NULL AND ${t.elegible}) OR (${t.motivo} IS NOT NULL AND ${t.motivo} ~ '[[:alnum:]]')`,
    ),
  ],
);

// La elegibilidad original no se reescribe (lo impide un disparador, ver
// drizzle/0001_*.sql). Cada corrección se anota aquí y no se edita ni se borra.
// Los disparadores viven en las migraciones 0001, 0002, 0003, 0005, 0006, 0007 y 0009 de drizzle/.
export const correccionesElegibilidad = pgTable(
  "correcciones_elegibilidad",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jornadaId: uuid("jornada_id")
      .notNull()
      .references(() => jornadas.id),
    elegibleCorregido: boolean("elegible_corregido").notNull(),
    motivo: text("motivo").notNull(),
    creadoEn: momento("creado_en").notNull().defaultNow(),
  },
  (t) => [
    index("correcciones_elegibilidad_jornada_idx").on(t.jornadaId),
    check("correcciones_elegibilidad_motivo_no_vacio", sql`${t.motivo} ~ '[[:alnum:]]'`),
  ],
);

export const pedidos = pgTable(
  "pedidos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jornadaId: uuid("jornada_id")
      .notNull()
      .references(() => jornadas.id),
    folio: text("folio").notNull(),
    // Nulo = dato faltante; se explica en nota_faltante.
    cantidad: integer("cantidad"),
    estado: estadoPedidoEnum("estado"),
    notaFaltante: text("nota_faltante"),
    actualizadoEn: momento("actualizado_en"),
  },
  (t) => [
    unique("pedidos_folio_por_jornada").on(t.jornadaId, t.folio),
    check("pedidos_cantidad_positiva", sql`${t.cantidad} > 0`),
    check("pedidos_folio_valido", sql`${t.folio} ~ '^[A-Z0-9-]{1,20}$'`),
    check("pedidos_nota_valida", sql`${t.notaFaltante} ~ '[[:alnum:]]'`),
    check(
      "pedidos_nota_si_falta_dato",
      sql`(${t.cantidad} IS NOT NULL AND ${t.estado} IS NOT NULL AND ${t.actualizadoEn} IS NOT NULL) OR ${t.notaFaltante} IS NOT NULL`,
    ),
  ],
);

export const seguimientos = pgTable(
  "seguimientos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pedidoId: uuid("pedido_id")
      .notNull()
      .references(() => pedidos.id),
    // Texto libre: la interfaz debe avisar que no se escriban datos personales.
    accion: text("accion").notNull(),
    responsable: responsableEnum("responsable").notNull(),
    // Estado que tenía el pedido al registrar; lo escribe un disparador.
    estadoPedido: estadoPedidoEnum("estado_pedido").notNull(),
    creadoEn: momento("creado_en").notNull().defaultNow(),
  },
  (t) => [
    index("seguimientos_pedido_idx").on(t.pedidoId),
    check(
      "seguimientos_accion_valida",
      sql`${t.accion} ~ '[[:alnum:]]' AND char_length(${t.accion}) <= 300`,
    ),
    check("seguimientos_estado_abierto", sql`${t.estadoPedido} IN ('pendiente', 'sin_confirmar')`),
  ],
);

// Datos del formato X01, iguales en la observación y en sus correcciones. Todos
// admiten nulo: nulo no es cero ni "no".
const columnasX01 = () => ({
  consulta: boolean("consulta"),
  folio: boolean("folio"),
  ayuda: tipoAyudaEnum("ayuda"),
  pasoAyuda: text("paso_ayuda"),
  minutosPreparacion: integer("minutos_preparacion"),
  minutosCorreccion: integer("minutos_correccion"),
  minutosPermisos: integer("minutos_permisos"),
  fallaAcceso: boolean("falla_acceso"),
  incidente: text("incidente"),
  explicacion: text("explicacion"),
});

type ColumnasX01 = Record<keyof ReturnType<typeof columnasX01>, AnyPgColumn>;

// Texto vacío (nulo) o con una letra o número y hasta 300 caracteres.
const textoValido = (columna: AnyPgColumn) =>
  sql`${columna} ~ '[[:alnum:]]' AND char_length(${columna}) <= 300`;

const reglasX01 = (tabla: string, t: ColumnasX01) => [
  check(
    `${tabla}_minutos_en_rango`,
    sql`${t.minutosPreparacion} BETWEEN 0 AND 1440 AND ${t.minutosCorreccion} BETWEEN 0 AND 1440 AND ${t.minutosPermisos} BETWEEN 0 AND 1440`,
  ),
  check(`${tabla}_paso_valido`, textoValido(t.pasoAyuda)),
  check(`${tabla}_incidente_valido`, textoValido(t.incidente)),
  check(`${tabla}_explicacion_valida`, textoValido(t.explicacion)),
  // El paso solo se anota cuando hubo ayuda.
  check(
    `${tabla}_paso_solo_con_ayuda`,
    sql`${t.pasoAyuda} IS NULL OR (${t.ayuda} IS NOT NULL AND ${t.ayuda} <> 'ninguna')`,
  ),
];

// Observación diaria. Es borrador hasta revisarla; después no cambia. Los
// disparadores de 0007 ponen las horas y protegen lo guardado.
export const observaciones = pgTable(
  "observaciones",
  {
    jornadaId: uuid("jornada_id")
      .primaryKey()
      .references(() => jornadas.id),
    ...columnasX01(),
    revisadaEn: momento("revisada_en"),
    // Versión guardada: evita pisar lo que otra persona acaba de guardar.
    actualizadaEn: momento("actualizada_en").notNull().defaultNow(),
  },
  (t) => [
    ...reglasX01("observaciones", t),
    // Revisar con datos faltantes exige explicarlos.
    check(
      "observaciones_revision_explicada",
      sql`${t.revisadaEn} IS NULL OR ${t.explicacion} IS NOT NULL OR (${t.consulta} IS NOT NULL AND ${t.folio} IS NOT NULL AND ${t.ayuda} IS NOT NULL AND ${t.minutosPreparacion} IS NOT NULL AND ${t.minutosCorreccion} IS NOT NULL AND ${t.minutosPermisos} IS NOT NULL AND ${t.fallaAcceso} IS NOT NULL)`,
    ),
  ],
);

// Cada corrección guarda todos los datos como debieron quedar. El original no
// cambia y las correcciones no se editan ni se borran.
export const correccionesObservacion = pgTable(
  "correcciones_observacion",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jornadaId: uuid("jornada_id")
      .notNull()
      .references(() => observaciones.jornadaId),
    numero: integer("numero").notNull(),
    ...columnasX01(),
    motivo: text("motivo").notNull(),
    creadoEn: momento("creado_en").notNull().defaultNow(),
  },
  (t) => [
    // También impide que dos personas corrijan a la vez la misma versión.
    unique("correcciones_observacion_numero").on(t.jornadaId, t.numero),
    check("correcciones_observacion_numero_positivo", sql`${t.numero} >= 1`),
    check("correcciones_observacion_motivo_valido", textoValido(t.motivo)),
    ...reglasX01("correcciones_observacion", t),
    // Como al revisar: una corrección con datos faltantes exige explicarlos (0008).
    check(
      "correcciones_observacion_explicada",
      sql`${t.explicacion} IS NOT NULL OR (${t.consulta} IS NOT NULL AND ${t.folio} IS NOT NULL AND ${t.ayuda} IS NOT NULL AND ${t.minutosPreparacion} IS NOT NULL AND ${t.minutosCorreccion} IS NOT NULL AND ${t.minutosPermisos} IS NOT NULL AND ${t.fallaAcceso} IS NOT NULL)`,
    ),
  ],
);

// Jornada piloto registrada por error: sale del cálculo sin borrarse. Los
// disparadores de 0009 solo admiten piloto e impiden cambiar o borrar la fila.
export const exclusionesJornada = pgTable(
  "exclusiones_jornada",
  {
    jornadaId: uuid("jornada_id")
      .primaryKey()
      .references(() => jornadas.id),
    motivo: text("motivo").notNull(),
    creadoEn: momento("creado_en").notNull().defaultNow(),
  },
  (t) => [check("exclusiones_jornada_motivo_valido", textoValido(t.motivo))],
);

export const eventos = pgTable(
  "eventos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jornadaId: uuid("jornada_id")
      .notNull()
      .references(() => jornadas.id),
    tipo: text("tipo").notNull(),
    creadoEn: momento("creado_en").notNull().defaultNow(),
    versionApp: text("version_app").notNull(),
  },
  (t) => [
    index("eventos_jornada_idx").on(t.jornadaId),
    // La primera consulta se registra una sola vez por jornada.
    uniqueIndex("eventos_primera_consulta")
      .on(t.jornadaId)
      .where(sql`tipo = 'vista_consultada'`),
  ],
);

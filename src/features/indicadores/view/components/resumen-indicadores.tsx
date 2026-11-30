import type { EstadoIndicador, Indicador } from "../../model/calculo";
import { ETIQUETAS_ESTADO_INDICADOR, type ReporteIndicadores } from "../../model/vista";

const COLOR: Record<EstadoIndicador, string> = {
  cumple: "text-activo",
  no_cumple: "text-peligro",
  no_concluyente: "text-atencion",
  provisional: "text-atencion",
  no_calculable: "text-atencion",
  sin_meta: "",
};

type PropsCifra = { de: Indicador; unidad: string; sinMeta?: string; grande: boolean };

// Siempre numerador y denominador; el porcentaje solo si hay resultado.
function Cifra({ de, unidad, sinMeta, grande }: PropsCifra) {
  return (
    <div className="min-w-0">
      {de.denominador === 0 ? (
        <p className="text-lg font-extrabold">Sin jornadas elegibles</p>
      ) : (
        <p>
          <strong
            className={`block leading-tight font-extrabold ${grande ? "text-[2.5rem]" : "text-[1.75rem]"}`}
          >
            {`${de.numerador} de ${de.denominador}`}
          </strong>{" "}
          {unidad}
          {de.porcentaje !== null && (
            <>
              {" "}
              <span className="whitespace-nowrap">({de.porcentaje} %)</span>
            </>
          )}
        </p>
      )}
      {de.faltantes > 0 && <p className="apoyo">Con dato faltante: {de.faltantes}.</p>}
      <p className={`font-extrabold ${COLOR[de.estado]}`}>
        {de.estado === "sin_meta" && sinMeta ? sinMeta : ETIQUETAS_ESTADO_INDICADOR[de.estado]}
      </p>
    </div>
  );
}

const INDICADORES = [
  {
    clave: "principal",
    titulo: "Indicador principal: uso completo",
    meta: "Meta: 80 % o más en el global y en cada negocio.",
    unidad: "completas",
    sinMeta: undefined,
  },
  {
    clave: "carga",
    titulo: "Protección de carga",
    meta: "Meta: 20 minutos-persona o menos en al menos el 80 % de las jornadas. Se juzga en el global.",
    unidad: "dentro de 20 minutos",
    sinMeta: "Se juzga en el global",
  },
  {
    clave: "diagnostico",
    titulo: "Diagnóstico: ayuda de navegación",
    meta: "Sin meta. Una decisión dictada no cuenta como navegación.",
    unidad: "con ayuda de navegación",
    sinMeta: "Sin meta",
  },
] as const;

// Con poco ancho cada indicador se apila y cada cifra lleva el nombre de su columna.
// Los roles conservan la tabla para los lectores de pantalla al cambiar el display.
const FILA = "grid grid-cols-1 @lg:grid-cols-3 @3xl:table-row";
const CELDA = "border-linea block min-w-0 border-t px-4 py-3 text-left align-top @3xl:table-cell";

export function ResumenIndicadores({ reporte }: { reporte: ReporteIndicadores }) {
  const columnas = [
    { nombre: "Global", datos: reporte.global, esGlobal: true },
    ...reporte.negocios.map((n) => ({ nombre: n.negocio, datos: n, esGlobal: false })),
  ];

  return (
    <section aria-labelledby="resultados-titulo" className="@container flex flex-col gap-3">
      <h2 id="resultados-titulo" className="titulo-seccion">
        Resultados
      </h2>
      <div className="superficie overflow-hidden">
        <table role="table" className="block w-full @3xl:table @3xl:table-fixed">
          <thead role="rowgroup" className="sr-only @3xl:not-sr-only @3xl:table-header-group">
            <tr role="row" className="text-suave text-sm">
              <th role="columnheader" scope="col" className="px-4 py-3 text-left @3xl:w-[31%]">
                Indicador
              </th>
              {columnas.map((c) => (
                <th
                  key={c.nombre}
                  role="columnheader"
                  scope="col"
                  className={`px-4 py-3 text-left ${c.esGlobal ? "bg-seleccion" : "font-mono"}`}
                >
                  {c.nombre}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="block @3xl:table-row-group">
            {INDICADORES.map((i) => (
              <tr key={i.clave} role="row" className={FILA}>
                <th role="rowheader" scope="row" className={`${CELDA} font-normal @lg:col-span-3`}>
                  <span
                    className={`block font-extrabold ${i.clave === "principal" ? "text-xl" : "text-lg"}`}
                  >
                    {i.titulo}
                  </span>
                  <span className="apoyo">{i.meta}</span>
                </th>
                {columnas.map((c) => (
                  <td
                    key={c.nombre}
                    role="cell"
                    className={`${CELDA} ${c.esGlobal ? "bg-seleccion" : ""}`}
                  >
                    <span
                      className={`apoyo block font-semibold @3xl:hidden ${c.esGlobal ? "" : "font-mono"}`}
                    >
                      {c.nombre}
                    </span>
                    <Cifra
                      de={c.datos[i.clave]}
                      unidad={i.unidad}
                      sinMeta={c.esGlobal ? "Sin meta" : i.sinMeta}
                      grande={i.clave === "principal"}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

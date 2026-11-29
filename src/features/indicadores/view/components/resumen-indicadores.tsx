import type { EstadoIndicador, Indicador } from "../../model/calculo";
import { ETIQUETAS_ESTADO_INDICADOR, type ReporteIndicadores } from "../../model/vista";

const COLOR: Record<EstadoIndicador, string> = {
  cumple: "estado-activo",
  no_cumple: "estado-inactivo",
  no_concluyente: "estado-bloqueado",
  provisional: "estado-bloqueado",
  no_calculable: "estado-bloqueado",
  sin_meta: "",
};

// Siempre numerador y denominador; el porcentaje solo si hay resultado.
function Cifra({ de, unidad, sinMeta }: { de: Indicador; unidad: string; sinMeta?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-lg font-bold">
        {de.denominador === 0
          ? "Sin jornadas elegibles"
          : `${de.numerador} de ${de.denominador} ${unidad}`}
        {de.porcentaje !== null && ` (${de.porcentaje} %)`}
      </p>
      {de.faltantes > 0 && <p className="text-sm">Con dato faltante: {de.faltantes}.</p>}
      <p className={`estado ${COLOR[de.estado]}`}>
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

export function ResumenIndicadores({ reporte }: { reporte: ReporteIndicadores }) {
  return (
    <>
      {INDICADORES.map((i) => (
        <section key={i.clave} aria-labelledby={`${i.clave}-titulo`}>
          <h2 id={`${i.clave}-titulo`} className="text-xl font-bold">
            {i.titulo}
          </h2>
          <p className="mt-1 text-sm">{i.meta}</p>
          <dl className="superficie divide-linea mt-3 grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-4 py-3">
              <dt className="font-semibold">Global</dt>
              <dd>
                <Cifra de={reporte.global[i.clave]} unidad={i.unidad} sinMeta="Sin meta" />
              </dd>
            </div>
            {reporte.negocios.map((n) => (
              <div key={n.negocio} className="px-4 py-3">
                <dt className="font-mono font-semibold">{n.negocio}</dt>
                <dd>
                  <Cifra de={n[i.clave]} unidad={i.unidad} sinMeta={i.sinMeta} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </>
  );
}

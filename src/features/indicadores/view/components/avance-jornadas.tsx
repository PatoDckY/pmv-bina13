import { Garrafon } from "../../../../shared/ui/garrafon";
import {
  ETIQUETAS_LUGAR,
  lugaresDeNegocio,
  type EstadoLugar,
  type ReporteIndicadores,
} from "../../model/vista";

const VACIO = {
  cuerpo: "none",
  contorno: "var(--color-borde)",
  detalle: "var(--color-borde)",
  guion: "1 2",
};

// Cada estado cambia relleno y contorno; el nombre siempre va escrito debajo.
const DIBUJO: Record<EstadoLugar, React.ComponentProps<typeof Garrafon>> = {
  completo: {
    cuerpo: "var(--color-garrafon)",
    contorno: "var(--color-garrafon)",
    detalle: "var(--color-garrafon)",
  },
  incompleto: { cuerpo: "white", contorno: "var(--color-tinta)", detalle: "var(--color-tinta)" },
  faltante: {
    cuerpo: "#fbebd0",
    contorno: "var(--color-atencion)",
    detalle: "var(--color-atencion)",
    guion: "2 1.5",
  },
  por_registrar: VACIO,
  ventana_cerrada: VACIO,
};

export function AvanceJornadas({ reporte }: { reporte: ReporteIndicadores }) {
  return (
    <section aria-label="Avance de las jornadas" className="superficie divide-linea divide-y">
      {reporte.negocios.map((n) => (
        <div key={n.negocio} className="@container p-4 sm:p-6">
          <div className="grid items-center gap-4 @3xl:grid-cols-[15rem_minmax(0,1fr)] @3xl:gap-8">
            <div>
              <h2 className="font-mono text-[1.75rem] leading-tight font-bold">{n.negocio}</h2>
              <p className="text-suave">{n.ventanaTexto ?? "Todavía sin jornadas elegibles."}</p>
            </div>
            <ol className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">
              {lugaresDeNegocio(n, reporte.jornadas).map((lugar, i) => (
                <li key={i} className="flex min-w-0 flex-col items-center gap-1 text-center">
                  <Garrafon
                    className="h-[3.875rem] w-11"
                    franjas={false}
                    {...DIBUJO[lugar.estado]}
                  />
                  <strong className="text-sm font-extrabold">{ETIQUETAS_LUGAR[lugar.estado]}</strong>
                  {lugar.fechaTexto && <span className="apoyo">{lugar.fechaTexto}</span>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      ))}
    </section>
  );
}

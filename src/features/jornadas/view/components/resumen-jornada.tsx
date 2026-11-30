import Link from "next/link";

import { formatearFecha } from "../../../../shared/lib/fecha";
import type { ControlesNuevaJornada } from "../../model/formularios";
import type { NegocioOpcion } from "../../model/vista";
import { Elegibilidad } from "./estados";

// Se enfoca al aparecer; fuera del componente para que no se repita.
const enfocarAlAparecer = (nodo: HTMLElement | null) => nodo?.focus();

const siNo = (valor: boolean | null) => (valor ? "Sí" : "No");

type Props = { negocios: NegocioOpcion[]; controles: ControlesNuevaJornada };

export function ResumenJornada({ negocios, controles }: Props) {
  const { valores, elegible } = controles;
  const esPiloto = valores.origen === "piloto";
  const filas = [
    ["Negocio", negocios.find((n) => n.id === valores.negocioId)?.codigo],
    ["Fecha", formatearFecha(valores.fecha)],
    ["Origen", valores.origen],
    ["¿El negocio opera?", siNo(valores.opera)],
    ["¿Hay pedidos abiertos o sin confirmar?", siNo(valores.hayPendientes)],
    ["¿Está prevista una decisión de seguimiento?", siNo(valores.decisionPrevista)],
    ...(elegible ? [] : [["Motivo", valores.motivo.trim()]]),
  ];

  return (
    <section
      aria-labelledby="resumen-titulo"
      ref={enfocarAlAparecer}
      tabIndex={-1}
      className="superficie flex max-w-3xl flex-col gap-5 p-4 sm:p-6"
    >
      <div>
        <h2 id="resumen-titulo" className="titulo-seccion">
          Revisa antes de guardar
        </h2>
        <p className="text-suave mt-1">
          Después no se puede editar. La elegibilidad solo admite correcciones anotadas aparte.
        </p>
      </div>
      <dl className="divide-linea divide-y">
        {filas.map(([nombre, valor]) => (
          <div key={nombre} className="grid gap-1 py-2 sm:grid-cols-2">
            <dt className="text-suave">{nombre}</dt>
            <dd className="font-semibold wrap-anywhere">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="flex items-center gap-3 text-lg">
        Resultado: <Elegibilidad elegible={elegible === true} />
      </p>

      {esPiloto && (
        <label className="aviso-error flex items-start gap-3">
          <input
            type="checkbox"
            checked={controles.confirmaPiloto}
            onChange={(e) => controles.confirmarPiloto(e.target.checked)}
            className="mt-1 size-5"
          />
          Es una jornada piloto: cuenta en los resultados y no se puede borrar. Lo entiendo.
        </label>
      )}

      {controles.error && (
        <div role="alert" className="aviso-error">
          <p>{controles.error}</p>
          {controles.existenteId && (
            <Link href={`/equipo/jornadas/${controles.existenteId}`} className="text-peligro inline-flex min-h-11 items-center underline">
              Abrir la jornada existente
            </Link>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={controles.guardando || (esPiloto && !controles.confirmaPiloto)}
          onClick={controles.guardar}
          className="boton boton-primario boton-grande px-6"
        >
          {controles.guardando ? "Guardando…" : "Guardar jornada"}
        </button>
        <button
          type="button"
          disabled={controles.guardando}
          onClick={controles.volver}
          className="boton boton-secundario"
        >
          Volver a editar
        </button>
      </div>
    </section>
  );
}

import { AVISO_DATOS_PERSONALES } from "../../../../shared/lib/texto";
import { OpcionesSiNo } from "../../../../shared/ui/opciones-si-no";
import type { ControlesNuevaJornada } from "../../model/formularios";
import { ORIGENES, type Origen } from "../../model/origen";
import type { NegocioOpcion } from "../../model/vista";

type Props = { negocios: NegocioOpcion[]; hoy: string; controles: ControlesNuevaJornada };

export function FormularioJornada({ negocios, hoy, controles }: Props) {
  const { valores, cambiar } = controles;
  const esDemo = negocios.find((n) => n.id === valores.negocioId)?.esDemo;
  const esPiloto = valores.origen === "piloto";

  return (
    <form
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault();
        controles.revisar();
      }}
      className="superficie flex max-w-3xl flex-col gap-6 p-4 sm:p-6"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5 font-semibold">
          Negocio
          <select
            value={valores.negocioId}
            onChange={(e) => cambiar({ negocioId: e.target.value })}
            className="campo font-normal"
          >
            <option value="">Elige uno</option>
            {negocios.map((n) => (
              <option key={n.id} value={n.id}>
                {n.codigo}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">
          Origen
          <select
            value={valores.origen}
            onChange={(e) => cambiar({ origen: e.target.value as Origen | "" })}
            className="campo font-normal"
          >
            <option value="">Elige uno</option>
            {ORIGENES.map((origen) => (
              <option key={origen} value={origen} disabled={origen === "piloto" && esDemo}>
                {origen}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">
          Fecha
          <input
            type="date"
            max={hoy}
            value={valores.fecha}
            disabled={esPiloto}
            onChange={(e) => cambiar({ fecha: e.target.value })}
            className="campo font-normal"
          />
        </label>
      </div>
      {esPiloto && (
        <p className="aviso-atencion">Una jornada piloto solo puede ser de hoy y no se puede borrar.</p>
      )}

      <div className="flex flex-col gap-4">
        <OpcionesSiNo
          pregunta="¿El negocio opera?"
          nombre="opera"
          valor={valores.opera}
          elegir={(opera) => cambiar({ opera })}
        />
        <OpcionesSiNo
          pregunta="¿Hay algún pedido abierto o sin confirmar?"
          nombre="hayPendientes"
          valor={valores.hayPendientes}
          elegir={(hayPendientes) => cambiar({ hayPendientes })}
        />
        <OpcionesSiNo
          pregunta="¿Está prevista una decisión de seguimiento?"
          nombre="decisionPrevista"
          valor={valores.decisionPrevista}
          elegir={(decisionPrevista) => cambiar({ decisionPrevista })}
        />
      </div>

      {controles.elegible === false && (
        <label className="flex flex-col gap-1.5 font-semibold">
          Motivo por el que no es elegible
          <textarea
            value={valores.motivo}
            // Sin maxLength: recortaría lo pegado sin avisar.
            rows={3}
            onChange={(e) => cambiar({ motivo: e.target.value })}
            className="campo font-normal"
          />
          <span className="apoyo">{AVISO_DATOS_PERSONALES}</span>
        </label>
      )}

      {controles.error && (
        <p role="alert" className="aviso-error">
          {controles.error}
        </p>
      )}
      <button type="submit" className="boton boton-primario boton-grande self-start px-6">
        Revisar antes de guardar
      </button>
    </form>
  );
}

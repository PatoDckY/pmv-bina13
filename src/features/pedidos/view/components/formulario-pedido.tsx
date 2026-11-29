import { AVISO_DATOS_PERSONALES, LARGO_MAXIMO_TEXTO } from "../../../../shared/lib/texto";
import { ESTADOS_PEDIDO, type EstadoPedido } from "../../model/estado-pedido";
import type { ControlesPedidos } from "../../model/formularios";
import { ETIQUETAS_ESTADO } from "../../model/vista";

const enfocarAlAparecer = (nodo: HTMLElement | null) => nodo?.focus();

type Props = { preparada: boolean; controles: ControlesPedidos };

export function FormularioPedido({ preparada, controles }: Props) {
  const { valores, cambiar } = controles;
  const esNuevo = controles.editando === "nuevo";
  const folioFijo = preparada && !esNuevo;

  return (
    <form
      noValidate
      aria-label={esNuevo ? "Nuevo pedido" : `Editar pedido ${valores.folio}`}
      onSubmit={(evento) => {
        evento.preventDefault();
        controles.guardar();
      }}
      className="superficie border-garrafon flex flex-col gap-4 border-2 p-5"
    >
      <p className="text-sm">
        Deja vacío lo que no sepas: no escribas cero. {AVISO_DATOS_PERSONALES}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 font-semibold">
          Folio
          <input
            ref={folioFijo ? undefined : enfocarAlAparecer}
            value={valores.folio}
            disabled={folioFijo}
            // Sin maxLength: recortaría lo escrito sin avisar. El Model lo rechaza.
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => cambiar({ folio: e.target.value })}
            className="campo font-mono font-normal"
          />
          <span className="text-sm font-normal">
            {folioFijo
              ? "La jornada está preparada: el folio no cambia."
              : "Letras, números y guion. No uses teléfonos."}
          </span>
        </label>
        <label className="flex flex-col gap-1.5 self-start font-semibold">
          Cantidad
          <input
            ref={folioFijo ? enfocarAlAparecer : undefined}
            value={valores.cantidad}
            inputMode="numeric"
            autoComplete="off"
            onChange={(e) => cambiar({ cantidad: e.target.value })}
            className="campo font-normal"
          />
        </label>
        <label className="flex flex-col gap-1.5 self-start font-semibold">
          Estado
          <select
            value={valores.estado}
            onChange={(e) => cambiar({ estado: e.target.value as EstadoPedido | "" })}
            className="campo font-normal"
          >
            <option value="">Sin dato</option>
            {ESTADOS_PEDIDO.map((estado) => (
              <option key={estado} value={estado}>
                {ETIQUETAS_ESTADO[estado]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 self-start font-semibold">
          Hora de actualización
          <input
            type="datetime-local"
            value={valores.actualizado}
            onChange={(e) => cambiar({ actualizado: e.target.value })}
            className="campo font-normal"
          />
          <span className="text-sm font-normal">Hora de Ciudad de México.</span>
        </label>
      </div>
      {controles.pideNota && (
        <label className="flex flex-col gap-1.5 font-semibold">
          Nota: ¿por qué falta el dato?
          <textarea
            value={valores.nota}
            maxLength={LARGO_MAXIMO_TEXTO}
            rows={2}
            onChange={(e) => cambiar({ nota: e.target.value })}
            className="campo font-normal"
          />
        </label>
      )}
      {controles.error && (
        <p role="alert" className="aviso-error">
          {controles.error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={controles.guardando} className="boton boton-primario">
          {controles.guardando ? "Guardando…" : "Guardar pedido"}
        </button>
        <button type="button" onClick={controles.cancelar} className="boton boton-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}

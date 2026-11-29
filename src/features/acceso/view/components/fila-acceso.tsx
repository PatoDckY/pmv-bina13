import type { AccesoDePanel, ControlesPanel } from "../../model/panel";

function Estado({ acceso }: { acceso: AccesoDePanel }) {
  if (!acceso.activo) return <span className="estado estado-inactivo">Desactivado</span>;
  if (acceso.bloqueado) return <span className="estado estado-bloqueado">Bloqueado por intentos</span>;
  return <span className="estado estado-activo">Activo</span>;
}

export function FilaAcceso({ acceso, panel }: { acceso: AccesoDePanel; panel: ControlesPanel }) {
  const confirmando =
    panel.confirmacion?.accesoId === acceso.id ? panel.confirmacion.tipo : null;

  return (
    <li className="grid items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[11rem_13rem_1fr]">
      <span className="font-mono text-lg font-semibold">{acceso.usuario}</span>
      <span>
        <Estado acceso={acceso} />
      </span>

      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {acceso.esPropio ? (
          <span className="text-sm">Es tu acceso. Se cambia desde otro usuario o con el script.</span>
        ) : confirmando ? (
          <>
            <span className="text-sm font-semibold">
              {confirmando === "restablecer"
                ? "La contraseña actual dejará de servir y se cerrarán sus sesiones."
                : "No podrá entrar y se cerrarán sus sesiones."}
            </span>
            <button
              type="button"
              disabled={panel.ocupado || (confirmando === "restablecer" && panel.talonAbierto)}
              onClick={() =>
                confirmando === "restablecer"
                  ? panel.restablecer(acceso.id)
                  : panel.desactivar(acceso.id)
              }
              className={`boton ${confirmando === "desactivar" ? "boton-peligro" : "boton-primario"}`}
            >
              {confirmando === "restablecer" ? "Sí, restablecer" : "Sí, desactivar"}
            </button>
            <button type="button" onClick={panel.cancelar} className="boton boton-secundario">
              Cancelar
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={panel.ocupado || panel.talonAbierto}
              onClick={() => panel.pedirConfirmacion({ tipo: "restablecer", accesoId: acceso.id })}
              aria-label={`Restablecer contraseña de ${acceso.usuario}`}
              className="boton boton-secundario"
            >
              Restablecer contraseña
            </button>
            <button
              type="button"
              disabled={panel.ocupado}
              onClick={() =>
                acceso.activo
                  ? panel.pedirConfirmacion({ tipo: "desactivar", accesoId: acceso.id })
                  : panel.activar(acceso.id)
              }
              aria-label={`${acceso.activo ? "Desactivar" : "Activar"} ${acceso.usuario}`}
              className="boton boton-secundario"
            >
              {acceso.activo ? "Desactivar" : "Activar"}
            </button>
          </>
        )}
      </div>
    </li>
  );
}

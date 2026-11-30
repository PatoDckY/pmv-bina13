"use client";

import { useState } from "react";

import type { Credencial } from "../../model/panel";

// Fuera del componente para que sea siempre la misma función: así React la llama
// solo cuando el talón aparece, y no en cada actualización.
function enfocarAlAparecer(nodo: HTMLElement | null) {
  nodo?.focus();
}

// Talón recortable: la contraseña se ve solo mientras esté abierto.
export function TalonCredencial({
  credencial,
  sinAcceso,
  descartar,
}: {
  credencial: Credencial;
  sinAcceso: boolean;
  descartar: () => void;
}) {
  const [copiado, setCopiado] = useState<"si" | "error" | null>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(
        `Usuario: ${credencial.usuario}\nContraseña: ${credencial.clave}`,
      );
      setCopiado("si");
    } catch {
      setCopiado("error");
    }
  }

  return (
    <section
      aria-labelledby="talon-titulo"
      // Al aparecer recibe el foco y queda a la vista.
      ref={enfocarAlAparecer}
      tabIndex={-1}
      className="talon"
    >
      <div className="px-4 pt-5 pb-4 sm:px-6">
        <h2 id="talon-titulo" className="titulo-bloque break-all">
          Contraseña de <span className="font-mono">{credencial.usuario}</span>
        </h2>
        <p className="apoyo mt-1">
          Se muestra una sola vez. Anótala o cópiala antes de cerrar este talón. Mientras esté
          abierto no se pueden crear ni restablecer accesos.
        </p>
        {sinAcceso && (
          <p role="alert" className="aviso-error mt-3">
            Este acceso está desactivado: no podrá entrar hasta que lo actives.
          </p>
        )}
      </div>
      <div className="talon-corte px-4 pt-5 pb-5 sm:px-6">
        <p className="font-mono text-2xl font-bold break-all select-all sm:text-3xl">
          {credencial.clave}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={copiar} className="boton boton-primario">
            Copiar usuario y contraseña
          </button>
          <button type="button" onClick={descartar} className="boton boton-secundario">
            Ya la anoté
          </button>
          <p role="status" className="text-sm font-semibold">
            {copiado === "si" && "Copiado."}
            {copiado === "error" && "No se pudo copiar. Selecciónala y cópiala a mano."}
          </p>
        </div>
      </div>
    </section>
  );
}

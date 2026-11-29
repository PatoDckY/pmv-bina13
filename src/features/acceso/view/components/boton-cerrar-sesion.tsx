"use client";

import { useFormStatus } from "react-dom";

function Boton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="boton boton-encabezado">
      {pending ? "Cerrando…" : "Cerrar sesión"}
    </button>
  );
}

export function BotonCerrarSesion({ cerrar }: { cerrar: () => Promise<void> }) {
  return (
    <form action={cerrar}>
      <Boton />
    </form>
  );
}

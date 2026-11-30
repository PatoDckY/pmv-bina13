"use client"; // Los límites de error son componentes de cliente.

import { Encabezado } from "@/shared/ui/encabezado";

export default function ErrorDePagina({ retry }: { error: Error; retry: () => void }) {
  return (
    <>
      <Encabezado />
      <main className="mx-auto w-full max-w-[85rem] px-4 py-8 sm:p-8">
        <h1 className="titulo">No se pudo cargar la página</h1>
        <p className="text-suave mt-3">Revisa tu conexión e intenta de nuevo.</p>
        <button type="button" onClick={() => retry()} className="boton boton-primario mt-6">
          Intentar de nuevo
        </button>
      </main>
    </>
  );
}

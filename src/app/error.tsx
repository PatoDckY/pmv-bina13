"use client"; // Los límites de error son componentes de cliente.

export default function ErrorDePagina({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold">No se pudo cargar la página</h1>
      <p className="mt-2">Revisa tu conexión e intenta de nuevo.</p>
      <button type="button" onClick={() => retry()} className="boton boton-primario mt-5">
        Intentar de nuevo
      </button>
    </main>
  );
}

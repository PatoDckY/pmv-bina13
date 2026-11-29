export function InicioEncargado({ codigo }: { codigo: string }) {
  return (
    <section>
      <h1 className="text-2xl font-bold">Tu negocio</h1>
      <p className="mt-4 font-mono text-6xl font-bold sm:text-7xl">{codigo}</p>
      <p className="mt-6 max-w-prose">
        Aquí verás tus pedidos pendientes. Esa función todavía no está disponible.
      </p>
    </section>
  );
}

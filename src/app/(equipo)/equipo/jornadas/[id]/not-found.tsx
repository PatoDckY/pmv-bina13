import Link from "next/link";

export default function JornadaNoEncontrada() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold">Esa jornada no existe</h1>
      <Link href="/equipo/jornadas" className="boton boton-primario mt-5">
        Ver las jornadas
      </Link>
    </main>
  );
}

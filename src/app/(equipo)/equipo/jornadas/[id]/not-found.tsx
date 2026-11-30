import Link from "next/link";

export default function JornadaNoEncontrada() {
  return (
    <main className="w-full px-4 py-8 sm:p-8 lg:p-10">
      <h1 className="titulo">Esa jornada no existe</h1>
      <Link href="/equipo/jornadas" className="boton boton-primario mt-6">
        Ver las jornadas
      </Link>
    </main>
  );
}

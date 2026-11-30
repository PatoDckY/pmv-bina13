import Link from "next/link";

export type Seccion = { href: string; texto: string; actual: boolean };

export function Navegacion({ secciones }: { secciones: Seccion[] }) {
  return (
    <nav aria-label="Secciones" className="flex flex-wrap gap-1 lg:flex-col">
      {secciones.map((s) => (
        <Link
          key={s.href}
          href={s.href}
          aria-current={s.actual ? "page" : undefined}
          className="enlace-seccion"
        >
          {s.texto}
        </Link>
      ))}
    </nav>
  );
}

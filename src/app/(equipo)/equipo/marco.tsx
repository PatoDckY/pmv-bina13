// Composición común de las páginas del equipo (no es una ruta).
import type { ReactNode } from "react";

import { CerrarSesionScreen } from "@/features/acceso/view/cerrar-sesion.screen";
import { Cargando } from "@/shared/ui/cargando";
import { Marca } from "@/shared/ui/marca";
import { Navegacion } from "@/shared/ui/navegacion";

const CONTENIDO = "flex w-full min-w-0 flex-1 flex-col gap-7 px-4 py-6 sm:p-8 lg:p-10";

type Props = { usuario: string; seccion: "accesos" | "jornadas" | "indicadores"; children: ReactNode };

export function MarcoEquipo({ usuario, seccion, children }: Props) {
  return (
    // Menú lateral en escritorio; arriba en pantallas angostas.
    <div className="flex flex-1 flex-col lg:flex-row">
      <header className="barra lg:w-58 lg:shrink-0">
        <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 lg:sticky lg:top-0 lg:h-dvh lg:gap-8 lg:overflow-y-auto lg:py-6">
          <div className="lg:px-2">
            <Marca />
          </div>
          <Navegacion
            secciones={[
              { href: "/equipo", texto: "Accesos", actual: seccion === "accesos" },
              { href: "/equipo/jornadas", texto: "Jornadas", actual: seccion === "jornadas" },
              { href: "/equipo/indicadores", texto: "Indicadores", actual: seccion === "indicadores" },
            ]}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 lg:mt-auto lg:px-2">
            <span className="font-mono break-all">{usuario}</span>
            <CerrarSesionScreen />
          </div>
        </div>
      </header>
      <main className={CONTENIDO}>{children}</main>
    </div>
  );
}

export function CargandoEquipo() {
  return (
    <main className={CONTENIDO}>
      <Cargando />
    </main>
  );
}

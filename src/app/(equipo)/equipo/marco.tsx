// Composición común de las páginas del equipo (no es una ruta).
import type { ReactNode } from "react";

import { CerrarSesionScreen } from "@/features/acceso/view/cerrar-sesion.screen";
import { Encabezado } from "@/shared/ui/encabezado";
import { Navegacion } from "@/shared/ui/navegacion";

type Props = { usuario: string; seccion: "accesos" | "jornadas" | "indicadores"; children: ReactNode };

export function MarcoEquipo({ usuario, seccion, children }: Props) {
  return (
    <>
      <Encabezado
        usuario={usuario}
        navegacion={
          <Navegacion
            secciones={[
              { href: "/equipo", texto: "Accesos", actual: seccion === "accesos" },
              { href: "/equipo/jornadas", texto: "Jornadas", actual: seccion === "jornadas" },
              {
                href: "/equipo/indicadores",
                texto: "Indicadores",
                actual: seccion === "indicadores",
              },
            ]}
          />
        }
      >
        <CerrarSesionScreen />
      </Encabezado>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">{children}</main>
    </>
  );
}

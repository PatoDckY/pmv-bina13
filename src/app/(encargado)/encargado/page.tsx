import type { Metadata } from "next";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { CerrarSesionScreen } from "@/features/acceso/view/cerrar-sesion.screen";
import { obtenerVista } from "@/features/seguimientos/model/seguimiento.service";
import { EncargadoScreen } from "@/features/seguimientos/view/encargado.screen";
import { Cargando } from "@/shared/ui/cargando";
import { Encabezado } from "@/shared/ui/encabezado";

export const metadata: Metadata = { title: "Mi negocio · Seguimiento de pedidos" };

// El negocio sale de la sesión: esta ruta no recibe ningún parámetro.
async function Contenido() {
  const sesion = await exigirRol("encargado");
  const vista = await obtenerVista(sesion);

  return (
    <>
      <Encabezado usuario={sesion.usuario} amplio>
        <CerrarSesionScreen />
      </Encabezado>
      <main className="mx-auto w-full max-w-[85rem] px-4 py-6 sm:p-8">
        {/* key: al cambiar de jornada no se conserva lo escrito en la anterior. */}
        <EncargadoScreen key={vista.jornada?.id ?? "sin-jornada"} vista={vista} />
      </main>
    </>
  );
}

export default function PaginaEncargado() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-[85rem] px-4 sm:px-8"><Cargando /></main>}>
      <Contenido />
    </Suspense>
  );
}

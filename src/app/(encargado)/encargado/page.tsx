import type { Metadata } from "next";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { CerrarSesionScreen } from "@/features/acceso/view/cerrar-sesion.screen";
import { InicioEncargado } from "@/features/acceso/view/components/inicio-encargado";
import { Cargando } from "@/shared/ui/cargando";
import { Encabezado } from "@/shared/ui/encabezado";

export const metadata: Metadata = { title: "Mi negocio · Seguimiento de pedidos" };

// El negocio sale de la sesión: esta ruta no recibe ningún parámetro.
async function Contenido() {
  const sesion = await exigirRol("encargado");

  return (
    <>
      <Encabezado usuario={sesion.usuario}>
        <CerrarSesionScreen />
      </Encabezado>
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <InicioEncargado codigo={sesion.negocio.codigo} />
      </main>
    </>
  );
}

export default function PaginaEncargado() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-4xl px-4"><Cargando /></main>}>
      <Contenido />
    </Suspense>
  );
}

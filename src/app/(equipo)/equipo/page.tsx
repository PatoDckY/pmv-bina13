import type { Metadata } from "next";
import { Suspense } from "react";

import { obtenerPanel } from "@/features/acceso/model/acceso.service";
import { exigirRol } from "@/features/acceso/model/sesion.service";
import { PanelAccesosScreen } from "@/features/acceso/view/panel-accesos.screen";
import { Cargando } from "@/shared/ui/cargando";

import { MarcoEquipo } from "./marco";

export const metadata: Metadata = { title: "Accesos · Seguimiento de pedidos" };

async function Panel() {
  const sesion = await exigirRol("equipo");
  const grupos = await obtenerPanel(sesion);

  return (
    <MarcoEquipo usuario={sesion.usuario} seccion="accesos">
      <h1 className="text-3xl font-bold">Accesos</h1>
      <PanelAccesosScreen grupos={grupos} />
    </MarcoEquipo>
  );
}

export default function PaginaEquipo() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-4xl px-4"><Cargando /></main>}>
      <Panel />
    </Suspense>
  );
}

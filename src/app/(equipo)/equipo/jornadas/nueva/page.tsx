import type { Metadata } from "next";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { datosParaNuevaJornada } from "@/features/jornadas/model/jornada.service";
import { NuevaJornadaScreen } from "@/features/jornadas/view/nueva-jornada.screen";
import { Cargando } from "@/shared/ui/cargando";

import { MarcoEquipo } from "../../marco";

export const metadata: Metadata = { title: "Crear jornada · Seguimiento de pedidos" };

async function Contenido() {
  const sesion = await exigirRol("equipo");
  const { negocios, hoy } = await datosParaNuevaJornada(sesion);

  return (
    <MarcoEquipo usuario={sesion.usuario} seccion="jornadas">
      <h1 className="text-3xl font-bold">Crear jornada</h1>
      <NuevaJornadaScreen negocios={negocios} hoy={hoy} />
    </MarcoEquipo>
  );
}

export default function PaginaNuevaJornada() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-4xl px-4"><Cargando /></main>}>
      <Contenido />
    </Suspense>
  );
}

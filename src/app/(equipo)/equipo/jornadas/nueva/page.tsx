import type { Metadata } from "next";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { datosParaNuevaJornada } from "@/features/jornadas/model/jornada.service";
import { NuevaJornadaScreen } from "@/features/jornadas/view/nueva-jornada.screen";

import { CargandoEquipo, MarcoEquipo } from "../../marco";

export const metadata: Metadata = { title: "Crear jornada · Seguimiento de pedidos" };

async function Contenido() {
  const sesion = await exigirRol("equipo");
  const { negocios, hoy } = await datosParaNuevaJornada(sesion);

  return (
    <MarcoEquipo usuario={sesion.usuario} seccion="jornadas">
      <h1 className="titulo">Crear jornada</h1>
      <NuevaJornadaScreen negocios={negocios} hoy={hoy} />
    </MarcoEquipo>
  );
}

export default function PaginaNuevaJornada() {
  return (
    <Suspense fallback={<CargandoEquipo />}>
      <Contenido />
    </Suspense>
  );
}

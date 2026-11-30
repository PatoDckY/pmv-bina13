import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { obtenerReporte } from "@/features/indicadores/model/indicadores.service";
import { AvanceJornadas } from "@/features/indicadores/view/components/avance-jornadas";
import { JornadasDelPiloto } from "@/features/indicadores/view/components/jornadas-del-piloto";
import { ResumenIndicadores } from "@/features/indicadores/view/components/resumen-indicadores";

import { CargandoEquipo, MarcoEquipo } from "../marco";

export const metadata: Metadata = { title: "Indicadores · Seguimiento de pedidos" };

async function Contenido() {
  await connection(); // «hoy» se calcula en cada petición
  const sesion = await exigirRol("equipo");
  const reporte = await obtenerReporte(sesion);

  return (
    <MarcoEquipo usuario={sesion.usuario} seccion="indicadores">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="titulo">Indicadores</h1>
          <p className="text-suave mt-1">Solo jornadas piloto. Calculados hoy, {reporte.hoyTexto}.</p>
        </div>
        {/* <a> y no <Link>: es un archivo y no se debe precargar. */}
        <a href="/equipo/indicadores/csv" download className="boton boton-primario min-h-12 px-6 font-extrabold">
          Descargar CSV
        </a>
      </div>
      <AvanceJornadas reporte={reporte} />
      <ResumenIndicadores reporte={reporte} />
      <JornadasDelPiloto jornadas={reporte.jornadas} />
    </MarcoEquipo>
  );
}

export default function PaginaIndicadores() {
  return (
    <Suspense
      fallback={<CargandoEquipo />}
    >
      <Contenido />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { obtenerReporte } from "@/features/indicadores/model/indicadores.service";
import { JornadasDelPiloto } from "@/features/indicadores/view/components/jornadas-del-piloto";
import { ResumenIndicadores } from "@/features/indicadores/view/components/resumen-indicadores";
import { Cargando } from "@/shared/ui/cargando";

import { MarcoEquipo } from "../marco";

export const metadata: Metadata = { title: "Indicadores · Seguimiento de pedidos" };

async function Contenido() {
  await connection(); // «hoy» se calcula en cada petición
  const sesion = await exigirRol("equipo");
  const reporte = await obtenerReporte(sesion);

  return (
    <MarcoEquipo usuario={sesion.usuario} seccion="indicadores">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Indicadores</h1>
          <p className="mt-1">Solo jornadas piloto. Calculados hoy, {reporte.hoyTexto}.</p>
        </div>
        {/* <a> y no <Link>: es un archivo y no se debe precargar. */}
        <a href="/equipo/indicadores/csv" download className="boton boton-primario">
          Descargar CSV
        </a>
      </div>
      <dl className="superficie divide-linea divide-y">
        {reporte.negocios.map((n) => (
          <div key={n.negocio} className="flex flex-wrap gap-x-4 px-4 py-3">
            <dt className="font-mono font-semibold">{n.negocio}</dt>
            <dd>{n.ventanaTexto ?? "Todavía sin jornadas elegibles."}</dd>
          </div>
        ))}
      </dl>
      <ResumenIndicadores reporte={reporte} />
      <JornadasDelPiloto jornadas={reporte.jornadas} />
    </MarcoEquipo>
  );
}

export default function PaginaIndicadores() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-4xl px-4">
          <Cargando />
        </main>
      }
    >
      <Contenido />
    </Suspense>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { listarJornadas } from "@/features/jornadas/model/jornada.service";
import { ListaJornadas } from "@/features/jornadas/view/components/lista-jornadas";

import { CargandoEquipo, MarcoEquipo } from "../marco";

export const metadata: Metadata = { title: "Jornadas · Seguimiento de pedidos" };

async function Contenido() {
  const sesion = await exigirRol("equipo");
  const jornadas = await listarJornadas(sesion);

  return (
    <MarcoEquipo usuario={sesion.usuario} seccion="jornadas">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="titulo">Jornadas</h1>
        <Link href="/equipo/jornadas/nueva" className="boton boton-primario min-h-12 px-6 font-extrabold">
          Crear jornada
        </Link>
      </div>
      <ListaJornadas jornadas={jornadas} />
    </MarcoEquipo>
  );
}

export default function PaginaJornadas() {
  return (
    <Suspense fallback={<CargandoEquipo />}>
      <Contenido />
    </Suspense>
  );
}

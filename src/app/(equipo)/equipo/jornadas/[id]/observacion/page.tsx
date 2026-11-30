import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { obtenerJornada } from "@/features/jornadas/model/jornada.service";
import { obtenerObservacion } from "@/features/observaciones/model/observacion.service";
import { ObservacionScreen } from "@/features/observaciones/view/observacion.screen";
import { revisionDeJornada } from "@/features/seguimientos/model/seguimiento.service";
import { RevisionDelEquipo } from "@/features/seguimientos/view/components/revision-equipo";

import { CargandoEquipo, MarcoEquipo } from "../../../marco";

export const metadata: Metadata = { title: "Observación diaria · Seguimiento de pedidos" };

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const sesion = await exigirRol("equipo");
  const { id } = await params;
  const jornada = await obtenerJornada(sesion, id);
  if (!jornada) notFound();

  const encabezado = (
    <>
      <div className="flex flex-col items-start gap-1">
        <Link href={`/equipo/jornadas/${jornada.id}`} className="enlace">
          Volver a la jornada
        </Link>
        <h1 className="titulo">Observación diaria</h1>
        <p className="text-suave">
          <span className="font-mono">{jornada.negocio}</span>, {jornada.fechaTexto}. Origen:{" "}
          {jornada.origen}. Solo la ve el equipo.
        </p>
      </div>
    </>
  );

  if (!jornada.preparada) {
    return (
      <MarcoEquipo usuario={sesion.usuario} seccion="jornadas">
        {encabezado}
        <p className="superficie px-5 py-4">
          La observación se registra cuando la jornada esté preparada.
        </p>
      </MarcoEquipo>
    );
  }

  const [observacion, revision] = await Promise.all([
    obtenerObservacion(sesion, jornada.id),
    revisionDeJornada(sesion, jornada.id),
  ]);

  return (
    <MarcoEquipo usuario={sesion.usuario} seccion="jornadas">
      {encabezado}
      <div className="@container">
        <div className="grid items-start gap-6 @[52rem]:grid-cols-[minmax(0,1fr)_19rem]">
          {/* Con poco ancho va arriba; en escritorio acompaña al formulario. */}
          <aside className="border-borde min-w-0 rounded-lg border border-dashed p-4 @[52rem]:sticky @[52rem]:top-4 @[52rem]:order-last @[52rem]:max-h-[calc(100dvh-2rem)] @[52rem]:overflow-y-auto">
            <RevisionDelEquipo revision={revision} />
            <p className="apoyo mt-3">
              Registrado por el sistema, solo para consulta. No llena la observación.
            </p>
          </aside>
          <div className="min-w-0">
            {/* key: al cambiar de jornada no se conserva lo escrito en la anterior. */}
            <ObservacionScreen key={jornada.id} jornadaId={jornada.id} observacion={observacion} />
          </div>
        </div>
      </div>
    </MarcoEquipo>
  );
}

export default function PaginaObservacion({
  params,
}: PageProps<"/equipo/jornadas/[id]/observacion">) {
  return (
    <Suspense
      fallback={<CargandoEquipo />}
    >
      <Contenido params={params} />
    </Suspense>
  );
}

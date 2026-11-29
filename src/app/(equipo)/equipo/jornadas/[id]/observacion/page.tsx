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
import { Cargando } from "@/shared/ui/cargando";

import { MarcoEquipo } from "../../../marco";

export const metadata: Metadata = { title: "Observación diaria · Seguimiento de pedidos" };

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const sesion = await exigirRol("equipo");
  const { id } = await params;
  const jornada = await obtenerJornada(sesion, id);
  if (!jornada) notFound();

  const encabezado = (
    <>
      <Link
        href={`/equipo/jornadas/${jornada.id}`}
        className="text-garrafon-oscuro self-start font-semibold underline"
      >
        Volver a la jornada
      </Link>
      <div>
        <h1 className="text-3xl font-bold">Observación diaria</h1>
        <p className="mt-1">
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
        <p className="superficie px-4 py-4">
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
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
        {/* En celular va arriba; en escritorio acompaña al formulario. */}
        <aside className="min-w-0 md:sticky md:top-4 md:order-last md:max-h-[calc(100vh-2rem)] md:overflow-y-auto">
          <RevisionDelEquipo revision={revision} />
          <p className="mt-2 text-sm">
            Registrado por el sistema, solo para consulta. No llena la observación.
          </p>
        </aside>
        <div className="min-w-0">
          {/* key: al cambiar de jornada no se conserva lo escrito en la anterior. */}
          <ObservacionScreen key={jornada.id} jornadaId={jornada.id} observacion={observacion} />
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
      fallback={
        <main className="mx-auto w-full max-w-4xl px-4">
          <Cargando />
        </main>
      }
    >
      <Contenido params={params} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { exigirRol } from "@/features/acceso/model/sesion.service";
import { obtenerJornada } from "@/features/jornadas/model/jornada.service";
import { FichaJornada } from "@/features/jornadas/view/components/ficha-jornada";
import { CorreccionesScreen } from "@/features/jornadas/view/correcciones.screen";
import { ExclusionScreen } from "@/features/jornadas/view/exclusion.screen";
import { PrepararScreen } from "@/features/jornadas/view/preparar.screen";
import { listarPedidos } from "@/features/pedidos/model/pedido.service";
import { avisoSinPendientes } from "@/features/pedidos/model/reglas";
import { PedidosScreen } from "@/features/pedidos/view/pedidos.screen";
import { revisionDeJornada } from "@/features/seguimientos/model/seguimiento.service";
import { RevisionDelEquipo } from "@/features/seguimientos/view/components/revision-equipo";
import { Cargando } from "@/shared/ui/cargando";

import { MarcoEquipo } from "../../marco";

export const metadata: Metadata = { title: "Jornada · Seguimiento de pedidos" };

async function Contenido({ params }: Pick<PageProps<"/equipo/jornadas/[id]">, "params">) {
  const sesion = await exigirRol("equipo");
  const { id } = await params;
  const jornada = await obtenerJornada(sesion, id);
  if (!jornada) notFound();

  const pedidos = await listarPedidos(sesion, jornada.id);
  const aviso = avisoSinPendientes(jornada.elegible, pedidos);
  const revision = await revisionDeJornada(sesion, jornada.id);

  return (
    <MarcoEquipo usuario={sesion.usuario} seccion="jornadas">
      <h1 className="text-3xl font-bold">
        <span className="font-mono">{jornada.negocio}</span>, {jornada.fechaTexto}
      </h1>
      <FichaJornada jornada={jornada} />
      {jornada.preparada && aviso && <p className="aviso-atencion">{aviso}</p>}
      {/* key: al cambiar de jornada no se conserva lo escrito en la anterior. */}
      <PedidosScreen
        key={`pedidos-${jornada.id}`}
        jornadaId={jornada.id}
        preparada={jornada.preparada}
        pedidos={pedidos}
      />
      {!jornada.preparada && (
        <PrepararScreen key={`preparar-${jornada.id}`} jornadaId={jornada.id} aviso={aviso} />
      )}
      {jornada.preparada && <RevisionDelEquipo revision={revision} />}
      {jornada.preparada && (
        <Link
          href={`/equipo/jornadas/${jornada.id}/observacion`}
          className="boton boton-primario self-start"
        >
          Registrar la observación diaria
        </Link>
      )}
      <CorreccionesScreen
        key={`correcciones-${jornada.id}`}
        jornadaId={jornada.id}
        historial={jornada.correcciones}
      />
      {jornada.origen === "piloto" && (
        <ExclusionScreen
          key={`exclusion-${jornada.id}`}
          jornadaId={jornada.id}
          exclusion={jornada.exclusion}
        />
      )}
    </MarcoEquipo>
  );
}

export default function PaginaJornada({ params }: PageProps<"/equipo/jornadas/[id]">) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-4xl px-4"><Cargando /></main>}>
      <Contenido params={params} />
    </Suspense>
  );
}

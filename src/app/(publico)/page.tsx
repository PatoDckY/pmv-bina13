import { redirect } from "next/navigation";
import { Suspense } from "react";

import { rutaInicio } from "@/features/acceso/model/sesion";
import { obtenerSesion } from "@/features/acceso/model/sesion.service";
import { InicioSesionScreen } from "@/features/acceso/view/inicio-sesion.screen";
import { Cargando } from "@/shared/ui/cargando";
import { Encabezado } from "@/shared/ui/encabezado";

async function Entrada() {
  const sesion = await obtenerSesion();
  if (sesion) redirect(rutaInicio(sesion.rol));
  return <InicioSesionScreen />;
}

export default function Inicio() {
  return (
    <>
      <Encabezado />
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <div className="superficie max-w-md p-6">
          <h1 className="text-2xl font-bold">Inicia sesión</h1>
          <p className="mt-1 mb-6">Usa el usuario y la contraseña que te entregó el equipo.</p>
          <Suspense fallback={<Cargando />}>
            <Entrada />
          </Suspense>
        </div>
      </main>
    </>
  );
}

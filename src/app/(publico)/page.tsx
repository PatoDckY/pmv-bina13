import { redirect } from "next/navigation";
import { Suspense } from "react";

import { rutaInicio } from "@/features/acceso/model/sesion";
import { obtenerSesion } from "@/features/acceso/model/sesion.service";
import { InicioSesionScreen } from "@/features/acceso/view/inicio-sesion.screen";
import { Cargando } from "@/shared/ui/cargando";
import { Garrafon } from "@/shared/ui/garrafon";

// De más intenso a más claro.
const HILERA = ["#1257b5", "#2e7cd1", "#4d9be0", "#8cc2ec", "#bfddf6"];

async function Entrada() {
  const sesion = await obtenerSesion();
  if (sesion) redirect(rutaInicio(sesion.rol));
  return <InicioSesionScreen />;
}

export default function Inicio() {
  return (
    <div className="flex flex-1 flex-col bg-white lg:flex-row">
      <header className="barra flex flex-col justify-between gap-8 overflow-hidden px-4pt-8 sm:px-10 lg:flex-1 lg:gap-12 lg:px-16 lg:pt-16">
        <p className="max-w-[9em] text-4xl leading-[1.05] font-extrabold sm:text-5xl lg:text-[4rem]">
          Seguimiento de pedidos
        </p>
        <div className="flex max-w-[38.75rem] items-end gap-[4%]">
          {HILERA.map((color) => (
            <Garrafon
              key={color}
              // El margen negativo apoya cada garrafón en el borde de la franja.
              className="mb-[-0.7%] h-auto min-w-0 flex-1"
              cuerpo={color}
              contorno={color}
              detalle="white"
            />
          ))}
        </div>
      </header>
      <main className="flex flex-col justify-center px-4 py-10 sm:px-10 lg:flex-1 lg:p-16">
        <div className="flex w-full max-w-[25rem] flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-4xl leading-tight font-extrabold">Inicia sesión</h1>
            <p className="text-suave">Usa el usuario y la contraseña que te entregó el equipo.</p>
          </div>
          <Suspense fallback={<Cargando />}>
            <Entrada />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

import type { ReactNode } from "react";

import { Garrafon } from "./garrafon";

type Props = {
  usuario?: string;
  navegacion?: ReactNode;
  amplio?: boolean; // para páginas con dos columnas
  children?: ReactNode;
};

export function Encabezado({ usuario, navegacion, amplio, children }: Props) {
  return (
    <header className="barra">
      <div
        className={`mx-auto flex min-h-17 w-full flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8 ${amplio ? "max-w-[85rem]" : "max-w-4xl"}`}
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="flex items-center gap-3 text-lg font-extrabold">
            <Garrafon
              className="h-[1.875rem] w-[1.375rem] shrink-0"
              cuerpo="#4d9be0"
              contorno="white"
              detalle="white"
            />
            Seguimiento de pedidos
          </p>
          {navegacion}
        </div>
        {usuario && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="font-mono break-all">{usuario}</span>
            {children}
          </div>
        )}
      </div>
    </header>
  );
}

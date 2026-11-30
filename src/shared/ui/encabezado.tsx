import type { ReactNode } from "react";

import { Marca } from "./marca";

type Props = { usuario?: string; children?: ReactNode };

// Barra superior: la usan el encargado y las páginas de error.
export function Encabezado({ usuario, children }: Props) {
  return (
    <header className="barra">
      <div className="mx-auto flex min-h-17 w-full max-w-[85rem] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Marca />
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

import type { ReactNode } from "react";

type Props = { usuario?: string; navegacion?: ReactNode; children?: ReactNode };

export function Encabezado({ usuario, navegacion, children }: Props) {
  return (
    <header className="bg-agua text-white">
      <div className="mx-auto flex min-h-16 w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="text-lg font-bold">Seguimiento de pedidos</p>
          {navegacion}
        </div>
        {usuario && (
          <div className="flex items-center gap-4">
            <span className="font-mono">{usuario}</span>
            {children}
          </div>
        )}
      </div>
    </header>
  );
}

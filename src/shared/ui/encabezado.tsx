import type { ReactNode } from "react";

export function Encabezado({ usuario, children }: { usuario?: string; children?: ReactNode }) {
  return (
    <header className="bg-agua text-white">
      <div className="mx-auto flex min-h-16 w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <p className="text-lg font-bold">Seguimiento de pedidos</p>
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

import { Garrafon } from "./garrafon";

// Nombre de la aplicación sobre la barra oscura.
export function Marca() {
  return (
    <p className="flex items-center gap-3 text-lg leading-tight font-extrabold">
      <Garrafon
        className="h-[2.125rem] w-6 shrink-0"
        cuerpo="#4d9be0"
        contorno="white"
        detalle="white"
      />
      Seguimiento de pedidos
    </p>
  );
}

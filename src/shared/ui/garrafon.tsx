type Props = {
  className?: string; // tamaño
  cuerpo?: string; // relleno
  contorno?: string;
  detalle?: string; // tapa y franjas
  franjas?: boolean;
  guion?: string; // contorno discontinuo
};

// Dibujo decorativo: la información siempre va escrita al lado.
export function Garrafon({
  className,
  cuerpo = "var(--color-garrafon-claro)",
  contorno = "var(--color-garrafon)",
  detalle = "var(--color-garrafon)",
  franjas = true,
  guion,
}: Props) {
  return (
    <svg viewBox="0 0 20 28" aria-hidden="true" focusable="false" className={className}>
      <rect x="7" y="1" width="6" height="3" rx="1" fill={detalle} />
      <path
        d="M8 4h4v3c4 1 6 3 6 6v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V13c0-3 2-5 6-6z"
        fill={cuerpo}
        stroke={contorno}
        strokeWidth="1.6"
        strokeDasharray={guion}
      />
      {franjas && <path d="M2.8 16h14.4M2.8 20.5h14.4" stroke={detalle} strokeWidth="1.2" />}
    </svg>
  );
}

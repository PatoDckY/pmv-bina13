export function Elegibilidad({ elegible }: { elegible: boolean }) {
  return (
    <span className={`estado ${elegible ? "estado-activo" : "estado-inactivo"}`}>
      {elegible ? "Elegible" : "No elegible"}
    </span>
  );
}

export function Preparacion({ preparada }: { preparada: boolean }) {
  return (
    <span className={`pastilla ${preparada ? "estado-activo" : "estado-bloqueado"}`}>
      {preparada ? "Preparada" : "Sin preparar"}
    </span>
  );
}

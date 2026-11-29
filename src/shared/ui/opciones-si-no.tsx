type Props = {
  pregunta: string;
  nombre: string;
  valor: boolean | null;
  elegir: (valor: boolean) => void;
};

export function OpcionesSiNo({ pregunta, nombre, valor, elegir }: Props) {
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-3">
      <legend className="float-left font-semibold">{pregunta}</legend>
      <div className="flex gap-2">
        {([true, false] as const).map((opcion) => (
          <label key={String(opcion)} className="opcion">
            <input
              type="radio"
              name={nombre}
              checked={valor === opcion}
              onChange={() => elegir(opcion)}
            />
            {opcion ? "Sí" : "No"}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

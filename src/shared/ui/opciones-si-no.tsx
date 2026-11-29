type Props = {
  pregunta: string;
  nombre: string;
  valor: boolean | null;
  elegir: (valor: boolean) => void;
  // Para preguntas que pueden quedar sin dato: permite desmarcar.
  quitar?: () => void;
};

export function OpcionesSiNo({ pregunta, nombre, valor, elegir, quitar }: Props) {
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-3">
      <legend className="float-left font-semibold">{pregunta}</legend>
      <div className="flex flex-wrap items-center gap-2">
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
        {quitar && valor !== null && (
          <button
            type="button"
            onClick={quitar}
            aria-label={`Quitar respuesta: ${pregunta}`}
            className="boton boton-secundario"
          >
            Quitar
          </button>
        )}
      </div>
    </fieldset>
  );
}

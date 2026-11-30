import type { EstadoInicioSesion } from "../../model/panel";

type Props = {
  estado: EstadoInicioSesion;
  enviar: (formulario: FormData) => void;
  enviando: boolean;
};

// Al ocultarse la página se vacían los campos. Está fuera del componente para que
// React no ejecute la limpieza en cada actualización.
function vaciarAlOcultar(formulario: HTMLFormElement | null) {
  return () => formulario?.reset();
}

export function FormularioInicio({ estado, enviar, enviando }: Props) {
  return (
    <form
      action={enviar}
      ref={vaciarAlOcultar}
      className="flex flex-col gap-6"
    >
      {estado.error && (
        <p role="alert" className="aviso-error">
          {estado.error}
        </p>
      )}
      <label className="flex flex-col gap-1.5 font-semibold">
        Usuario
        <input
          name="usuario"
          type="text"
          required
          maxLength={32}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={estado.usuario}
          className="campo min-h-13 font-mono text-lg font-normal"
        />
      </label>
      <label className="flex flex-col gap-1.5 font-semibold">
        Contraseña
        <input
          name="clave"
          type="password"
          required
          maxLength={128}
          autoComplete="current-password"
          className="campo min-h-13 font-mono text-lg font-normal"
        />
      </label>
      <button type="submit" disabled={enviando} className="boton boton-primario boton-grande">
        {enviando ? "Entrando…" : "Iniciar sesión"}
      </button>
    </form>
  );
}

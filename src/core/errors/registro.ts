// Registro de errores sin datos sensibles. El mensaje de un error de base de datos
// incluye la consulta y sus parámetros (entre ellos el hash de la contraseña), así
// que aquí solo se anotan el tipo y el código, también los de la causa original.

// Solo identificadores cortos: nunca frases, consultas ni valores.
const IDENTIFICADOR = /^[A-Za-z0-9_]{1,40}$/;

const comoIdentificador = (valor: unknown) =>
  (typeof valor === "string" || typeof valor === "number") && IDENTIFICADOR.test(String(valor))
    ? String(valor)
    : null;

export function describirError(error: unknown): string {
  const niveles: string[] = [];
  let actual = error;

  while (actual instanceof Error && niveles.length < 4) {
    const { code, cause, sourceError } = actual as Error & {
      code?: unknown;
      sourceError?: unknown; // causa de red en el driver de Neon
    };
    // El error de consulta de Drizzle no tiene nombre propio y, al compilar, el de
    // su clase se abrevia; se reconoce por lo que contiene.
    const tipo =
      "query" in actual && "params" in actual
        ? "ErrorDeConsulta"
        : (comoIdentificador(actual.name) ?? "Error");
    const codigo = comoIdentificador(code);

    niveles.push(codigo ? `${tipo}(${codigo})` : tipo);
    actual = cause ?? sourceError;
  }

  return niveles.length > 0 ? niveles.join(" <- ") : "error desconocido";
}

export function registrarError(contexto: string, error: unknown): void {
  console.error(contexto, describirError(error));
}

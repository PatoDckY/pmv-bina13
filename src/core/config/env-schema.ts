import { z } from "zod";

const esquemaEntorno = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  SESSION_SECRET: z.string().min(32),
});

export type Entorno = z.infer<typeof esquemaEntorno>;

// Función pura para poder probarla. El error nombra las variables, nunca su valor.
export function validarEntorno(origen: Record<string, string | undefined>): Entorno {
  const resultado = esquemaEntorno.safeParse(origen);

  if (!resultado.success) {
    const variables = [...new Set(resultado.error.issues.map((i) => i.path.join(".")))];
    throw new Error(
      `Variables de entorno faltantes o inválidas: ${variables.join(", ")}. Revisa .env.local.`,
    );
  }

  return resultado.data;
}

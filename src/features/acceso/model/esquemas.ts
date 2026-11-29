import { z } from "zod";

// Los límites de longitud evitan enviar textos enormes a scrypt.
export const esquemaCredenciales = z.object({
  usuario: z.string().trim().toLowerCase().min(1).max(32),
  clave: z.string().trim().min(1).max(128),
});
export type Credenciales = z.infer<typeof esquemaCredenciales>;

export const esquemaId = z.uuid();
export const esquemaActivo = z.boolean();

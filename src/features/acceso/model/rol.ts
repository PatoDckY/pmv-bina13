export const ROLES = ["equipo", "encargado"] as const;
export type Rol = (typeof ROLES)[number];

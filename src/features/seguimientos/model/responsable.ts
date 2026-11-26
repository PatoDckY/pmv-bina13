// Se registra un rol, nunca el nombre de una persona.
export const RESPONSABLES = ["encargado", "mostrador", "repartidor"] as const;
export type Responsable = (typeof RESPONSABLES)[number];

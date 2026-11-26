// Solo las jornadas de origen "piloto" cuentan en los resultados.
export const ORIGENES = ["demo", "ensayo", "piloto"] as const;
export type Origen = (typeof ORIGENES)[number];

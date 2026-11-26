export const CODIGOS_NEGOCIO = ["NEG-A", "NEG-B", "DEMO"] as const;
export type CodigoNegocio = (typeof CODIGOS_NEGOCIO)[number];

// La ayuda de navegación se anota, pero no invalida el uso completo.
export const TIPOS_AYUDA = ["ninguna", "navegacion", "decision_dictada"] as const;
export type TipoAyuda = (typeof TIPOS_AYUDA)[number];

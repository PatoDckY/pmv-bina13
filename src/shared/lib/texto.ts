// Motivos y notas. La base exige lo mismo ([[:alnum:]]).
export const LARGO_MAXIMO_TEXTO = 300;
export const AVISO_DATOS_PERSONALES = "No escribas nombres, teléfonos ni domicilios.";

// Al menos una letra o un número: rechaza espacios, signos y caracteres invisibles.
export const tieneContenido = (texto: string) => /[\p{L}\p{N}]/u.test(texto);

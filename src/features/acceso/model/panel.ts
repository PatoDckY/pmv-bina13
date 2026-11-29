// Datos que el panel del equipo recibe. Nunca incluyen hashes.
export type AccesoDePanel = {
  id: string;
  usuario: string;
  activo: boolean;
  bloqueado: boolean;
  esPropio: boolean;
};

export type GrupoDeAccesos = {
  // null = accesos del equipo
  negocio: { id: string; codigo: string; esDemo: boolean } | null;
  accesos: AccesoDePanel[];
};

// La contraseña en claro solo existe aquí, para mostrarla una vez.
export type Credencial = { usuario: string; clave: string };

export type ResultadoCredencial =
  | { ok: true; credencial: Credencial }
  | { ok: false; error: string };

export type ResultadoOperacion = { ok: true } | { ok: false; error: string };

export type EstadoInicioSesion = { error: string | null; usuario: string };

// Operación que espera confirmación antes de ejecutarse.
export type Confirmacion = { tipo: "restablecer" | "desactivar"; accesoId: string };

// Lo que las filas del panel necesitan saber y pueden pedir.
export type ControlesPanel = {
  confirmacion: Confirmacion | null;
  ocupado: boolean;
  // Con una contraseña a la vista no se generan otras: se perdería la primera.
  talonAbierto: boolean;
  crear: (negocioId: string) => void;
  restablecer: (accesoId: string) => void;
  activar: (accesoId: string) => void;
  desactivar: (accesoId: string) => void;
  pedirConfirmacion: (confirmacion: Confirmacion) => void;
  cancelar: () => void;
};

export function estaDesactivado(grupos: readonly GrupoDeAccesos[], usuario: string): boolean {
  return grupos.some((grupo) =>
    grupo.accesos.some((acceso) => acceso.usuario === usuario && !acceso.activo),
  );
}

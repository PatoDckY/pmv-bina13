// Lo escrito que todavía no se guarda. Vive solo en la memoria de la pestaña: así se
// conserva al cambiar de página, y se borra al cerrar sesión o al ver el inicio.
// Mientras haya algo, el navegador avisa antes de recargar o cerrar la pestaña.
import { useCallback, useSyncExternalStore } from "react";

const pendientes = new Map<string, unknown>();
const oyentes = new Set<() => void>();

const advertir = (evento: Event) => evento.preventDefault();

function avisar() {
  if (typeof window !== "undefined") {
    // Repetir el mismo oyente no lo duplica.
    if (pendientes.size > 0) window.addEventListener("beforeunload", advertir);
    else window.removeEventListener("beforeunload", advertir);
  }
  oyentes.forEach((oyente) => oyente());
}

export const leerSinGuardar = <T>(clave: string) => (pendientes.get(clave) as T) ?? null;

export function recordar<T>(clave: string, valor: T | null) {
  if (valor === null) {
    if (!pendientes.delete(clave)) return;
  } else {
    pendientes.set(clave, valor);
  }
  avisar();
}

export function olvidarTodo() {
  pendientes.clear();
  avisar();
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  return () => void oyentes.delete(oyente);
}

// Como useState, pero el valor sobrevive aunque la página se desmonte.
export function useSinGuardar<T>(clave: string) {
  const valor = useSyncExternalStore(
    suscribir,
    () => leerSinGuardar<T>(clave),
    () => null,
  );
  const cambiar = useCallback(
    (siguiente: T | null | ((previo: T | null) => T | null)) =>
      recordar<T>(
        clave,
        typeof siguiente === "function"
          ? (siguiente as (previo: T | null) => T | null)(leerSinGuardar<T>(clave))
          : siguiente,
      ),
    [clave],
  );
  return [valor, cambiar] as const;
}

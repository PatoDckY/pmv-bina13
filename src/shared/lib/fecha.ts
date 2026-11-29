// Fechas y horas en la zona del proyecto, sin depender de la zona del dispositivo.
import { ZONA_HORARIA } from "../../core/config/zona-horaria";

const partes = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_HORARIA,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

// "AAAA-MM-DDTHH:mm" del instante visto en Ciudad de México.
export function instanteALocal(instante: Date): string {
  const p = Object.fromEntries(partes.formatToParts(instante).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

export function fechaEnMexico(instante: Date): string {
  return instanteALocal(instante).slice(0, 10);
}

const comoUtc = (local: string) => Date.parse(`${local}:00Z`);

// Inverso de instanteALocal. Devuelve null si el texto no es una fecha y hora reales.
export function localAInstante(local: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const deseado = comoUtc(local);
  if (Number.isNaN(deseado)) return null;

  // Diferencia con UTC en ese momento; la segunda pasada cubre cambios de horario.
  let instante = deseado;
  for (let i = 0; i < 2; i++) {
    instante += deseado - comoUtc(instanteALocal(new Date(instante)));
  }
  const resultado = new Date(instante);
  return instanteALocal(resultado) === local ? resultado : null;
}

export function esFecha(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const instante = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(instante.getTime()) && instante.toISOString().startsWith(texto);
}

const fechaLegible = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", dateStyle: "medium" });
const momentoLegible = new Intl.DateTimeFormat("es-MX", {
  timeZone: ZONA_HORARIA,
  dateStyle: "medium",
  timeStyle: "short",
  hourCycle: "h23",
});

// Una fecha sin hora se formatea en UTC para que no cambie de día.
export const formatearFecha = (fecha: string) => fechaLegible.format(new Date(`${fecha}T00:00:00Z`));
export const formatearMomento = (instante: Date) => momentoLegible.format(instante);

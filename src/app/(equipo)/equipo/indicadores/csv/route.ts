import { registrarError } from "@/core/errors/registro";
import { exigirRol } from "@/features/acceso/model/sesion.service";
import { generarArchivo } from "@/features/indicadores/model/indicadores.service";

// Descarga del CSV. Quien no sea del equipo es redirigido antes de leer datos.
export async function GET() {
  const sesion = await exigirRol("equipo");

  let archivo: Awaited<ReturnType<typeof generarArchivo>>;
  try {
    archivo = await generarArchivo(sesion);
  } catch (error) {
    registrarError("Fallo al generar el CSV:", error);
    return new Response("No se pudo generar el archivo. Intenta de nuevo.", { status: 500 });
  }

  return new Response(archivo.contenido, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${archivo.nombre}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

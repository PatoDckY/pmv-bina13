import { ETIQUETAS_ESTADO } from "../../../pedidos/model/vista";
import { ETIQUETAS_RESPONSABLE, type SeguimientoVista } from "../../model/vista";

export function Historial({ seguimientos }: { seguimientos: SeguimientoVista[] }) {
  return (
    <ol className="divide-linea divide-y">
      {seguimientos.map((s) => (
        <li key={s.id} className="py-2">
          <p className="break-words whitespace-pre-line">{s.accion}</p>
          <p className="text-sm">
            Responsable: {ETIQUETAS_RESPONSABLE[s.responsable]}. {s.registradoTexto}. El pedido
            estaba: {ETIQUETAS_ESTADO[s.estadoPedido].toLowerCase()}.
          </p>
        </li>
      ))}
    </ol>
  );
}

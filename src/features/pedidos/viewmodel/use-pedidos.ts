"use client";

import { useLayoutEffect, useState } from "react";

import { useEnvio } from "../../../shared/lib/use-envio";
import { agregarPedidoAccion, borrarPedidoAccion, editarPedidoAccion } from "../actions/pedido.actions";
import type { ControlesPedidos } from "../model/formularios";
import { aMayusculas, faltaAlgunDato, type EntradaPedido } from "../model/reglas";

const VACIO: EntradaPedido = { folio: "", cantidad: "", estado: "", actualizado: "", nota: "" };

export function usePedidos(jornadaId: string): ControlesPedidos {
  const [editando, setEditando] = useState<string | null>(null);
  const [valores, setValores] = useState<EntradaPedido>(VACIO);
  const [porBorrar, setPorBorrar] = useState<string | null>(null);
  const { error, setError, guardando, enviar } = useEnvio();

  function abrir(cual: string | null, iniciales: EntradaPedido = VACIO) {
    setEditando(cual);
    setValores(iniciales);
    setPorBorrar(null);
    setError(null);
  }

  useLayoutEffect(
    () => () => {
      setEditando(null);
      setValores(VACIO);
      setPorBorrar(null);
    },
    [],
  );

  return {
    editando,
    valores,
    pideNota: faltaAlgunDato(valores),
    porBorrar,
    error,
    guardando,
    nuevo: () => abrir("nuevo"),
    editar: (p) =>
      abrir(p.id, {
        folio: p.folio,
        cantidad: p.cantidad === null ? "" : String(p.cantidad),
        estado: p.estado ?? "",
        actualizado: p.actualizadoLocal,
        nota: p.nota ?? "",
      }),
    cambiar: (cambios) =>
      setValores((v) => ({
        ...v,
        ...cambios,
        ...(cambios.folio !== undefined && { folio: aMayusculas(cambios.folio) }),
      })),
    guardar: () => {
      const id = editando;
      if (!id) return;
      enviar(
        () =>
          id === "nuevo"
            ? agregarPedidoAccion(jornadaId, valores)
            : editarPedidoAccion(jornadaId, id, valores),
        (resultado) => {
          if (resultado.ok) abrir(null);
        },
      );
    },
    cancelar: () => abrir(null),
    pedirBorrado: (id) => {
      abrir(null);
      setPorBorrar(id);
    },
    borrar: (id) =>
      enviar(
        () => borrarPedidoAccion(jornadaId, id),
        () => setPorBorrar(null),
      ),
  };
}

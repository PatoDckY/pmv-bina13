"use client";

import { useLayoutEffect, useState } from "react";

import { nuevoId } from "../../../shared/lib/id";
import { useEnvio } from "../../../shared/lib/use-envio";
import { registrarSeguimientoAccion } from "../actions/seguimiento.actions";
import type { ControlesSeguimiento } from "../model/formularios";
import type { Responsable } from "../model/responsable";

// "abiertos" son los pedidos que hoy admiten seguimiento.
export function useSeguimiento(jornadaId: string, abiertos: string[]): ControlesSeguimiento {
  const [elegido, setElegido] = useState<string | null>(null);
  const [accion, setAccion] = useState("");
  const [responsable, setResponsable] = useState<Responsable | "">("");
  // Mismo contenido = mismo envío: repetirlo no duplica. Cambiar algo crea otro.
  const [envio, setEnvio] = useState("");
  const [registrado, setRegistrado] = useState(false);
  const { error, setError, guardando, enviar } = useEnvio();

  const seleccionado = elegido && abiertos.includes(elegido) ? elegido : null;

  function limpiar() {
    setAccion("");
    setResponsable("");
    setEnvio("");
  }
  function cambio() {
    setEnvio(nuevoId());
    setRegistrado(false);
    setError(null);
  }

  useLayoutEffect(
    () => () => {
      setElegido(null);
      setAccion("");
      setResponsable("");
      setEnvio("");
      setRegistrado(false);
    },
    [],
  );

  return {
    seleccionado,
    accion,
    responsable,
    error,
    registrado,
    guardando,
    elegir: (pedidoId) => {
      limpiar();
      cambio();
      setElegido(pedidoId);
    },
    escribirAccion: (texto) => {
      cambio();
      setAccion(texto);
    },
    elegirResponsable: (valor) => {
      cambio();
      setResponsable(valor);
    },
    registrar: () => {
      if (guardando) return;
      setRegistrado(false);
      enviar(
        () =>
          registrarSeguimientoAccion({
            id: envio || nuevoId(),
            jornadaId,
            pedidoId: seleccionado,
            accion,
            responsable,
          }),
        (resultado) => {
          if (!resultado.ok) return;
          limpiar();
          setRegistrado(true);
        },
      );
    },
  };
}

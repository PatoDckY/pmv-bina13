"use client";

import { useLayoutEffect, useState } from "react";

import { useEnvio } from "../../../shared/lib/use-envio";
import { crearJornadaAccion } from "../actions/jornada.actions";
import type { ControlesNuevaJornada, ValoresJornada } from "../model/formularios";
import { esElegible, revisarJornada } from "../model/reglas";
import type { NegocioOpcion } from "../model/vista";

const vacio = (hoy: string): ValoresJornada => ({
  negocioId: "",
  fecha: hoy,
  origen: "",
  opera: null,
  hayPendientes: null,
  decisionPrevista: null,
  motivo: "",
});

export function useNuevaJornada(negocios: NegocioOpcion[], hoy: string) {
  const [valores, setValores] = useState(() => vacio(hoy));
  const [paso, setPaso] = useState<"formulario" | "resumen">("formulario");
  const [confirmaPiloto, setConfirmaPiloto] = useState(false);
  const [existenteId, setExistenteId] = useState<string | null>(null);
  const { error, setError, guardando, enviar } = useEnvio();

  // Al salir de la página no se conserva lo capturado.
  useLayoutEffect(
    () => () => {
      setValores(vacio(hoy));
      setPaso("formulario");
      setConfirmaPiloto(false);
      setExistenteId(null);
      setError(null);
    },
    [hoy, setError],
  );

  const { opera, hayPendientes, decisionPrevista } = valores;
  const elegible =
    opera === null || hayPendientes === null || decisionPrevista === null
      ? null
      : esElegible({ opera, hayPendientes, decisionPrevista });

  function cambiar(cambios: Partial<ValoresJornada>) {
    setError(null);
    setExistenteId(null);
    setValores((anteriores) => {
      const nuevos = { ...anteriores, ...cambios };
      const esDemo = negocios.find((n) => n.id === nuevos.negocioId)?.esDemo;
      if (nuevos.origen === "piloto") {
        if (esDemo) nuevos.origen = "";
        else nuevos.fecha = hoy;
      }
      return nuevos;
    });
  }

  const controles: ControlesNuevaJornada = {
    valores,
    elegible,
    error,
    existenteId,
    guardando,
    confirmaPiloto,
    cambiar,
    confirmarPiloto: setConfirmaPiloto,
    revisar: () => {
      const revision = revisarJornada({ ...valores, confirmaPiloto: false }, negocios, hoy);
      if (!revision.ok) return setError(revision.error);
      setError(null);
      setConfirmaPiloto(false);
      setPaso("resumen");
    },
    volver: () => {
      setError(null);
      setExistenteId(null);
      setPaso("formulario");
    },
    guardar: () =>
      enviar(
        () => crearJornadaAccion({ ...valores, confirmaPiloto }),
        (resultado) => setExistenteId(resultado.existenteId ?? null),
      ),
  };

  return { paso, controles };
}

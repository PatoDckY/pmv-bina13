"use client";

import type { ExclusionVista } from "../model/vista";
import { useExclusion } from "../viewmodel/use-exclusion";
import { Exclusion } from "./components/exclusion";

type Props = { jornadaId: string; exclusion: ExclusionVista | null };

export function ExclusionScreen({ jornadaId, exclusion }: Props) {
  return <Exclusion exclusion={exclusion} controles={useExclusion(jornadaId)} />;
}

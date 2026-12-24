"use client";

import { useSyncExternalStore } from "react";

const nada = () => () => {};

/** Falso no servidor e na primeira pintura; verdadeiro depois. */
export const useNoNavegador = () => useSyncExternalStore(nada, () => true, () => false);

/** Para telas que dependem do relógio ou dos dados guardados no aparelho. */
export default function SoNoNavegador({ children }: { children: React.ReactNode }) {
  return useNoNavegador() ? <>{children}</> : null;
}

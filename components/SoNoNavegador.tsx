"use client";

import { useSyncExternalStore } from "react";

const nada = () => () => {};

/** Para telas que dependem do relógio ou dos dados guardados no aparelho. */
export default function SoNoNavegador({ children }: { children: React.ReactNode }) {
  return useSyncExternalStore(nada, () => true, () => false) ? <>{children}</> : null;
}

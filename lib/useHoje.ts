import { useSyncExternalStore } from "react";
import { hojeISO } from "./utils";

function acompanhar(avisar: () => void) {
  const t = setInterval(avisar, 30_000);
  window.addEventListener("focus", avisar);
  document.addEventListener("visibilitychange", avisar);
  return () => {
    clearInterval(t);
    window.removeEventListener("focus", avisar);
    document.removeEventListener("visibilitychange", avisar);
  };
}

/** A data de hoje, que se atualiza mesmo se a página ficar aberta na virada do dia. */
export const useHoje = () => useSyncExternalStore(acompanhar, hojeISO, hojeISO);

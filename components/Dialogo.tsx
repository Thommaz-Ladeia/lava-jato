"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";

export default function Dialogo({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d?.close();
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      className="mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-none touch-pan-y overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-tinta sm:m-auto sm:max-w-lg sm:rounded-3xl sm:p-7"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 id={id} className="min-w-0 break-words text-2xl font-bold leading-tight">{titulo}</h2>
        <button type="button" onClick={aoFechar} aria-label="Fechar" className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cinza hover:bg-cinza-escuro">
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

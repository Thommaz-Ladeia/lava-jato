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
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg touch-pan-y overflow-y-auto overflow-x-hidden overscroll-contain rounded-2xl bg-white p-5 text-tinta sm:p-7"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 id={id} className="min-w-0 break-words text-2xl font-bold leading-tight">{titulo}</h2>
        <button type="button" onClick={aoFechar} aria-label="Fechar" className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-cinza">
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

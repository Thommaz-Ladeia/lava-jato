"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Porte } from "@/lib/types";
import { reais, servicosDoPorte } from "@/lib/utils";
import EscolherPorte from "./EscolherPorte";

/** Preços do veículo escolhido. Os valores vêm de lib/config.ts. Com `agendar`, cada serviço leva ao agendamento. */
export default function TabelaPrecos({ agendar }: { agendar?: boolean }) {
  const [porte, setPorte] = useState<Porte>("hatch");
  return (
    <div className="mt-5 max-w-2xl">
      <EscolherPorte valor={porte} aoMudar={setPorte} />
      <ul className="mt-4 divide-y divide-linha overflow-hidden rounded-2xl bg-white">
        {servicosDoPorte(porte).map((s) => {
          const conteudo = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold">{s.nome}</span>
                <span className="block">{s.descricao}</span>
                <span className="block text-sm text-nevoa">Leva {s.duracao}</span>
              </span>
              <span className="shrink-0 text-lg font-bold tabular-nums">{reais(s.preco)}</span>
            </>
          );
          return (
            <li key={s.id}>
              {agendar ? (
                <Link href={`/?servico=${s.id}&porte=${porte}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-cinza focus-visible:-outline-offset-4 active:bg-cinza">
                  {conteudo}
                  <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-vermelho" />
                </Link>
              ) : (
                <div className="flex items-center gap-3 p-4">{conteudo}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

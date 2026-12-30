"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { dataLonga, diaDaSemana, limitesDaSemana, nomeDoMes, somarDias } from "@/lib/utils";

type Props = { dia: string; hoje: string; pendentes: Record<string, number>; aoMudar: (dia: string) => void };

/** A semana do dia escolhido, a um toque. O nome do mês abre o calendário do aparelho. */
export default function SemanaDias({ dia, hoje, pendentes, aoMudar }: Props) {
  const [segunda] = limitesDaSemana(dia);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
  return (
    <div className="bloco mt-3 !p-2.5">
      <div className="flex items-center justify-between">
        <div className="relative flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-lg font-bold focus-within:outline focus-within:outline-[3px] focus-within:outline-vermelho">
          <CalendarDays aria-hidden="true" className="h-5 w-5 text-vermelho" />
          <span className="first-letter:uppercase">{nomeDoMes(dia)}</span>
          {/* Transparente por cima do texto: o toque abre o calendário nativo. */}
          <input
            type="date"
            aria-label="Escolher outro dia"
            value={dia}
            onChange={(e) => e.target.value && aoMudar(e.target.value)}
            onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* navegador antigo: o toque já abre */ } }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
        <div className="flex items-center">
          {dia !== hoje && <button type="button" onClick={() => aoMudar(hoje)} className="min-h-[44px] px-3 font-semibold text-vermelho">Hoje</button>}
          <button type="button" onClick={() => aoMudar(somarDias(dia, -7))} aria-label="Semana anterior" className="grid h-11 w-11 place-items-center rounded-full hover:bg-cinza"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={() => aoMudar(somarDias(dia, 7))} aria-label="Próxima semana" className="grid h-11 w-11 place-items-center rounded-full hover:bg-cinza"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1" role="group" aria-label="Dias da semana">
        {dias.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={d === dia}
            aria-label={`${dataLonga(d)}${pendentes[d] ? `, ${pendentes[d]} para confirmar` : ""}`}
            onClick={() => aoMudar(d)}
            className={`flex min-h-[60px] flex-col items-center justify-center rounded-xl transition-colors hover:bg-cinza aria-pressed:bg-vermelho aria-pressed:text-white ${d === hoje ? "text-vermelho" : ""}`}
          >
            <span className="text-xs font-medium">{diaDaSemana(d)}</span>
            <span className="text-xl font-bold leading-6 tabular-nums">{Number(d.slice(8))}</span>
            <span aria-hidden="true" className={`mt-0.5 h-1.5 w-1.5 rounded-full ${pendentes[d] ? (d === dia ? "bg-white" : "bg-vermelho") : ""}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

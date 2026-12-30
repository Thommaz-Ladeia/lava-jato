"use client";

import { useState } from "react";
import type { Soma } from "@/lib/resumo";
import { dataLonga, diaDaSemana, nomeDoMes, reais } from "@/lib/utils";

export type Coluna = { chave: string; soma: Soma };

const inteiro = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });

// Topo do eixo: o primeiro valor redondo acima do maior, com metade também redonda.
function topoDoEixo(maior: number) {
  const base = 10 ** Math.floor(Math.log10(Math.max(maior, 10)));
  return [1, 2, 4, 6, 8, 10].map((m) => m * base).find((v) => v >= maior) ?? maior;
}

const nomeDaColuna = (c: string) => (c.length === 7 ? nomeDoMes(`${c}-01`) : dataLonga(c));

function etiqueta(c: string, i: number, total: number) {
  if (c.length === 7) return total <= 12 || i % 3 === 0 ? `${c.slice(5)}/${c.slice(2, 4)}` : "";
  const dia = Number(c.slice(8));
  if (total <= 7) return `${diaDaSemana(c)} ${dia}`;
  return total <= 14 || dia === 1 || (dia % 5 === 0 && dia < 30) ? String(dia) : "";
}

/** Recebido e a receber, empilhados por dia ou mês. Tocar em uma coluna filtra a lista. */
export default function GraficoPeriodo({ dados, hoje, escolhida, aoEscolher }: { dados: Coluna[]; hoje: string; escolhida: string; aoEscolher: (chave: string) => void }) {
  const [foco, setFoco] = useState("");
  const topo = topoDoEixo(Math.max(...dados.map((d) => d.soma.total)));
  const lida = dados.find((d) => d.chave === (foco || escolhida));

  // As colunas do mês são finas: vale a coluna com valor mais perto do dedo.
  function maisPerto(e: React.PointerEvent | React.MouseEvent) {
    const caixa = e.currentTarget.getBoundingClientRect();
    const pos = ((e.clientX - caixa.left) / caixa.width) * dados.length - 0.5;
    let melhor = -1;
    dados.forEach((d, i) => {
      if (d.soma.total > 0 && (melhor < 0 || Math.abs(i - pos) < Math.abs(melhor - pos))) melhor = i;
    });
    return dados[melhor]?.chave ?? "";
  }

  return (
    <div>
      <p className="min-h-[3rem] text-sm leading-6 text-nevoa" aria-live="polite">
        {lida ? (
          <>
            <span className="block font-semibold text-tinta first-letter:uppercase">{nomeDaColuna(lida.chave)}</span>
            <span className="tabular-nums">Recebido <b className="text-tinta">{reais(lida.soma.recebido)}</b>, a receber <b className="text-tinta">{reais(lida.soma.falta)}</b></span>
          </>
        ) : "Toque em uma coluna para ver os valores e filtrar a lista."}
      </p>
      <div className="mt-3 flex gap-2">
        <div aria-hidden="true" className="relative h-36 w-9 shrink-0 text-right text-xs tabular-nums text-nevoa">
          {[1, 0.5, 0].map((f) => <span key={f} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${f * 100}%` }}>{inteiro(topo * f)}</span>)}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="relative flex h-36 cursor-pointer touch-pan-y"
            onPointerMove={(e) => setFoco(maisPerto(e))}
            onPointerLeave={() => setFoco("")}
            onClick={(e) => {
              // Pelo teclado não há posição: o próprio botão responde.
              if (e.detail > 0) aoEscolher(maisPerto(e));
            }}
          >
            {[1, 0.5, 0].map((f) => <span key={f} aria-hidden="true" className="absolute inset-x-0 h-px bg-linha" style={{ bottom: `${f * 100}%` }} />)}
            {dados.map(({ chave, soma }) => {
              const apagada = (foco || escolhida) && chave !== foco && chave !== escolhida;
              return (
                <button
                  key={chave}
                  type="button"
                  disabled={!soma.total}
                  aria-pressed={escolhida === chave}
                  aria-label={`${nomeDaColuna(chave)}: recebido ${reais(soma.recebido)}, a receber ${reais(soma.falta)}`}
                  onFocus={() => setFoco(chave)}
                  onBlur={() => setFoco("")}
                  onClick={(e) => e.detail === 0 && aoEscolher(chave)}
                  className={`relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-[2px] px-px transition-opacity disabled:pointer-events-none ${apagada ? "opacity-35" : ""}`}
                >
                  {soma.falta > 0 && <span className="w-full max-w-6 rounded-t bg-falta" style={{ height: `${(soma.falta / topo) * 100}%` }} />}
                  {soma.recebido > 0 && <span className={`w-full max-w-6 bg-pago ${soma.falta > 0 ? "" : "rounded-t"}`} style={{ height: `${(soma.recebido / topo) * 100}%` }} />}
                </button>
              );
            })}
          </div>
          <div aria-hidden="true" className="mt-1.5 flex text-xs tabular-nums text-nevoa">
            {dados.map(({ chave }, i) => (
              <span key={chave} className={`flex min-w-0 flex-1 justify-center whitespace-nowrap ${chave === hoje ? "font-bold text-vermelho" : ""}`}>{etiqueta(chave, i, dados.length)}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

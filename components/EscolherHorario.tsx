"use client";

import { useEffect, useState } from "react";
import { carrosPorHorario } from "@/lib/agenda";
import { dataCurta, dataLonga, diaFechado, horariosDoDia, proximosDias, somarDias } from "@/lib/utils";
import { useHoje } from "@/lib/useHoje";

type Props = { data: string; hora: string; aoMudar: (data: string, hora: string) => void };

/** Dia e hora são uma previsão: horários com outros carros continuam disponíveis. */
export default function EscolherHorario({ data, hora, aoMudar }: Props) {
  const [movimento, setMovimento] = useState<{ dia: string; total: Record<string, number> } | null>(null);
  const hoje = useHoje();
  const dias = proximosDias(6);
  const horarios = data ? horariosDoDia(data) : [];

  useEffect(() => {
    if (!data) return;
    let ativo = true;
    // O movimento é só uma dica. Sem ele, o cliente agenda normalmente.
    carrosPorHorario(data)
      .then((total) => ativo && setMovimento({ dia: data, total }))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [data]);

  const nomeDoDia = (iso: string) => {
    if (iso === hoje) return "Hoje";
    if (iso === somarDias(hoje, 1)) return "Amanhã";
    return dataLonga(iso).split(/-|,/)[0];
  };

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="rotulo">Dia</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {dias.map((iso) => (
            <button key={iso} type="button" aria-pressed={data === iso} onClick={() => aoMudar(iso, "")} className="opcao px-1 py-2.5 !text-center">
              <span className="block text-sm capitalize">{nomeDoDia(iso)}</span>
              <span className="block text-lg font-bold">{dataCurta(iso)}</span>
            </button>
          ))}
        </div>
        <label className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold">
          Outra data
          <input type="date" min={hoje} value={data} onChange={(e) => aoMudar(e.target.value, "")} className="campo w-auto" />
        </label>
      </fieldset>

      {data && (
        <fieldset>
          <legend className="rotulo">Horário previsto</legend>
          {horarios.length ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {horarios.map((h) => {
                const carros = movimento?.dia === data ? (movimento.total[h] ?? 0) : 0;
                return (
                  <button key={h} type="button" aria-pressed={hora === h} onClick={() => aoMudar(data, h)} className="opcao min-h-[60px] px-1 !text-center">
                    <span className="block text-lg font-bold">{h}</span>
                    {carros > 0 && (
                      <span className="block text-xs text-nevoa">{carros === 1 ? "1 agendado" : `${carros} agendados`}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="rounded-lg bg-cinza px-4 py-3">
              {diaFechado(data) ? "Não abrimos neste dia." : "Não há mais horários neste dia."} Escolha outra data.
            </p>
          )}
        </fieldset>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { listarPeriodo, mensagemDeErro } from "@/lib/agenda";
import type { Agendamento } from "@/lib/types";
import { dataCurta, limitesDoMes, limitesDaSemana, nomeDoMes, reais, totais } from "@/lib/utils";
import Aviso from "./Aviso";
import Carregando from "./Carregando";

type Periodo = "dia" | "semana" | "mes";

/** Totais do dia, da semana (segunda a domingo) e do mês do dia escolhido. */
export default function Resumo({ dia, versao, aoTentar }: { dia: string; versao: number; aoTentar: () => void }) {
  const [periodo, setPeriodo] = useState<Periodo>("dia");
  const [dados, setDados] = useState<{ chave: string; lista: Agendamento[] } | null>(null);
  const [erro, setErro] = useState("");

  const semana = limitesDaSemana(dia);
  const mes = limitesDoMes(dia);
  // Uma busca só cobre os três períodos; a semana pode começar ou terminar em outro mês.
  const inicio = semana[0] < mes[0] ? semana[0] : mes[0];
  const fim = semana[1] > mes[1] ? semana[1] : mes[1];
  const chave = `${inicio}/${fim}`;

  useEffect(() => {
    let ativo = true;
    listarPeriodo(inicio, fim)
      .then((lista) => {
        if (!ativo) return;
        setDados({ chave: `${inicio}/${fim}`, lista });
        setErro("");
      })
      .catch((e) => ativo && setErro(mensagemDeErro(e)));
    return () => {
      ativo = false;
    };
  }, [inicio, fim, versao]);

  function tentar() {
    setErro("");
    aoTentar();
  }

  if (dados?.chave !== chave) {
    return erro ? <div className="mt-6"><Aviso aoTentar={tentar}>{erro}</Aviso></div> : <Carregando>Carregando resumo…</Carregando>;
  }

  const entre = ([de, ate]: readonly [string, string]) =>
    dados.lista.filter((a) => a.data_prevista >= de && a.data_prevista <= ate);
  const periodos = [
    { id: "dia" as const, nome: "Dia", detalhe: dataCurta(dia), lista: entre([dia, dia]) },
    { id: "semana" as const, nome: "Semana", detalhe: `${dataCurta(semana[0])} a ${dataCurta(semana[1])}`, lista: entre(semana) },
    { id: "mes" as const, nome: "Mês", detalhe: nomeDoMes(dia), lista: entre(mes) },
  ];
  const atual = periodos.find((p) => p.id === periodo)!;
  const servicos = [...new Set(atual.lista.filter((a) => a.status !== "cancelado").map((a) => a.servico))]
    .map((nome) => ({ nome, ...totais(atual.lista.filter((a) => a.servico === nome)) }))
    .sort((a, b) => b.previsto - a.previsto);

  return (
    <>
      {erro && <div className="mt-6"><Aviso aoTentar={tentar}>{erro}</Aviso></div>}
      <div className="mt-6 grid gap-3 md:grid-cols-3" role="group" aria-label="Período do resumo">
        {periodos.map((p) => {
          const t = totais(p.lista);
          return (
            <button key={p.id} type="button" aria-pressed={periodo === p.id} onClick={() => setPeriodo(p.id)} className="opcao p-4">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold">{p.nome}</span>
                <span className="text-sm text-nevoa">{p.detalhe}</span>
              </span>
              <span className="mt-3 block text-sm text-nevoa">Recebido</span>
              <span className="block text-2xl font-bold">{reais(t.recebido)}</span>
              <span className="mt-2 block">Falta receber: {reais(t.previsto - t.recebido)}</span>
              <span className="block">Total previsto: {reais(t.previsto)}</span>
              <span className="mt-2 block text-sm text-nevoa">
                {t.carros === 1 ? "1 carro" : `${t.carros} carros`}
                {t.cancelados > 0 && `, ${t.cancelados} ${t.cancelados === 1 ? "cancelado" : "cancelados"}`}
              </span>
            </button>
          );
        })}
      </div>

      <h2 className="mt-8 text-xl font-bold">Por serviço: {atual.nome.toLowerCase()} ({atual.detalhe})</h2>
      {servicos.length === 0 ? (
        <p className="mt-3">Nenhum carro neste período.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="border-b border-linha text-sm text-nevoa">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">Serviço</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Carros</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Previsto</th>
                <th scope="col" className="py-2 pl-3 text-right font-medium">Recebido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {servicos.map((s) => (
                <tr key={s.nome}>
                  <th scope="row" className="py-3 pr-3 font-semibold">{s.nome || "Sem serviço"}</th>
                  <td className="px-3 py-3 text-right">{s.carros}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-right">{reais(s.previsto)}</td>
                  <td className="whitespace-nowrap py-3 pl-3 text-right">{reais(s.recebido)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

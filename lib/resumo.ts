// Contas e filtros do resumo. Recebido é o que foi pago; a receber é todo o resto que não foi cancelado.
import type { Agendamento, Porte } from "./types";
import { deISO, paraISO, semAcento, soDigitos, somarDias } from "./utils";

export type Situacao = "tudo" | "recebido" | "falta" | "cancelado";
export type Prazo = "atrasado" | "hoje" | "proximos";

export type Filtros = {
  situacao: Situacao;
  prazo: Prazo | "";
  servico: string;
  porte: Porte | "";
  /** Só vale para o que já foi recebido. */
  forma: string;
  cliente: string;
  /** Um dia (AAAA-MM-DD) ou um mês (AAAA-MM), escolhido no gráfico. */
  data: string;
};

export const SEM_FILTROS: Filtros = { situacao: "tudo", prazo: "", servico: "", porte: "", forma: "", cliente: "", data: "" };

export const situacaoDe = (a: Agendamento): Exclude<Situacao, "tudo"> =>
  a.status === "cancelado" ? "cancelado" : a.pago_em ? "recebido" : "falta";

/** O recebido conta no dia em que o dinheiro entrou; o resto, no dia marcado. */
export const dataDe = (a: Agendamento) => (situacaoDe(a) === "recebido" ? a.pago_em : a.data_prevista);

export const SEM_FORMA = "sem";
export const formaDe = (a: Agendamento) => a.forma_pagamento || SEM_FORMA;

export const prazoDe = (a: Agendamento, hoje: string): Prazo =>
  a.data_prevista < hoje ? "atrasado" : a.data_prevista === hoje ? "hoje" : "proximos";

function achaCliente(a: Agendamento, termo: string) {
  const t = semAcento(termo.trim());
  const numero = soDigitos(t);
  return (
    semAcento(`${a.nome} ${a.modelo} ${a.placa}`).includes(t) ||
    // Só quando digitou um telefone: "CG 160" não deve achar celulares com 160.
    (numero.length >= 3 && !/[a-z]/.test(t) && a.celular.includes(numero))
  );
}

/** Cada gráfico ignora o próprio filtro, para continuar mostrando as outras opções. */
export function filtrar(lista: Agendamento[], f: Filtros, hoje: string, ignorar: (keyof Filtros)[] = []) {
  const usa = (c: keyof Filtros) => !!f[c] && !ignorar.includes(c);
  return lista.filter((a) => {
    const s = situacaoDe(a);
    if (usa("situacao") && (f.situacao === "tudo" ? s === "cancelado" : s !== f.situacao)) return false;
    if (usa("prazo") && (s !== "falta" || prazoDe(a, hoje) !== f.prazo)) return false;
    if (usa("servico") && a.servico !== f.servico) return false;
    if (usa("porte") && a.porte !== f.porte) return false;
    if (usa("forma") && (s !== "recebido" || formaDe(a) !== f.forma)) return false;
    if (usa("data") && !dataDe(a).startsWith(f.data)) return false;
    return !usa("cliente") || achaCliente(a, f.cliente);
  });
}

export type Soma = { recebido: number; falta: number; total: number; qtdRecebido: number; qtdFalta: number; qtd: number };

export function somar(lista: Agendamento[]): Soma {
  const t = { recebido: 0, falta: 0, total: 0, qtdRecebido: 0, qtdFalta: 0, qtd: 0 };
  for (const a of lista) {
    const s = situacaoDe(a);
    if (s === "cancelado") continue;
    t[s] += a.preco;
    t[s === "recebido" ? "qtdRecebido" : "qtdFalta"]++;
    t.total += a.preco;
    t.qtd++;
  }
  return t;
}

export function agrupar(lista: Agendamento[], chave: (a: Agendamento) => string) {
  const grupos = new Map<string, Agendamento[]>();
  for (const a of lista) {
    const k = chave(a);
    const g = grupos.get(k);
    if (g) g.push(a);
    else grupos.set(k, [a]);
  }
  return grupos;
}

// Até dois meses, uma coluna por dia. Mais que isso, uma por mês.
export function colunas(inicio: string, fim: string) {
  const datas: string[] = [];
  for (let d = inicio; d <= fim && datas.length <= 62; d = somarDias(d, 1)) datas.push(d);
  if (datas.length <= 62) return datas;
  const meses: string[] = [];
  const d = deISO(`${inicio.slice(0, 7)}-01`);
  for (; paraISO(d) <= fim; d.setMonth(d.getMonth() + 1)) meses.push(paraISO(d).slice(0, 7));
  return meses;
}

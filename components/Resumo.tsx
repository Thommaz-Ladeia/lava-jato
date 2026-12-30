"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { listarPeriodo, mensagemDeErro } from "@/lib/agenda";
import { FORMAS_PAGAMENTO, PORTES } from "@/lib/config";
import { agrupar, colunas, dataDe, filtrar, formaDe, prazoDe, SEM_FILTROS, SEM_FORMA, situacaoDe, somar, type Filtros, type Prazo, type Situacao } from "@/lib/resumo";
import type { Agendamento, Porte } from "@/lib/types";
import { dataCurta, dataLonga, deISO, limitesDaSemana, limitesDoMes, nomeDaForma, nomeDoMes, paraISO, reais, somarDias } from "@/lib/utils";
import { useHoje } from "@/lib/useHoje";
import Aviso from "./Aviso";
import { MiniVeiculo } from "./Carro";
import Carregando from "./Carregando";
import { Pagamento, PlacaCurta, Situacao as SeloSituacao } from "./Cartao";
import GraficoPeriodo from "./GraficoPeriodo";

type Periodo = "dia" | "semana" | "mes" | "outro";
const PERIODOS: { id: Periodo; nome: string }[] = [
  { id: "dia", nome: "Dia" },
  { id: "semana", nome: "Semana" },
  { id: "mes", nome: "Mês" },
  { id: "outro", nome: "Período" },
];
const SITUACOES: { id: Situacao; nome: string }[] = [
  { id: "tudo", nome: "Tudo" },
  { id: "recebido", nome: "Recebido" },
  { id: "falta", nome: "A receber" },
  { id: "cancelado", nome: "Cancelado" },
];
const PRAZOS: { id: Prazo; nome: string; detalhe: string }[] = [
  { id: "atrasado", nome: "De dias anteriores", detalhe: "Já passou do dia e não foi pago" },
  { id: "hoje", nome: "Hoje", detalhe: "Previsto para hoje" },
  { id: "proximos", nome: "Próximos dias", detalhe: "Ainda vai entrar" },
];
const POR_VEZ = 30;

const veiculos = (n: number) => (n === 1 ? "1 veículo" : `${n} veículos`);
const nomeDaParte = { servico: (v: string) => v || "Sem serviço", porte: (v: string) => nomeDoPorte(v), forma: (v: string) => (v === SEM_FORMA ? "Não informado" : nomeDaForma(v)) };
const nomeDoPorte = (p: string) => PORTES.find((x) => x.id === p)?.nome ?? p;

type Props = {
  versao: number;
  aoTentar: () => void;
  aoAbrir: (a: Agendamento) => void;
  aoReceber: (a: Agendamento) => void;
  salvando: Agendamento["id"] | null;
};

/** O que já entrou e o que falta receber. Tudo que se toca aqui filtra o resto da tela. */
export default function Resumo({ versao, aoTentar, aoAbrir, aoReceber, salvando }: Props) {
  const hoje = useHoje();
  const [periodo, setPeriodo] = useState<Periodo>("mes");
  const [ancora, setAncora] = useState(hoje);
  const [outro, setOutro] = useState(() => limitesDoMes(hoje));
  const [filtros, setFiltros] = useState<Filtros>(SEM_FILTROS);
  const [corte, setCorte] = useState<"servico" | "porte" | "forma">("servico");
  const [limite, setLimite] = useState(POR_VEZ);
  const [dados, setDados] = useState<{ chave: string; lista: Agendamento[] } | null>(null);
  const [erro, setErro] = useState("");

  const [inicio, fim] =
    periodo === "dia" ? [ancora, ancora] : periodo === "semana" ? limitesDaSemana(ancora) : periodo === "mes" ? limitesDoMes(ancora) : outro;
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

  const mudar = (f: Partial<Filtros>) => {
    setFiltros((a) => ({ ...a, ...f }));
    setLimite(POR_VEZ);
  };
  const mudarPeriodo = (p: Periodo) => {
    if (p === "outro" && periodo !== "outro") setOutro([inicio, fim]);
    setPeriodo(p);
    mudar({ data: "" });
  };
  function andar(n: number) {
    const d = deISO(ancora);
    setAncora(periodo === "dia" ? somarDias(ancora, n) : periodo === "semana" ? somarDias(ancora, 7 * n) : paraISO(new Date(d.getFullYear(), d.getMonth() + n, 1)));
    mudar({ data: "" });
  }
  // Forma de pagamento só existe no que foi recebido.
  const mudarSituacao = (situacao: Situacao) => mudar({ situacao, prazo: "", ...(situacao !== "tudo" && situacao !== "recebido" && { forma: "" }) });

  function tentar() {
    setErro("");
    aoTentar();
  }

  const nomePeriodo = periodo === "dia" ? dataLonga(inicio) : periodo === "mes" ? nomeDoMes(inicio) : `${dataCurta(inicio)} a ${dataCurta(fim)}`;
  const temHoje = inicio <= hoje && hoje <= fim;

  const cabecalho = (
    <>
      <div className="segmentos mt-4" role="group" aria-label="Período do resumo">
        {PERIODOS.map((p) => <button key={p.id} type="button" aria-pressed={periodo === p.id} onClick={() => mudarPeriodo(p.id)}>{p.nome}</button>)}
      </div>
      {periodo === "outro" ? (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">De
            <input type="date" value={inicio} onChange={(e) => { const v = e.target.value; if (v) { setOutro([v, v > fim ? v : fim]); mudar({ data: "" }); } }} className="campo mt-1" />
          </label>
          <label className="text-sm font-semibold">Até
            <input type="date" value={fim} onChange={(e) => { const v = e.target.value; if (v) { setOutro([v < inicio ? v : inicio, v]); mudar({ data: "" }); } }} className="campo mt-1" />
          </label>
        </div>
      ) : (
        <div className="mt-2 flex items-center justify-between gap-2">
          <button type="button" onClick={() => andar(-1)} aria-label="Período anterior" className="grid h-12 w-12 place-items-center rounded-full hover:bg-cinza"><ChevronLeft className="h-6 w-6" /></button>
          <div className="text-center">
            <p className="text-lg font-bold leading-6 first-letter:uppercase" aria-live="polite">{nomePeriodo}</p>
            {!temHoje && <button type="button" onClick={() => { setAncora(hoje); mudar({ data: "" }); }} className="min-h-[32px] px-3 text-sm font-semibold text-vermelho underline underline-offset-4">Voltar para hoje</button>}
          </div>
          <button type="button" onClick={() => andar(1)} aria-label="Próximo período" className="grid h-12 w-12 place-items-center rounded-full hover:bg-cinza"><ChevronRight className="h-6 w-6" /></button>
        </div>
      )}
      {erro && <div className="mt-3"><Aviso aoTentar={tentar}>{erro}</Aviso></div>}
    </>
  );

  if (dados?.chave !== chave) return <>{cabecalho}{!erro && <Carregando>Carregando resumo…</Carregando>}</>;

  // Marcado para o período mas pago fora dele (ou o contrário) conta só onde o dinheiro entrou.
  const todos = dados.lista.filter((a) => dataDe(a) >= inicio && dataDe(a) <= fim);
  const total = somar(filtrar(todos, filtros, hoje, ["situacao", "prazo"]));
  const lista = filtrar(todos, filtros, hoje);
  const vendoCancelados = filtros.situacao === "cancelado";

  const emAberto = filtrar(todos, { ...filtros, situacao: "falta" }, hoje, ["prazo"]);
  const porData = agrupar(filtrar(todos, filtros, hoje, ["data"]), (a) => (periodoLongo(inicio, fim) ? dataDe(a).slice(0, 7) : dataDe(a)));
  const barras = colunas(inicio, fim).map((c) => ({ chave: c, soma: somar(porData.get(c) ?? []) }));
  const partes = [...agrupar(filtrar(todos, filtros, hoje, [corte]).filter((a) => corte !== "forma" || situacaoDe(a) === "recebido"), (a) => (corte === "forma" ? formaDe(a) : a[corte]))]
    .map(([nome, l]) => ({ nome, ...somar(l) }))
    .sort((a, b) => b.total - a.total);
  const maiorParte = Math.max(...partes.map((p) => p.total), 1);

  const servicos = [...new Set([...todos.map((a) => a.servico), filtros.servico])].filter(Boolean).sort();
  const portes = PORTES.filter((p) => p.id === filtros.porte || todos.some((a) => a.porte === p.id));

  // A receber começa pelo mais antigo, que é o que precisa de atenção. O resto, pelo mais recente.
  const sentido = filtros.situacao === "falta" ? 1 : -1;
  const ordenada = [...lista].sort((a, b) =>
    dataDe(a) === dataDe(b) ? a.hora_prevista.localeCompare(b.hora_prevista) : sentido * dataDe(a).localeCompare(dataDe(b)),
  );
  const dias = [...agrupar(ordenada.slice(0, limite), dataDe)];
  const somaPorDia = agrupar(lista, dataDe);
  const valorDaLista = lista.reduce((t, a) => t + a.preco, 0);

  const ativos: { nome: string; tirar: Partial<Filtros> }[] = [
    ...(filtros.situacao !== "tudo" ? [{ nome: SITUACOES.find((s) => s.id === filtros.situacao)!.nome, tirar: { situacao: "tudo" as const, prazo: "" as const } }] : []),
    ...(filtros.prazo ? [{ nome: PRAZOS.find((p) => p.id === filtros.prazo)!.nome, tirar: { prazo: "" as const } }] : []),
    ...(filtros.data ? [{ nome: filtros.data.length === 7 ? nomeDoMes(`${filtros.data}-01`) : dataCurta(filtros.data), tirar: { data: "" } }] : []),
    ...(filtros.servico ? [{ nome: filtros.servico, tirar: { servico: "" } }] : []),
    ...(filtros.porte ? [{ nome: nomeDoPorte(filtros.porte), tirar: { porte: "" as const } }] : []),
    ...(filtros.forma ? [{ nome: nomeDaParte.forma(filtros.forma), tirar: { forma: "" } }] : []),
    ...(filtros.cliente.trim() ? [{ nome: `“${filtros.cliente.trim()}”`, tirar: { cliente: "" } }] : []),
  ];

  const quadros = [
    { id: "recebido" as const, nome: "Recebido", valor: total.recebido, qtd: total.qtdRecebido, cor: "bg-pago" },
    { id: "falta" as const, nome: "A receber", valor: total.falta, qtd: total.qtdFalta, cor: "bg-falta" },
  ];

  return (
    <>
      {cabecalho}

      <section aria-label="Totais" className="mt-3 rounded-3xl bg-black p-4 text-white sm:p-6">
        <div className="flex flex-wrap gap-1">
          {quadros.map((q) => (
            <button key={q.id} type="button" aria-pressed={filtros.situacao === q.id} onClick={() => mudarSituacao(filtros.situacao === q.id ? "tudo" : q.id)} className="flex-auto basis-[45%] rounded-2xl p-2.5 text-left ring-inset transition hover:bg-white/10 focus-visible:outline-white aria-pressed:bg-white/15 aria-pressed:ring-2 aria-pressed:ring-white">
              <span className="flex items-center gap-2 font-medium"><span aria-hidden="true" className={`h-3 w-3 rounded-sm ${q.cor}`} />{q.nome}</span>
              <span className="mt-1 block whitespace-nowrap font-placa text-[30px] font-bold leading-none tabular-nums sm:text-5xl">{reais(q.valor)}</span>
              <span className="mt-1.5 block text-sm text-white/75">{veiculos(q.qtd)}</span>
            </button>
          ))}
        </div>
        <div aria-hidden="true" className="mt-3 flex h-3 gap-[2px] overflow-hidden rounded-full bg-white/15">
          {quadros.map((q) => q.valor > 0 && <span key={q.id} className={q.cor} style={{ flexGrow: q.valor, flexBasis: 0 }} />)}
        </div>
        <p className="mt-2.5 text-sm text-white/85">
          Total previsto: <b className="tabular-nums text-white">{reais(total.total)}</b>
          {total.total > 0 && `, ${Math.round((total.recebido / total.total) * 100)}% já recebido`}
        </p>
      </section>

      <section aria-label="Filtros" className="mt-4">
        <div className="segmentos text-sm min-[360px]:text-[15px] [&>button]:!px-1" role="group" aria-label="Situação do pagamento">
          {SITUACOES.map((s) => <button key={s.id} type="button" aria-pressed={filtros.situacao === s.id} onClick={() => mudarSituacao(s.id)}>{s.nome}</button>)}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <select aria-label="Serviço" value={filtros.servico} onChange={(e) => mudar({ servico: e.target.value })} className="campo truncate !pl-3 !pr-8 !text-[15px]">
            <option value="">Serviços: todos</option>
            {servicos.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select aria-label="Veículo" value={filtros.porte} onChange={(e) => mudar({ porte: e.target.value as Porte | "" })} className="campo truncate !pl-3 !pr-8 !text-[15px]">
            <option value="">Veículos: todos</option>
            {portes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
          <select aria-label="Forma de pagamento" value={filtros.forma} onChange={(e) => mudar({ forma: e.target.value, ...(e.target.value && { situacao: "recebido" as const, prazo: "" as const }) })} className="campo col-span-2 truncate !pl-3 !pr-8 !text-[15px] sm:col-span-1">
            <option value="">Pagamento: todas as formas</option>
            {FORMAS_PAGAMENTO.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
            <option value={SEM_FORMA}>Não informado</option>
          </select>
          <div className="relative col-span-2 sm:col-span-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-nevoa" />
            <input type="search" aria-label="Cliente, modelo ou placa" placeholder="Cliente, modelo ou placa" value={filtros.cliente} onChange={(e) => mudar({ cliente: e.target.value })} className="campo !pl-11" />
          </div>
        </div>
      </section>

      {!vendoCancelados && (
        <div className="mt-4 grid items-start gap-3 lg:grid-cols-2">
          {emAberto.length > 0 && filtros.situacao !== "recebido" && (
            <section className="bloco lg:col-span-2">
              <h2 className="text-lg font-bold">O que falta receber</h2>
              <div className="mt-1 divide-y divide-linha lg:grid lg:grid-cols-3 lg:gap-4 lg:divide-y-0">
                {PRAZOS.map((p) => {
                  const s = somar(emAberto.filter((a) => prazoDe(a, hoje) === p.id));
                  return (
                    <button key={p.id} type="button" disabled={!s.qtd} aria-pressed={filtros.prazo === p.id} onClick={() => mudar(filtros.prazo === p.id ? { prazo: "", situacao: "tudo" } : { prazo: p.id, situacao: "falta", forma: "" })} className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left enabled:hover:bg-fundo disabled:text-nevoa aria-pressed:bg-falta-claro lg:mx-0 lg:w-auto">
                      <span>
                        <span className="block font-semibold">{p.nome}</span>
                        <span className="block text-sm text-nevoa">{s.qtd ? p.detalhe : "Nada a receber"}</span>
                      </span>
                      {s.qtd > 0 && (
                        <span className="shrink-0 text-right">
                          <span className="block font-bold tabular-nums">{reais(s.total)}</span>
                          <span className="block text-sm text-nevoa">{veiculos(s.qtd)}</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {periodo !== "dia" && inicio !== fim && barras.some((b) => b.soma.total > 0) && (
            <section className="bloco">
              <h2 className="text-lg font-bold">{periodoLongo(inicio, fim) ? "Mês a mês" : "Dia a dia"}</h2>
              <Legenda />
              <GraficoPeriodo dados={barras} hoje={hoje} escolhida={filtros.data} aoEscolher={(c) => mudar({ data: c === filtros.data ? "" : c })} />
            </section>
          )}

          {lista.length > 0 && (
            <section className={`bloco ${periodo === "dia" || inicio === fim ? "lg:col-span-2" : ""}`}>
              <h2 className="text-lg font-bold">De onde vem</h2>
              <Legenda />
              <div className="segmentos" role="group" aria-label="Separar valores por">
                <button type="button" aria-pressed={corte === "servico"} onClick={() => setCorte("servico")}>Serviço</button>
                <button type="button" aria-pressed={corte === "porte"} onClick={() => setCorte("porte")}>Veículo</button>
                <button type="button" aria-pressed={corte === "forma"} onClick={() => setCorte("forma")}>Pagamento</button>
              </div>
              {partes.length === 0 && <p className="mt-3 text-nevoa">Nada recebido com esses filtros.</p>}
              <ul className="mt-2">
                {partes.map((p) => {
                  const escolhido = filtros[corte] === p.nome;
                  return (
                    <li key={p.nome}>
                      <button
                        type="button"
                        aria-pressed={escolhido}
                        title={`Recebido ${reais(p.recebido)}, a receber ${reais(p.falta)}`}
                        onClick={() => mudar({ [corte]: escolhido ? "" : p.nome })}
                        className={`-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-2.5 text-left transition hover:bg-fundo aria-pressed:bg-cinza ${filtros[corte] && !escolhido ? "opacity-45" : ""}`}
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="font-semibold">{nomeDaParte[corte](p.nome)} <span className="text-sm font-normal text-nevoa">{veiculos(p.qtd)}</span></span>
                          <b className="shrink-0 tabular-nums">{reais(p.total)}</b>
                        </span>
                        <span aria-hidden="true" className="mt-1.5 flex h-2.5 gap-[2px]" style={{ width: `${(p.total / maiorParte) * 100}%` }}>
                          {p.recebido > 0 && <span className={`bg-pago ${p.falta > 0 ? "" : "rounded-r"}`} style={{ flexGrow: p.recebido, flexBasis: 0 }} />}
                          {p.falta > 0 && <span className="rounded-r bg-falta" style={{ flexGrow: p.falta, flexBasis: 0 }} />}
                        </span>
                        <span className="sr-only">Recebido {reais(p.recebido)}, a receber {reais(p.falta)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      <section className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-bold">Lista</h2>
          <p className="text-right tabular-nums" aria-live="polite">{veiculos(lista.length)}, <b>{reais(valorDaLista)}</b></p>
        </div>
        {ativos.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {ativos.map((f) => (
              <button key={f.nome} type="button" onClick={() => mudar(f.tirar)} aria-label={`Tirar filtro ${f.nome}`} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-tinta pl-3.5 pr-2.5 text-sm font-semibold text-white">{f.nome}<X aria-hidden="true" className="h-4 w-4" /></button>
            ))}
            <button type="button" onClick={() => mudar(SEM_FILTROS)} className="min-h-[40px] px-2 text-sm font-semibold underline underline-offset-4">Limpar filtros</button>
          </div>
        )}
        {lista.length === 0 && (
          <p className="bloco mt-3">{ativos.length ? "Nada com esses filtros. Tire algum para ver mais." : "Nenhum veículo neste período."}</p>
        )}
        {dias.map(([d, itens]) => (
          <div key={d} className="mt-4">
            <h3 className="flex items-baseline justify-between gap-3 px-1 text-sm font-semibold text-nevoa">
              <span className="first-letter:uppercase">{d === hoje ? "Hoje" : dataLonga(d)}</span>
              <span className="tabular-nums">{reais((somaPorDia.get(d) ?? []).reduce((t, a) => t + a.preco, 0))}</span>
            </h3>
            <ul className="mt-1.5 divide-y divide-linha overflow-hidden rounded-2xl bg-white">
              {itens.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => aoAbrir(a)} aria-label={`Abrir ${a.modelo}, ${a.nome}`} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-fundo focus-visible:-outline-offset-4">
                    <MiniVeiculo porte={a.porte} className="w-12 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2"><b className="break-words">{a.modelo}</b><PlacaCurta valor={a.placa} /></span>
                      <span className="block truncate text-sm text-nevoa">{dataDe(a) !== a.data_prevista && `${dataCurta(a.data_prevista)}, `}{a.hora_prevista}, {a.servico}</span>
                      <span className="block truncate text-sm text-nevoa">{a.nome}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <b className="tabular-nums">{reais(a.preco)}</b>
                      {a.status !== "entregue" && <SeloSituacao status={a.status} />}
                      <Pagamento a={a} />
                    </span>
                  </button>
                  {situacaoDe(a) === "falta" && (a.status === "pronto" || a.status === "entregue" || a.data_prevista < hoje) && (
                    <div className="px-3.5 pb-3"><button type="button" disabled={salvando === a.id} onClick={() => aoReceber(a)} className="botao-neutro !min-h-[44px] w-full">{a.status === "entregue" ? "Receber" : "Entregar e receber"}</button></div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {lista.length > limite && <button type="button" onClick={() => setLimite(limite + POR_VEZ)} className="botao-neutro mt-4 w-full">Mostrar mais ({lista.length - limite})</button>}
      </section>
    </>
  );
}

const periodoLongo = (inicio: string, fim: string) => colunas(inicio, fim)[0].length === 7;

function Legenda() {
  return (
    <p className="mb-2 mt-0.5 flex gap-4 text-sm text-nevoa">
      <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-pago" />Recebido</span>
      <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-falta" />A receber</span>
    </p>
  );
}

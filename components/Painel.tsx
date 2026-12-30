"use client";

import { CalendarDays, ChartColumn, House, LogOut, Pencil, Plus, Search, Tag } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { sair } from "@/lib/acesso";
import { atualizar, diasPendentes, listarDia, mensagemDeErro, procurar } from "@/lib/agenda";
import type { Agendamento, NovoAgendamento, Status } from "@/lib/types";
import { dataCurta, dataLonga, dataNumerica, linkWhatsApp, mensagemCliente, reais, STATUS, totais } from "@/lib/utils";
import { useHoje } from "@/lib/useHoje";
import Aviso from "./Aviso";
import Carregando from "./Carregando";
import Cartao from "./Cartao";
import EditarAgendamento from "./EditarAgendamento";
import IconeWhatsApp from "./IconeWhatsApp";
import ReceberPagamento from "./ReceberPagamento";
import Resumo from "./Resumo";
import SemanaDias from "./SemanaDias";
import TabelaPrecos from "./TabelaPrecos";

// `avisar` abre o WhatsApp do cliente. Só no fim, quando o veículo fica pronto.
const PROXIMO: Partial<Record<Status, { status: Status; botao: string; avisar?: boolean }>> = {
  agendado: { status: "confirmado", botao: "Confirmar" },
  confirmado: { status: "lavando", botao: "Começar lavagem" },
  lavando: { status: "pronto", botao: "Finalizar", avisar: true },
};

// Entregar passa pela tela de pagamento, a não ser que já esteja pago.
function proximoPasso(a: Agendamento) {
  if (a.status === "pronto") return a.pago_em ? { status: "entregue" as const, botao: "Entregar", avisar: false } : { receber: true, botao: "Entregar e receber" };
  if (a.status === "entregue" && !a.pago_em) return { receber: true, botao: "Receber" };
  return PROXIMO[a.status];
}

type Filtro = "todos" | "abertos" | "entregue" | "cancelado";
const FILTROS: { id: Filtro; nome: string }[] = [
  { id: "todos", nome: "Todos" },
  { id: "abertos", nome: "A fazer" },
  { id: "entregue", nome: "Entregues" },
  { id: "cancelado", nome: "Cancelados" },
];

// Segundos para desfazer. Só contam com o painel na tela, porque avisar abre o WhatsApp por cima.
const TEMPO_DESFAZER = 10;

type Aba = "agenda" | "resumo" | "precos";
const ABAS = [
  { id: "agenda" as const, nome: "Agenda", Icone: CalendarDays },
  { id: "resumo" as const, nome: "Resumo", Icone: ChartColumn },
  { id: "precos" as const, nome: "Preços", Icone: Tag },
];

const passaNoFiltro = (a: Agendamento, f: Filtro) =>
  f === "todos" || (f === "abertos" ? !["entregue", "cancelado"].includes(a.status) : a.status === f);

export default function Painel() {
  const [aba, setAba] = useState<Aba>("agenda");
  const hoje = useHoje();
  const [dia, setDia] = useState(hoje);
  const [ultimoHoje, setUltimoHoje] = useState(hoje);
  // Virou o dia: quem estava vendo "hoje" passa para o novo dia; outra data escolhida fica.
  if (hoje !== ultimoHoje) {
    setUltimoHoje(hoje);
    if (dia === ultimoHoje) setDia(hoje);
  }
  const [agenda, setAgenda] = useState<{ dia: string; lista: Agendamento[] } | null>(null);
  const [pendentes, setPendentes] = useState<Record<string, number>>({});
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [editando, setEditando] = useState<Agendamento | "novo" | null>(null);
  const [recebendo, setRecebendo] = useState<Agendamento | null>(null);
  const [salvando, setSalvando] = useState<Agendamento["id"] | null>(null);
  const [erro, setErro] = useState("");
  const [desfazer, setDesfazer] = useState<{ item: Agendamento; antes: Partial<NovoAgendamento>; resta: number } | null>(null);
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState<{ termo: string; lista: Agendamento[] } | null>(null);
  const [avisoManual, setAvisoManual] = useState<Agendamento | null>(null);
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarDia(dia), diasPendentes(hoje)])
      .then(([lista, dias]) => {
        if (!ativo) return;
        setAgenda({ dia, lista });
        setPendentes(dias);
        setErro("");
      })
      .catch((e) => ativo && setErro(mensagemDeErro(e)));
    return () => {
      ativo = false;
    };
  }, [dia, hoje, versao]);

  const termo = busca.trim();
  const buscando = termo.length >= 2;
  useEffect(() => {
    if (!buscando) return;
    let ativo = true;
    // Espera a pessoa parar de digitar.
    const t = setTimeout(() => {
      procurar(termo)
        .then((lista) => {
          if (!ativo) return;
          setAchados({ termo, lista });
          setErro("");
        })
        .catch((e) => ativo && setErro(mensagemDeErro(e)));
    }, 300);
    return () => {
      ativo = false;
      clearTimeout(t);
    };
  }, [termo, buscando, versao]);

  const podeDesfazer = !!desfazer;
  useEffect(() => {
    if (!podeDesfazer) return;
    const t = setInterval(() => {
      if (!document.hidden) setDesfazer((d) => (d && d.resta > 1 ? { ...d, resta: d.resta - 1 } : null));
    }, 1000);
    return () => clearInterval(t);
  }, [podeDesfazer]);

  // Novos pedidos aparecem sozinhos.
  useEffect(() => {
    const t = setInterval(recarregar, 30_000);
    window.addEventListener("focus", recarregar);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", recarregar);
    };
  }, [recarregar]);

  async function avancar(a: Agendamento, campos: Partial<NovoAgendamento>, avisar = false) {
    setSalvando(a.id);
    setErro("");
    setAvisoManual(null);
    setDesfazer(null);
    // Abre a aba já no clique: depois de esperar o banco, o navegador poderia bloquear.
    const aba = avisar ? window.open("", "_blank") : null;
    if (aba) aba.opener = null;
    try {
      const novo = await atualizar(a.id, campos, [a.status]);
      if (aba) aba.location.href = linkWhatsApp(novo.celular, mensagemCliente(novo));
      else if (avisar) setAvisoManual(novo);
      const antes = { status: a.status, ...("pago_em" in campos && { pago_em: a.pago_em, forma_pagamento: a.forma_pagamento }) };
      setDesfazer({ item: novo, antes, resta: TEMPO_DESFAZER });
      recarregar();
    } catch (e) {
      aba?.close();
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(null);
    }
  }

  async function voltarSituacao() {
    if (!desfazer) return;
    const { item, antes } = desfazer;
    setDesfazer(null);
    setAvisoManual(null);
    setErro("");
    setSalvando(item.id);
    try {
      await atualizar(item.id, antes, [item.status]);
      recarregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(null);
    }
  }

  function tentar() {
    setErro("");
    recarregar();
  }

  const carregando = buscando ? achados?.termo !== termo : agenda?.dia !== dia;
  const lista = agenda?.dia === dia ? agenda.lista : [];
  const total = totais(lista);
  const doDia = lista.filter((a) => passaNoFiltro(a, filtro));
  const visiveis = !buscando ? doDia : achados?.termo === termo ? achados.lista : [];
  const diasComPedido = Object.entries(pendentes);

  function trocarAba(nova: Aba) {
    setAba(nova);
    window.scrollTo(0, 0);
  }

  const botaoDaBarra = "flex flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold transition-colors active:bg-tinta/10";
  const barra = ({ id, nome, Icone }: (typeof ABAS)[number]) => (
    <button key={id} type="button" aria-current={aba === id ? "page" : undefined} onClick={() => trocarAba(id)} className={`${botaoDaBarra} aria-[current=page]:bg-tinta aria-[current=page]:text-white`}>
      <Icone aria-hidden="true" className="h-5 w-5" />
      {nome}
    </button>
  );

  return (
    <div data-painel className="mx-auto max-w-5xl px-4 pb-6 pt-4 sm:px-6 sm:py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{ABAS.find((x) => x.id === aba)!.nome}</h1>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setEditando("novo")} className="botao-principal !hidden sm:!inline-flex"><Plus className="h-5 w-5" /> Encaixar veículo</button>
          <button type="button" onClick={sair} className="-mr-2 inline-flex min-h-[44px] items-center gap-1.5 px-2 font-semibold text-nevoa hover:text-tinta"><LogOut aria-hidden="true" className="h-5 w-5" /> Sair</button>
        </div>
      </div>

      <div className="segmentos mt-4 !hidden max-w-md sm:!flex" role="group" aria-label="Seções do painel">
        {ABAS.map((x) => <button key={x.id} type="button" aria-pressed={aba === x.id} onClick={() => trocarAba(x.id)}>{x.nome}</button>)}
      </div>

      {/* No celular, o painel tem a própria barra. Incluir um veículo fica no centro, ao alcance do polegar. */}
      <nav aria-label="Painel" className="vidro fixed inset-x-3 bottom-[var(--barra)] z-20 mx-auto grid h-16 max-w-md grid-cols-5 gap-1 rounded-full p-1.5 sm:hidden">
        {barra(ABAS[0])}
        {barra(ABAS[1])}
        <button type="button" onClick={() => setEditando("novo")} className="flex flex-col items-center justify-center gap-0.5 rounded-full bg-vermelho text-xs font-semibold text-white active:bg-vermelho-escuro">
          <Plus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
          Encaixar
        </button>
        {barra(ABAS[2])}
        <Link href="/" className={botaoDaBarra}><House aria-hidden="true" className="h-5 w-5" />Site</Link>
      </nav>

      {aba === "resumo" && <Resumo versao={versao} aoTentar={recarregar} aoAbrir={setEditando} aoReceber={setRecebendo} salvando={salvando} />}
      {aba === "precos" && <TabelaPrecos />}

      {aba === "agenda" && <>
      <div className="relative mt-3">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-nevoa" />
        <input type="search" aria-label="Buscar por nome, celular ou placa" placeholder="Buscar nome, celular ou placa" value={busca} onChange={(e) => setBusca(e.target.value)} className="campo !pl-11" />
      </div>

      {buscando ? (
        <h2 className="mt-5 text-xl font-bold">Resultados para “{termo}”</h2>
      ) : <>

      {diasComPedido.length > 0 && (
        <div className="mt-3 rounded-2xl bg-tinta px-4 pb-2.5 pt-3 text-white">
          <p className="font-semibold">Pedidos para confirmar</p>
          <div className="rolagem mt-1">
            {diasComPedido.map(([d, n]) => (
              <button key={d} type="button" onClick={() => { setDia(d); setFiltro("todos"); }} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-full bg-white px-4 font-semibold text-tinta hover:bg-cinza-escuro focus-visible:outline-white">
                {d === hoje ? "Hoje" : dataCurta(d)} ({n})
              </button>
            ))}
          </div>
        </div>
      )}

      <SemanaDias dia={dia} hoje={hoje} pendentes={pendentes} aoMudar={setDia} />

      <h2 className="mt-5 text-xl font-bold first-letter:uppercase">{dia === hoje && "Hoje, "}{dataLonga(dia)}</h2>
      {!carregando && total.carros > 0 && (
        <>
          <p className="mt-0.5 tabular-nums"><b>{reais(total.recebido)}</b> recebidos de {reais(total.previsto)}</p>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-cinza-escuro">
            <div className="h-full rounded-full bg-pago" style={{ width: `${total.previsto ? (total.recebido / total.previsto) * 100 : 0}%` }} />
          </div>
        </>
      )}

      {lista.length > 0 && (
        <div className="rolagem mt-3" role="group" aria-label="Filtrar">
          {FILTROS.map((f) => {
            const n = lista.filter((a) => passaNoFiltro(a, f.id)).length;
            return (n > 0 || filtro === f.id) && <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className="ficha">{f.nome} <span className="tabular-nums opacity-70">{n}</span></button>;
          })}
        </div>
      )}
      </>}
      </>}

      {erro && <div className="mt-5"><Aviso aoTentar={tentar}>{erro}</Aviso></div>}
      {avisoManual && (
        <div role="alert" className="bloco mt-5 flex flex-wrap items-center gap-3">
          <p>A situação foi salva, mas o navegador bloqueou a abertura do WhatsApp.</p>
          <a href={linkWhatsApp(avisoManual.celular, mensagemCliente(avisoManual))} target="_blank" rel="noopener noreferrer" onClick={() => setAvisoManual(null)} className="botao-principal"><IconeWhatsApp /> Avisar {avisoManual.nome}</a>
        </div>
      )}
      {aba === "agenda" && <>
      {carregando && !erro && <Carregando>{buscando ? "Buscando…" : "Carregando agenda…"}</Carregando>}
      {!carregando && visiveis.length === 0 && (
        <p className="bloco mt-4">{buscando ? "Nenhum agendamento encontrado." : lista.length ? "Nenhum veículo neste filtro." : "Dia livre. Toque em “Encaixar” para incluir um veículo."}</p>
      )}

      <ul className="mt-3 grid gap-3 lg:grid-cols-2 lg:items-start">
        {visiveis.map((a) => {
          const proximo = proximoPasso(a);
          const avisar = !!proximo && "avisar" in proximo && !!proximo.avisar && !!a.celular;
          // Com três botões, "Editar" e "WhatsApp" mostram só o ícone para caber em uma linha.
          const rotulo = proximo ? "sr-only" : "";
          const secundario = `botao-neutro ${proximo ? "w-11 shrink-0 !px-0" : "flex-1"}`;
          return (
            <Cartao key={a.id} a={a} pagamento quando={buscando ? dataNumerica(a.data_prevista) : undefined}>
              {proximo && (
                <button disabled={salvando === a.id} onClick={() => ("status" in proximo ? avancar(a, { status: proximo.status }, avisar) : setRecebendo(a))} className="botao-principal flex-1 !px-3">{avisar && <IconeWhatsApp />}{proximo.botao}{avisar && " e avisar"}</button>
              )}
              <button onClick={() => setEditando(a)} className={secundario} aria-label={`Editar ${a.modelo}${a.placa && `, placa ${a.placa}`}`}><Pencil className="h-4 w-4" /> <span className={rotulo}>Editar</span></button>
              {a.celular && <a href={linkWhatsApp(a.celular, mensagemCliente(a))} target="_blank" rel="noopener noreferrer" className={secundario} aria-label={`Abrir WhatsApp de ${a.nome}`}><IconeWhatsApp /> <span className={rotulo}>WhatsApp</span></a>}
            </Cartao>
          );
        })}
      </ul>
      </>}

      {desfazer && (
        <div role="status" className="fixed inset-x-4 bottom-[calc(var(--barra)+76px)] z-10 sm:bottom-4 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-tinta px-4 py-1.5 text-white shadow-lg">
          <p>{desfazer.item.modelo}: {"pago_em" in desfazer.antes ? "pagamento recebido" : STATUS[desfazer.item.status].nome.toLowerCase()}</p>
          <button type="button" onClick={voltarSituacao} className="min-h-[48px] shrink-0 px-2 font-bold underline underline-offset-4 focus-visible:outline-white">Desfazer</button>
        </div>
      )}

      {recebendo && (
        <ReceberPagamento
          item={recebendo}
          aoFechar={() => setRecebendo(null)}
          aoConfirmar={(campos) => {
            setRecebendo(null);
            avancar(recebendo, campos);
          }}
        />
      )}

      {editando && (
        <EditarAgendamento
          item={editando === "novo" ? null : editando}
          dia={dia}
          aoFechar={() => setEditando(null)}
          aoSalvar={(novoDia) => {
            setEditando(null);
            // Quem editou pelo resumo continua nele, com os mesmos filtros.
            if (novoDia && aba !== "resumo") {
              setDia(novoDia);
              setAba("agenda");
            }
            recarregar();
          }}
        />
      )}
    </div>
  );
}

"use client";

import { ChevronLeft, ChevronRight, Pencil, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { sair } from "@/app/painel/actions";
import { atualizar, diasPendentes, listarDia, mensagemDeErro, procurar } from "@/lib/agenda";
import type { Agendamento, Status } from "@/lib/types";
import { dataCurta, dataLonga, dataNumerica, formatarCelular, linkWhatsApp, mensagemCliente, reais, somarDias, STATUS, totais } from "@/lib/utils";
import { useHoje } from "@/lib/useHoje";
import Aviso from "./Aviso";
import Carregando from "./Carregando";
import EditarAgendamento from "./EditarAgendamento";
import IconeWhatsApp from "./IconeWhatsApp";
import { Placa } from "./Placa";
import Resumo from "./Resumo";
import TabelaPrecos from "./TabelaPrecos";

// `avisar` abre o WhatsApp do cliente com a mensagem da nova situação.
const PROXIMO: Partial<Record<Status, { status: Status; botao: string; avisar?: boolean }>> = {
  agendado: { status: "confirmado", botao: "Confirmar", avisar: true },
  confirmado: { status: "lavando", botao: "Começar lavagem" },
  lavando: { status: "pronto", botao: "Finalizar", avisar: true },
  pronto: { status: "entregue", botao: "Entregar e receber" },
};

type Filtro = "todos" | "abertos" | "entregue" | "cancelado";
const FILTROS: { id: Filtro; nome: string }[] = [
  { id: "todos", nome: "Todos" },
  { id: "abertos", nome: "Em aberto" },
  { id: "entregue", nome: "Entregues" },
  { id: "cancelado", nome: "Cancelados" },
];

// Segundos para desfazer. Só contam com o painel na tela, porque avisar abre o WhatsApp por cima.
const TEMPO_DESFAZER = 10;

type Aba = "agenda" | "resumo" | "precos";
const ABAS: { id: Aba; nome: string }[] = [
  { id: "agenda", nome: "Agenda" },
  { id: "resumo", nome: "Resumo" },
  { id: "precos", nome: "Preços" },
];

export default function Painel({ comSenha }: { comSenha: boolean }) {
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
  const [salvando, setSalvando] = useState<Agendamento["id"] | null>(null);
  const [erro, setErro] = useState("");
  const [desfazer, setDesfazer] = useState<{ item: Agendamento; antes: Status; resta: number } | null>(null);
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

  async function avancar(a: Agendamento, status: Status, avisar = false) {
    setSalvando(a.id);
    setErro("");
    setAvisoManual(null);
    setDesfazer(null);
    // Abre a aba já no clique: depois de esperar o banco, o navegador poderia bloquear.
    const aba = avisar ? window.open("", "_blank") : null;
    if (aba) aba.opener = null;
    try {
      const novo = await atualizar(a.id, { status }, [a.status]);
      if (aba) aba.location.href = linkWhatsApp(novo.celular, mensagemCliente(novo));
      else if (avisar) setAvisoManual(novo);
      setDesfazer({ item: novo, antes: a.status, resta: TEMPO_DESFAZER });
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
      await atualizar(item.id, { status: antes }, [item.status]);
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
  const doDia = lista.filter((a) =>
    filtro === "todos" ? true : filtro === "abertos" ? !["entregue", "cancelado"].includes(a.status) : a.status === filtro,
  );
  const visiveis = !buscando ? doDia : achados?.termo === termo ? achados.lista : [];
  const diasComPedido = Object.entries(pendentes);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Painel</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setEditando("novo")} className="botao-principal"><Plus className="h-5 w-5" /> Encaixar carro</button>
          {comSenha && <form action={sair}><button className="min-h-[48px] px-3 font-semibold underline underline-offset-4">Sair</button></form>}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Seções do painel">
        {ABAS.map((x) => (
          <button key={x.id} aria-pressed={aba === x.id} onClick={() => setAba(x.id)} className="opcao min-h-[48px] px-5 font-semibold">{x.nome}</button>
        ))}
      </div>

      {diasComPedido.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg bg-tinta px-4 py-3 text-white">
          <p className="mr-1 font-semibold">Pedidos para confirmar:</p>
          {diasComPedido.map(([d, n]) => (
            <button key={d} onClick={() => { setDia(d); setFiltro("todos"); setBusca(""); setAba("agenda"); }} className="min-h-[40px] rounded-md bg-white px-3 font-semibold text-tinta hover:bg-cinza-escuro focus-visible:outline-white">
              {dataCurta(d)} ({n})
            </button>
          ))}
        </div>
      )}

      {aba === "agenda" && (
        <div className="relative mt-5">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-nevoa" />
          <input type="search" aria-label="Buscar por nome, celular ou placa" placeholder="Buscar por nome, celular ou placa" value={busca} onChange={(e) => setBusca(e.target.value)} className="campo !pl-11" />
        </div>
      )}

      {(aba === "resumo" || (aba === "agenda" && !buscando)) && <div className="mt-5 flex flex-wrap items-center gap-2">
        <button onClick={() => setDia(somarDias(dia, -1))} aria-label="Dia anterior" className="botao-neutro !px-3"><ChevronLeft className="h-5 w-5" /></button>
        <input type="date" aria-label="Dia da agenda" value={dia} onChange={(e) => e.target.value && setDia(e.target.value)} className="campo !w-auto" />
        <button onClick={() => setDia(somarDias(dia, 1))} aria-label="Próximo dia" className="botao-neutro !px-3"><ChevronRight className="h-5 w-5" /></button>
        <button aria-pressed={dia === hoje} onClick={() => setDia(hoje)} className="botao-neutro aria-pressed:bg-vermelho aria-pressed:text-white">{dia === hoje ? "Hoje" : "Ir para hoje"}</button>
      </div>}

      {aba === "resumo" && <Resumo dia={dia} versao={versao} aoTentar={recarregar} />}
      {aba === "precos" && <TabelaPrecos />}

      {aba === "agenda" && <>
      {buscando ? (
        <h2 className="mt-6 text-xl font-bold">Resultados para “{termo}”</h2>
      ) : <>

      <h2 className="mt-6 text-xl font-bold first-letter:uppercase">{dia === hoje && "Hoje, "}{dataLonga(dia)}</h2>
      {!carregando && <p className="mt-1">
        {total.carros === 1 ? "1 carro" : `${total.carros} carros`}, {reais(total.previsto)} previstos e {reais(total.recebido)} recebidos.
      </p>}

      <div className="mt-4 flex gap-1.5 sm:gap-2" role="group" aria-label="Filtrar">
        {FILTROS.map((f) => (
          <button key={f.id} aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className="opcao min-h-[44px] flex-auto whitespace-nowrap px-1 !text-center text-sm font-medium sm:flex-none sm:px-3.5 sm:text-base">{f.nome}</button>
        ))}
      </div>
      </>}

      {erro && <div className="mt-5"><Aviso aoTentar={tentar}>{erro}</Aviso></div>}
      {avisoManual && (
        <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-cinza px-4 py-3">
          <p>A situação foi salva, mas o navegador bloqueou a abertura do WhatsApp.</p>
          <a href={linkWhatsApp(avisoManual.celular, mensagemCliente(avisoManual))} target="_blank" rel="noopener noreferrer" onClick={() => setAvisoManual(null)} className="botao-principal"><IconeWhatsApp /> Avisar {avisoManual.nome}</a>
        </div>
      )}
      {carregando && !erro && <Carregando>{buscando ? "Buscando…" : "Carregando agenda…"}</Carregando>}
      {!carregando && visiveis.length === 0 && (
        <p className="mt-8 text-lg">{buscando ? "Nenhum agendamento encontrado." : lista.length ? "Nenhum carro neste filtro." : "Nenhum carro neste dia. Use “Encaixar carro” para incluir um."}</p>
      )}

      <ul className={`mt-5 divide-y divide-linha ${visiveis.length ? "border-t border-linha" : ""}`}>
        {visiveis.map((a) => {
          const proximo = PROXIMO[a.status];
          return (
            <li key={a.id} className="grid gap-4 py-5 md:grid-cols-[90px_1fr_auto] md:items-start">
              <p className="text-2xl font-bold tabular-nums">
                {a.hora_prevista}
                {buscando && <span className="block text-base text-nevoa">{dataNumerica(a.data_prevista)}</span>}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-3">
                <Placa valor={a.placa} />
                <div className="min-w-[200px] flex-1">
                  <p className="text-lg font-bold leading-snug">{a.modelo}</p>
                  <p>{a.servico}, {reais(a.preco)}</p>
                  <p className="text-nevoa">{a.nome}{a.celular && `, ${formatarCelular(a.celular)}`}</p>
                  {a.obs && <p className="mt-1">Obs.: {a.obs}</p>}
                  <span className={`mt-2 inline-block rounded-md px-2.5 py-1 text-sm font-semibold ${STATUS[a.status]?.cor}`}>{STATUS[a.status]?.nome ?? a.status}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 md:max-w-[250px] md:justify-end">
                {proximo && (
                  <button disabled={salvando === a.id} onClick={() => avancar(a, proximo.status, proximo.avisar && !!a.celular)} className="botao-principal w-full">{proximo.avisar && a.celular && <IconeWhatsApp />}{proximo.botao}{proximo.avisar && a.celular && " e avisar"}</button>
                )}
                <button onClick={() => setEditando(a)} className="botao-neutro flex-1 !px-3" aria-label={`Editar ${a.modelo}${a.placa && `, placa ${a.placa}`}`}><Pencil className="h-4 w-4" /> Editar</button>
                {a.celular && <a href={linkWhatsApp(a.celular, mensagemCliente(a))} target="_blank" rel="noopener noreferrer" className="botao-neutro flex-1 !px-3" aria-label={`Avisar ${a.nome} no WhatsApp`}><IconeWhatsApp /> Avisar</a>}
              </div>
            </li>
          );
        })}
      </ul>
      </>}

      {desfazer && (
        <div role="status" className="fixed inset-x-4 bottom-[calc(var(--barra)+76px)] z-10 sm:bottom-4 mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg bg-tinta px-4 py-2 text-white shadow-lg">
          <p>{desfazer.item.modelo}: {STATUS[desfazer.item.status].nome.toLowerCase()}</p>
          <button type="button" onClick={voltarSituacao} className="min-h-[48px] shrink-0 px-2 font-bold underline underline-offset-4 focus-visible:outline-white">Desfazer</button>
        </div>
      )}

      {editando && (
        <EditarAgendamento
          item={editando === "novo" ? null : editando}
          dia={dia}
          aoFechar={() => setEditando(null)}
          aoSalvar={(novoDia) => {
            setEditando(null);
            if (novoDia) {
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

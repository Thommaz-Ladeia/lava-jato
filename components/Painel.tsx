"use client";

import { ChevronLeft, ChevronRight, MessageCircle, Pencil, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { sair } from "@/app/painel/actions";
import { atualizar, diasPendentes, listarDia, mensagemDeErro } from "@/lib/agenda";
import type { Agendamento, Status } from "@/lib/types";
import { dataCurta, dataLonga, formatarCelular, hojeISO, linkWhatsApp, mensagemCliente, reais, somarDias, STATUS } from "@/lib/utils";
import Aviso from "./Aviso";
import EditarAgendamento from "./EditarAgendamento";
import { Placa } from "./Placa";

const PROXIMO: Partial<Record<Status, { status: Status; botao: string }>> = {
  agendado: { status: "confirmado", botao: "Confirmar" },
  confirmado: { status: "lavando", botao: "Começar lavagem" },
  lavando: { status: "pronto", botao: "Marcar como pronto" },
  pronto: { status: "entregue", botao: "Entregar e receber" },
};

type Filtro = "todos" | "abertos" | "entregue" | "cancelado";
const FILTROS: { id: Filtro; nome: string }[] = [
  { id: "todos", nome: "Todos" },
  { id: "abertos", nome: "Em aberto" },
  { id: "entregue", nome: "Entregues" },
  { id: "cancelado", nome: "Cancelados" },
];

const soma = (l: Agendamento[]) => l.reduce((t, a) => t + a.preco, 0);

export default function Painel() {
  const [dia, setDia] = useState(hojeISO);
  const [agenda, setAgenda] = useState<{ dia: string; lista: Agendamento[] } | null>(null);
  const [pendentes, setPendentes] = useState<Record<string, number>>({});
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [editando, setEditando] = useState<Agendamento | "novo" | null>(null);
  const [salvando, setSalvando] = useState<Agendamento["id"] | null>(null);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarDia(dia), diasPendentes(hojeISO())])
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
  }, [dia, versao]);

  // Novos pedidos aparecem sozinhos.
  useEffect(() => {
    const t = setInterval(recarregar, 30_000);
    window.addEventListener("focus", recarregar);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", recarregar);
    };
  }, [recarregar]);

  async function avancar(a: Agendamento, status: Status) {
    setSalvando(a.id);
    try {
      await atualizar(a.id, { status }, [a.status]);
      recarregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(null);
    }
  }

  const carregando = agenda?.dia !== dia;
  const lista = carregando ? [] : agenda.lista;
  const validos = lista.filter((a) => a.status !== "cancelado");
  const entregues = lista.filter((a) => a.status === "entregue");
  const visiveis = lista.filter((a) =>
    filtro === "todos" ? true : filtro === "abertos" ? !["entregue", "cancelado"].includes(a.status) : a.status === filtro,
  );
  const diasComPedido = Object.entries(pendentes);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Agenda</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setEditando("novo")} className="botao-principal"><Plus className="h-5 w-5" /> Encaixar carro</button>
          <form action={sair}><button className="min-h-[48px] px-3 font-semibold underline underline-offset-4">Sair</button></form>
        </div>
      </div>

      {diasComPedido.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg bg-[#FFF2C7] px-4 py-3">
          <p className="mr-1 font-semibold">Pedidos para confirmar:</p>
          {diasComPedido.map(([d, n]) => (
            <button key={d} onClick={() => { setDia(d); setFiltro("todos"); }} className="min-h-[40px] rounded-md bg-white px-3 font-semibold hover:bg-amarelo">
              {dataCurta(d)} ({n})
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button onClick={() => setDia(somarDias(dia, -1))} aria-label="Dia anterior" className="botao-neutro !px-3"><ChevronLeft className="h-5 w-5" /></button>
        <input type="date" aria-label="Dia da agenda" value={dia} onChange={(e) => e.target.value && setDia(e.target.value)} className="campo !w-auto" />
        <button onClick={() => setDia(somarDias(dia, 1))} aria-label="Próximo dia" className="botao-neutro !px-3"><ChevronRight className="h-5 w-5" /></button>
        {dia !== hojeISO() && <button onClick={() => setDia(hojeISO())} className="botao-neutro">Hoje</button>}
      </div>

      <h2 className="mt-6 text-xl font-bold first-letter:uppercase">{dataLonga(dia)}</h2>
      <p className="mt-1">
        {validos.length === 1 ? "1 carro" : `${validos.length} carros`}, {reais(soma(validos))} previstos e {reais(soma(entregues))} recebidos.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar">
        {FILTROS.map((f) => (
          <button key={f.id} aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className="opcao min-h-[44px] px-3.5 font-medium">{f.nome}</button>
        ))}
      </div>

      {erro && <div className="mt-5"><Aviso>{erro}</Aviso></div>}
      {carregando && !erro && <p className="mt-8" role="status">Carregando agenda…</p>}
      {!carregando && visiveis.length === 0 && (
        <p className="mt-8 text-lg">{lista.length ? "Nenhum carro neste filtro." : "Nenhum carro neste dia. Use “Encaixar carro” para incluir um."}</p>
      )}

      <ul className="mt-5 divide-y divide-[#C9DCEC] border-t border-[#C9DCEC]">
        {visiveis.map((a) => {
          const proximo = PROXIMO[a.status];
          return (
            <li key={a.id} className="grid gap-4 py-5 md:grid-cols-[70px_1fr_auto] md:items-start">
              <p className="text-2xl font-bold tabular-nums">{a.hora_prevista}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-3">
                <Placa valor={a.placa} />
                <div className="min-w-[200px] flex-1">
                  <p className="text-lg font-bold leading-snug">{a.modelo}</p>
                  <p>{a.servico}, {reais(a.preco)}</p>
                  <p className="text-nevoa">{a.nome}, {formatarCelular(a.celular)}</p>
                  {a.obs && <p className="mt-1">Obs.: {a.obs}</p>}
                  <span className={`mt-2 inline-block rounded-md px-2.5 py-1 text-sm font-semibold ${STATUS[a.status]?.cor}`}>{STATUS[a.status]?.nome ?? a.status}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 md:max-w-[250px] md:justify-end">
                {proximo && (
                  <button disabled={salvando === a.id} onClick={() => avancar(a, proximo.status)} className="botao-principal w-full">{proximo.botao}</button>
                )}
                <button onClick={() => setEditando(a)} className="botao-neutro flex-1 !px-3" aria-label={`Editar ${a.modelo}, placa ${a.placa}`}><Pencil className="h-4 w-4" /> Editar</button>
                <a href={linkWhatsApp(a.celular, mensagemCliente(a))} target="_blank" rel="noopener noreferrer" className="botao-neutro flex-1 !px-3" aria-label={`Avisar ${a.nome} no WhatsApp`}><MessageCircle className="h-4 w-4" /> Avisar</a>
              </div>
            </li>
          );
        })}
      </ul>

      {editando && (
        <EditarAgendamento
          item={editando === "novo" ? null : editando}
          dia={dia}
          aoFechar={() => setEditando(null)}
          aoSalvar={(novoDia) => {
            setEditando(null);
            if (novoDia) setDia(novoDia);
            recarregar();
          }}
        />
      )}
    </div>
  );
}

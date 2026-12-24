"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buscarDoCliente, cancelar, mensagemDeErro, remarcar } from "@/lib/agenda";
import type { Agendamento, Status } from "@/lib/types";
import { dataLonga, esquecerCliente, formatarCelular, guardarCliente, lerCliente, reais, soDigitos, STATUS } from "@/lib/utils";
import Aviso from "./Aviso";
import Carregando from "./Carregando";
import Dialogo from "./Dialogo";
import EscolherHorario from "./EscolherHorario";
import { Placa } from "./Placa";

const PODE_MUDAR: Status[] = ["agendado", "confirmado"];

export default function MeusAgendamentos() {
  const [celular, setCelular] = useState(() => formatarCelular(lerCliente().celular));
  // O celular da lista mostrada; o do campo pode já ter sido alterado.
  const [celularDaLista, setCelularDaLista] = useState(() => lerCliente().celular);
  const [lista, setLista] = useState<Agendamento[] | null>(null);
  const [erro, setErro] = useState("");
  const [buscando, setBuscando] = useState(() => !!lerCliente().celular);
  const [ocupado, setOcupado] = useState(false);
  const [acao, setAcao] = useState<{ tipo: "remarcar" | "cancelar"; item: Agendamento } | null>(null);
  const [nova, setNova] = useState({ data: "", hora: "" });
  const [erroAcao, setErroAcao] = useState("");

  // Quem já agendou neste aparelho vê a lista sem precisar digitar.
  useEffect(() => {
    const c = lerCliente();
    if (!c.celular) return;
    buscarDoCliente(c.celular).then(setLista).catch((e) => setErro(mensagemDeErro(e))).finally(() => setBuscando(false));
  }, []);

  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    const numero = soDigitos(celular);
    if (numero.length < 10) return setErro("Digite o celular com DDD.");
    setErro("");
    setLista(null);
    setBuscando(true);
    try {
      setLista(await buscarDoCliente(numero));
      setCelularDaLista(numero);
      guardarCliente({ celular: numero });
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setBuscando(false);
    }
  }

  function abrir(tipo: "remarcar" | "cancelar", item: Agendamento) {
    setErroAcao("");
    setNova({ data: "", hora: "" });
    setAcao({ tipo, item });
  }

  async function concluir() {
    if (!acao) return;
    setErroAcao("");
    setOcupado(true);
    try {
      const { id } = acao.item;
      let mudanca: Partial<Agendamento>;
      if (acao.tipo === "cancelar") {
        await cancelar(id, celularDaLista);
        mudanca = { status: "cancelado" };
      } else {
        await remarcar(id, celularDaLista, nova.data, nova.hora);
        mudanca = { data_prevista: nova.data, hora_prevista: nova.hora, status: "agendado" };
      }
      setLista((l) => l?.map((a) => (a.id === id ? { ...a, ...mudanca } : a)) ?? null);
      setAcao(null);
    } catch (e) {
      setErroAcao(mensagemDeErro(e));
    } finally {
      setOcupado(false);
    }
  }

  function trocar() {
    esquecerCliente();
    setCelular("");
    setLista(null);
    setErro("");
  }

  return (
    <>
      <p className="mt-2 text-lg">Use o celular que você informou ao agendar.</p>
      <form onSubmit={buscar} noValidate className="mt-6 grid gap-4 rounded-2xl bg-cinza p-5 sm:grid-cols-2 sm:items-end">
        <div>
          <label htmlFor="busca-celular" className="rotulo">Celular</label>
          <input id="busca-celular" type="tel" inputMode="numeric" placeholder="(77) 99999-9999" value={celular} onChange={(e) => setCelular(formatarCelular(e.target.value))} className="campo" />
        </div>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button disabled={buscando} className="botao-principal">{buscando ? "Buscando…" : "Buscar horários"}</button>
          {celular && <button type="button" disabled={buscando} onClick={trocar} className="min-h-[48px] px-2 font-semibold underline underline-offset-4">Usar outros dados</button>}
        </div>
      </form>
      {erro && <div className="mt-5"><Aviso>{erro}</Aviso></div>}

      {buscando && <Carregando>Buscando seus horários…</Carregando>}

      {lista?.length === 0 && (
        <p className="mt-8 text-lg">
          Nenhum horário para esse celular. <Link href="/" className="font-semibold text-vermelho underline underline-offset-4">Agendar uma lavagem</Link>
        </p>
      )}

      <ul className="mt-6 divide-y divide-linha">
        {lista?.map((a) => (
          <li key={a.id} className="py-6">
            <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
              <Placa valor={a.placa} />
              <div className="min-w-[200px] flex-1">
                <p className="text-lg font-bold">{a.servico}</p>
                <p>{a.modelo}</p>
                <p className="first-letter:uppercase">{dataLonga(a.data_prevista)}, às {a.hora_prevista}</p>
                <p>{reais(a.preco)}{a.status === "agendado" && " previsto"}</p>
              </div>
              <span className={`rounded-md px-2.5 py-1 text-sm font-semibold ${STATUS[a.status]?.cor}`}>{STATUS[a.status]?.nome ?? a.status}</span>
            </div>
            {PODE_MUDAR.includes(a.status) && (
              <div className="mt-4 flex gap-3">
                <button onClick={() => abrir("remarcar", a)} className="botao-neutro">Remarcar</button>
                <button onClick={() => abrir("cancelar", a)} className="botao text-vermelho-escuro hover:bg-vermelho-claro">Cancelar</button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {acao && (
        <Dialogo titulo={acao.tipo === "cancelar" ? "Cancelar este horário?" : "Escolha outro horário"} aoFechar={() => setAcao(null)}>
          {acao.tipo === "remarcar" ? (
            <>
              <p className="-mt-3 mb-5">O lava-jato vai confirmar o novo horário.</p>
              <EscolherHorario data={nova.data} hora={nova.hora} aoMudar={(data, hora) => setNova({ data, hora })} />
            </>
          ) : (
            <p>{acao.item.servico}, {dataLonga(acao.item.data_prevista)}, às {acao.item.hora_prevista}.</p>
          )}
          {erroAcao && <div className="mt-4"><Aviso>{erroAcao}</Aviso></div>}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setAcao(null)} className="botao-neutro">Manter como está</button>
            <button type="button" onClick={concluir} disabled={ocupado || (acao.tipo === "remarcar" && !nova.hora)} className={acao.tipo === "cancelar" ? "botao-perigo" : "botao-principal"}>
              {acao.tipo === "cancelar" ? "Cancelar horário" : "Remarcar"}
            </button>
          </div>
        </Dialogo>
      )}
    </>
  );
}

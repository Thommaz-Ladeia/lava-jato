"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { criar, mensagemDeErro } from "@/lib/agenda";
import { PORTES, SERVICOS, WHATSAPP } from "@/lib/config";
import type { Agendamento, Porte } from "@/lib/types";
import { celularValido, dataLonga, faixaDePreco, formatarCelular, guardarCliente, guardarRascunho, horariosDoDia, lerCliente, lerRascunho, linkWhatsApp, mensagemPedido, placaValida, reais, soDigitos, type Rascunho } from "@/lib/utils";
import Aviso from "./Aviso";
import Carro from "./Carro";
import EscolherHorario from "./EscolherHorario";
import { CampoPlaca, Placa } from "./Placa";
import { useNoNavegador } from "./SoNoNavegador";

const PASSOS = ["Qual é o seu carro?", "O que vamos fazer?", "Quando fica bom?", "Quem vai trazer?"];

const SEM_DADOS = { nome: "", celular: "", placa: "", modelo: "", obs: "" };

type Props = { porteInicial?: Porte; servicoInicial?: string };

// Cada passo é uma entrada no histórico, para o "voltar" do celular voltar um passo.
const passoNoHistorico = (): number | undefined => window.history.state?.passo;

/** O servidor não conhece o rascunho: o formulário recomeça com ele assim que abre no navegador. */
export default function Agendar(props: Props) {
  const noNavegador = useNoNavegador();
  return <Formulario key={String(noNavegador)} {...props} noNavegador={noNavegador} />;
}

function Formulario({ porteInicial, servicoInicial, noNavegador }: Props & { noNavegador: boolean }) {
  const passoInicial = porteInicial && servicoInicial ? 2 : 0;
  const [inicio] = useState<{ passo: number; r: Partial<Rascunho> }>(() => {
    const r = (noNavegador && lerRascunho()) || {};
    const passo = noNavegador ? passoNoHistorico() : undefined;
    // Quem acabou de chegar pela página de preços usa o serviço que tocou lá, não o rascunho.
    if (passo === undefined && passoInicial) return { passo: passoInicial, r: { ...r, porte: porteInicial, servicoId: servicoInicial } };
    return { passo: passo ?? 0, r };
  });
  const [passoPedido, setPasso] = useState(inicio.passo);
  const [porte, setPorte] = useState<Porte | undefined>(inicio.r.porte);
  const [servicoId, setServicoId] = useState(inicio.r.servicoId);
  const [data, setData] = useState(inicio.r.data ?? "");
  const [hora, setHora] = useState(inicio.r.hora ?? "");
  const [dados, setDados] = useState({ ...SEM_DADOS, ...inicio.r.dados });
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState<Agendamento | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  const servico = SERVICOS.find((s) => s.id === servicoId);
  const preco = servico && porte ? servico.precos[porte] : 0;
  // Nunca mostra um passo sem as escolhas dos anteriores.
  const limite = !porte ? 0 : !servico ? 1 : !data || !hora ? 2 : 3;
  const passo = Math.min(passoPedido, limite);
  const pronto = [!!porte, !!servico, !!data && !!hora, true][passo];

  useEffect(() => {
    if (noNavegador) guardarRascunho({ porte, servicoId, data, hora, dados });
  }, [noNavegador, porte, servicoId, data, hora, dados]);

  useEffect(() => {
    const aoVoltar = () => {
      setErro("");
      setFeito(null);
      setPasso(passoNoHistorico() ?? passoInicial);
      requestAnimationFrame(() => titulo.current?.focus());
    };
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, [passoInicial]);

  function voltar() {
    if (window.history.state?.anterior === passo - 1) return window.history.back();
    // Chegou direto neste passo: não há passo anterior no histórico.
    window.history.replaceState({ passo: passo - 1 }, "");
    setErro("");
    setPasso(passo - 1);
    requestAnimationFrame(() => titulo.current?.focus());
  }

  function avancar() {
    const n = passo + 1;
    setErro("");
    if (n === 3 && !dados.celular && !dados.nome) {
      const c = lerCliente();
      setDados((d) => ({ ...d, ...c, celular: formatarCelular(c.celular) }));
    }
    window.history.pushState({ passo: n, anterior: passo }, "");
    setPasso(n);
    // Leva o leitor de tela e a rolagem para o início do novo passo.
    requestAnimationFrame(() => titulo.current?.focus());
  }

  const campo = (nome: keyof typeof dados) => ({
    id: nome,
    value: dados[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDados((d) => ({ ...d, [nome]: e.target.value })),
  });

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (passo < 3) return pronto ? avancar() : undefined;
    if (!porte || !servico) return;
    const nome = dados.nome.trim();
    const modelo = dados.modelo.trim();
    const celular = soDigitos(dados.celular);
    if (!nome || !modelo) return setErro("Preencha seu nome e o modelo do carro.");
    if (!celularValido(celular)) return setErro("Confira o celular. Use o DDD e o número completo, como (77) 98888-1234.");
    if (!placaValida(dados.placa)) return setErro("Confira a placa. Ela tem 3 letras e 4 caracteres, como ABC1D23 ou ABC1234.");
    if (!horariosDoDia(data).includes(hora)) return setErro("Esse horário já passou. Volte e escolha outro.");

    setErro("");
    setEnviando(true);
    try {
      const salvo = await criar({
        nome, modelo, celular, porte, preco,
        placa: dados.placa,
        servico: servico.nome,
        data_prevista: data,
        hora_prevista: hora,
        status: "agendado",
        obs: dados.obs.trim(),
      });
      guardarCliente({ nome, modelo, celular, placa: dados.placa });
      setFeito(salvo);
      // Limpa já aqui: voltar depois de enviar não pode repetir o pedido.
      setServicoId(undefined);
      setData("");
      setHora("");
      setDados(SEM_DADOS);
      window.scrollTo(0, 0);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  function recomecar() {
    window.history.replaceState({ passo: 0 }, "");
    setFeito(null);
    setPasso(0);
  }

  if (feito) {
    return (
      <div className="mx-auto max-w-xl px-4 py-8 sm:py-14">
        <div className="rounded-2xl bg-tinta px-6 pt-6"><Carro porte={feito.porte} servico={SERVICOS.find((s) => s.nome === feito.servico)?.id} className="mx-auto w-full max-w-sm" /></div>
        <h1 className="mt-7 text-3xl font-bold" role="status">Pedido enviado</h1>
        <p className="mt-2 text-lg">O lava-jato vai confirmar o horário e o valor. Os dois ainda podem mudar.</p>
        <div className="mt-6 flex flex-wrap items-center gap-5 border-y border-linha py-5">
          <Placa valor={feito.placa} />
          <div>
            <p className="font-bold">{feito.servico}</p>
            <p className="first-letter:uppercase">{dataLonga(feito.data_prevista)}, às {feito.hora_prevista}</p>
            <p>{reais(feito.preco)} previsto</p>
          </div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <a href={linkWhatsApp(WHATSAPP, mensagemPedido(feito))} target="_blank" rel="noopener noreferrer" className="botao-principal">Enviar no WhatsApp</a>
          <Link href="/meus-agendamentos" className="botao-neutro">Ver meus horários</Link>
        </div>
        <button type="button" onClick={recomecar} className="mt-3 min-h-[48px] w-full font-semibold underline underline-offset-4">Agendar outro carro</button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} onChange={() => setErro("")} noValidate className="mx-auto max-w-6xl lg:grid lg:min-h-[640px] lg:grid-cols-[5fr_6fr] lg:gap-10 lg:p-6">
      <section className="flex flex-col justify-between bg-tinta px-4 pb-3 pt-5 text-white sm:px-6 lg:rounded-2xl lg:p-10">
        <h1 className="max-w-[15ch] text-[32px] font-bold leading-[1.08] sm:text-5xl">Deixe a sujeira com a gente</h1>
        <Carro porte={porte ?? "hatch"} servico={servicoId} className="mx-auto -mb-1 w-full max-w-[300px] lg:max-w-none" />
      </section>

      <section className="flex flex-col px-4 pt-6 sm:px-6 lg:px-0 lg:pt-4">
        <p className="text-sm font-medium text-nevoa">Passo {passo + 1} de {PASSOS.length}</p>
        <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
          {PASSOS.map((p, i) => <span key={p} className={`h-1.5 rounded-full ${i <= passo ? "bg-vermelho" : "bg-cinza"}`} />)}
        </div>
        <h2 ref={titulo} tabIndex={-1} className="mb-5 mt-5 scroll-mt-4 text-[26px] font-bold leading-tight focus:outline-none">{PASSOS[passo]}</h2>

        <div className="flex-1 pb-8">
          {passo === 0 && (
            <div className="grid gap-3">
              {PORTES.map((p) => (
                <button key={p.id} type="button" aria-pressed={porte === p.id} onClick={() => setPorte(p.id)} className="opcao px-4 py-3.5">
                  <span className="block text-lg font-bold">{p.nome}</span>
                  <span className="block text-nevoa">{p.exemplo}</span>
                  <span className="mt-1 block font-semibold">{faixaDePreco(p.id)}</span>
                </button>
              ))}
            </div>
          )}

          {passo === 1 && porte && (
            <div className="grid gap-3">
              {SERVICOS.map((s) => (
                <button key={s.id} type="button" aria-pressed={servicoId === s.id} onClick={() => setServicoId(s.id)} className="opcao flex items-start justify-between gap-4 px-4 py-3.5">
                  <span>
                    <span className="block text-lg font-bold">{s.nome}</span>
                    <span className="block">{s.descricao}</span>
                    <span className="block text-sm text-nevoa">Leva {s.duracao}</span>
                  </span>
                  <span className="shrink-0 text-lg font-bold">{reais(s.precos[porte])}</span>
                </button>
              ))}
            </div>
          )}

          {passo === 2 && (
            <>
              <p className="-mt-2 mb-5">O horário é uma previsão. O lava-jato confirma ou ajusta para encaixar seu carro.</p>
              <EscolherHorario data={data} hora={hora} aoMudar={(d, h) => { setData(d); setHora(h); }} />
            </>
          )}

          {passo === 3 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="nome" className="rotulo">Seu nome</label><input {...campo("nome")} autoComplete="name" required className="campo" /></div>
              <div>
                <label htmlFor="celular" className="rotulo">Celular com WhatsApp</label>
                <input id="celular" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="(77) 99999-9999" value={dados.celular} onChange={(e) => setDados((d) => ({ ...d, celular: formatarCelular(e.target.value) }))} required className="campo" />
              </div>
              <CampoPlaca id="placa" valor={dados.placa} aoMudar={(placa) => setDados((d) => ({ ...d, placa }))} />
              <div><label htmlFor="modelo" className="rotulo">Modelo do carro</label><input {...campo("modelo")} placeholder="Onix prata" required className="campo" /></div>
              <div className="sm:col-span-2"><label htmlFor="obs" className="rotulo">Observação (opcional)</label><input {...campo("obs")} placeholder="Mancha no banco de trás" className="campo" /></div>
              <p className="border-t border-linha pt-4 sm:col-span-2">
                {servico?.nome}, <span>{dataLonga(data)}</span>, às {hora}.
              </p>
            </div>
          )}
          {erro && <div className="mt-5"><Aviso>{erro}</Aviso></div>}
        </div>

        <div className="sticky bottom-[calc(var(--barra)+72px)] z-10 -mx-1 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-linha bg-white px-3 py-2.5 shadow-lg sm:bottom-0 sm:-mx-6 sm:flex-nowrap sm:rounded-none sm:border-x-0 sm:border-b-0 sm:px-6 sm:py-3 sm:shadow-none lg:mx-0 lg:px-0">
          {/* No celular: "Voltar" e preço em cima, botão principal na largura toda. */}
          <div className={`order-2 ml-auto leading-tight sm:order-none sm:ml-0 sm:mr-auto sm:block ${preco > 0 ? "" : "hidden"}`}>
            {preco > 0 && (
              <>
                <span className="mr-2 text-sm text-nevoa sm:mr-0 sm:block">Preço previsto</span>
                <strong className="text-xl">{reais(preco)}</strong>
              </>
            )}
          </div>
          {passo > 0 && <button type="button" onClick={voltar} className="botao-neutro order-1 !min-h-[44px] !px-4 sm:order-none sm:!min-h-[48px]">Voltar</button>}
          <button type="submit" disabled={!pronto || enviando} className="botao-principal order-3 !min-h-[56px] w-full !text-lg sm:order-none sm:!min-h-[48px] sm:w-auto sm:!text-base">
            {passo < 3 ? "Continuar" : enviando ? "Enviando…" : "Pedir horário"}
          </button>
        </div>
      </section>
    </form>
  );
}

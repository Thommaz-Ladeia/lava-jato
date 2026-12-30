"use client";

import { useState } from "react";
import { atualizar, criar, excluir, mensagemDeErro } from "@/lib/agenda";
import { FORMAS_PAGAMENTO, HORARIOS, SERVICOS } from "@/lib/config";
import type { Agendamento, NovoAgendamento, Porte, Status } from "@/lib/types";
import { celularValido, formatarCelular, hojeISO, placaValida, precoPrevisto, servicosDoPorte, soDigitos, STATUS } from "@/lib/utils";
import Aviso from "./Aviso";
import Dialogo from "./Dialogo";
import EscolherPorte from "./EscolherPorte";
import { CampoPlaca } from "./Placa";

type Props = { item: Agendamento | null; dia: string; aoFechar: () => void; aoSalvar: (dia?: string) => void };

// Quem é encaixado hoje costuma já estar na porta: começa na hora de agora.
const horaInicial = (dia: string) => (dia === hojeISO() ? new Date().toTimeString().slice(0, 5) : HORARIOS[0]);

/** O lava-jato define aqui o horário e o preço finais, sem restrição de grade. */
export default function EditarAgendamento({ item, dia, aoFechar, aoSalvar }: Props) {
  const [f, setF] = useState<NovoAgendamento>(() => {
    if (item) {
      const { id, ...campos } = item;
      void id; // o id nunca é regravado
      return { ...campos, celular: formatarCelular(item.celular) };
    }
    return {
      nome: "", celular: "", placa: "", modelo: "", porte: "hatch",
      servico: SERVICOS[0].nome, data_prevista: dia, hora_prevista: horaInicial(dia),
      preco: precoPrevisto(SERVICOS[0].nome, "hatch"), status: "confirmado", obs: "", pago_em: "", forma_pagamento: "",
    };
  });
  const [preco, setPreco] = useState(() => f.preco.toFixed(2).replace(".", ","));
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  const mudar = (campos: Partial<NovoAgendamento>) => setF((a) => ({ ...a, ...campos }));

  function mudarServico(nome: string, porte: Porte) {
    // Um serviço que não existe para o novo tipo dá lugar ao primeiro da lista dele.
    const conhecido = SERVICOS.some((s) => s.nome === nome);
    const servico = conhecido && !servicosDoPorte(porte).some((s) => s.nome === nome) ? servicosDoPorte(porte)[0].nome : nome;
    mudar({ servico, porte });
    const p = precoPrevisto(servico, porte);
    if (p) setPreco(p.toFixed(2).replace(".", ","));
  }

  async function executar(tarefa: () => Promise<unknown>, novoDia?: string) {
    setErro("");
    setOcupado(true);
    try {
      await tarefa();
      aoSalvar(novoDia);
    } catch (e) {
      setErro(mensagemDeErro(e));
      setOcupado(false);
    }
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    // "1.250,00" vira 1250.00; "80.50" continua 80.50
    const valor = Number(preco.includes(",") ? preco.replace(/\./g, "").replace(",", ".") : preco);
    const celular = soDigitos(f.celular);
    if (!f.nome.trim() || !f.modelo.trim()) return setErro("Preencha o nome e o modelo do veículo.");
    // Opcional. Um número antigo que não mudou não impede salvar.
    if (celular && celular !== item?.celular && !celularValido(celular)) return setErro("Confira o celular com DDD ou deixe em branco.");
    if (!placaValida(f.placa)) return setErro("Confira a placa, por exemplo ABC1D23.");
    if (!f.data_prevista || !f.hora_prevista) return setErro("Escolha o dia e o horário.");
    if (!preco.trim() || !Number.isFinite(valor) || valor < 0) return setErro("Digite um preço válido, por exemplo 80,00.");
    if (f.pago_em > hojeISO()) return setErro("A data do pagamento não pode ser no futuro.");
    const { pago_em, forma_pagamento, ...resto } = f;
    // Só grava o pagamento quando ele muda.
    const mudouPagamento = pago_em !== (item?.pago_em ?? "") || forma_pagamento !== (item?.forma_pagamento ?? "");
    const campos = { ...resto, ...(mudouPagamento && { pago_em, forma_pagamento }), celular, preco: valor, nome: f.nome.trim(), modelo: f.modelo.trim(), obs: f.obs.trim() };
    executar(() => (item ? atualizar(item.id, campos, [item.status]) : criar(campos)), f.data_prevista);
  }

  const servicos = servicosDoPorte(f.porte);
  const servicoAntigo = !servicos.some((s) => s.nome === f.servico);

  return (
    <Dialogo titulo={item ? "Editar agendamento" : "Encaixar veículo"} aoFechar={aoFechar}>
      <form onSubmit={salvar} noValidate className="grid grid-cols-2 gap-4">
        <div className="col-span-2"><EscolherPorte valor={f.porte} aoMudar={(p) => mudarServico(f.servico, p)} /></div>
        <div>
          <label htmlFor="e-data" className="rotulo">Dia</label>
          <input id="e-data" type="date" value={f.data_prevista} onChange={(e) => mudar({ data_prevista: e.target.value })} className="campo" />
        </div>
        <div>
          <label htmlFor="e-hora" className="rotulo">Horário</label>
          <input id="e-hora" type="time" value={f.hora_prevista} onChange={(e) => mudar({ hora_prevista: e.target.value })} className="campo" />
        </div>
        <div className="col-span-2">
          <label htmlFor="e-servico" className="rotulo">Serviço</label>
          <select id="e-servico" value={f.servico} onChange={(e) => mudarServico(e.target.value, f.porte)} className="campo">
            {servicoAntigo && <option>{f.servico}</option>}
            {servicos.map((s) => <option key={s.id}>{s.nome}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="e-preco" className="rotulo">Preço (R$)</label>
          <input id="e-preco" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} className="campo" />
        </div>
        <div>
          <label htmlFor="e-status" className="rotulo">Situação</label>
          <select id="e-status" value={f.status} onChange={(e) => mudar({ status: e.target.value as Status })} className="campo">
            {Object.entries(STATUS).map(([id, s]) => <option key={id} value={id}>{s.nome}</option>)}
          </select>
        </div>
        <div className={f.pago_em ? "" : "col-span-2"}>
          <label htmlFor="e-forma" className="rotulo">Pagamento</label>
          <select
            id="e-forma"
            value={f.pago_em ? f.forma_pagamento || "sem" : ""}
            onChange={(e) => {
              const forma = e.target.value;
              mudar(forma ? { forma_pagamento: forma === "sem" ? "" : forma, pago_em: f.pago_em || hojeISO() } : { forma_pagamento: "", pago_em: "" });
            }}
            className="campo truncate"
          >
            <option value="">Ainda não recebi</option>
            {FORMAS_PAGAMENTO.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            {item?.pago_em && !item.forma_pagamento && <option value="sem">Não informado</option>}
          </select>
        </div>
        {f.pago_em && (
          <div>
            <label htmlFor="e-pago" className="rotulo">Pago em</label>
            <input id="e-pago" type="date" max={hojeISO()} value={f.pago_em} onChange={(e) => e.target.value && mudar({ pago_em: e.target.value })} className="campo" />
          </div>
        )}
        <div className="col-span-2 sm:col-span-1"><CampoPlaca id="e-placa" valor={f.placa} aoMudar={(placa) => mudar({ placa })} /></div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="e-modelo" className="rotulo">{f.porte === "moto" ? "Modelo da moto" : "Modelo do carro"}</label>
          <input id="e-modelo" value={f.modelo} onChange={(e) => mudar({ modelo: e.target.value })} className="campo" />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="e-nome" className="rotulo">Cliente</label>
          <input id="e-nome" value={f.nome} onChange={(e) => mudar({ nome: e.target.value })} className="campo" />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="e-celular" className="rotulo">Celular (opcional)</label>
          <input id="e-celular" type="tel" value={f.celular} onChange={(e) => mudar({ celular: formatarCelular(e.target.value) })} className="campo" />
        </div>
        <div className="col-span-2">
          <label htmlFor="e-obs" className="rotulo">Observação</label>
          <input id="e-obs" value={f.obs} onChange={(e) => mudar({ obs: e.target.value })} className="campo" />
        </div>
        {erro && <div className="col-span-2"><Aviso>{erro}</Aviso></div>}
        <button disabled={ocupado} className="botao-principal col-span-2 !min-h-[48px]">{item ? "Salvar alterações" : "Encaixar veículo"}</button>
      </form>
      {item && (
        <div className="mt-3">
          {confirmarExclusao ? (
            <div className="grid gap-3 rounded-lg bg-vermelho-claro p-4">
              <p>Excluir apaga o registro para sempre. Para manter o histórico, mude a situação para “Cancelado”.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={ocupado} onClick={() => executar(() => excluir(item.id))} className="botao-perigo">Excluir para sempre</button>
                <button type="button" onClick={() => setConfirmarExclusao(false)} className="botao-neutro">Manter</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmarExclusao(true)} className="min-h-[48px] w-full font-semibold text-vermelho-escuro underline underline-offset-4">Excluir agendamento</button>
          )}
        </div>
      )}
    </Dialogo>
  );
}

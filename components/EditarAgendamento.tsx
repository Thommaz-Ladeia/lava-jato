"use client";

import { useState } from "react";
import { atualizar, criar, excluir, mensagemDeErro } from "@/lib/agenda";
import { HORARIOS, PORTES, SERVICOS } from "@/lib/config";
import type { Agendamento, NovoAgendamento, Porte, Status } from "@/lib/types";
import { celularValido, formatarCelular, placaValida, precoPrevisto, soDigitos, STATUS } from "@/lib/utils";
import Aviso from "./Aviso";
import Dialogo from "./Dialogo";
import { CampoPlaca } from "./Placa";

type Props = { item: Agendamento | null; dia: string; aoFechar: () => void; aoSalvar: (dia?: string) => void };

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
      servico: SERVICOS[0].nome, data_prevista: dia, hora_prevista: HORARIOS[0],
      preco: SERVICOS[0].precos.hatch, status: "confirmado", obs: "",
    };
  });
  const [preco, setPreco] = useState(() => f.preco.toFixed(2).replace(".", ","));
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  const mudar = (campos: Partial<NovoAgendamento>) => setF((a) => ({ ...a, ...campos }));

  function mudarServico(servico: string, porte: Porte) {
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
    if (!f.nome.trim() || !f.modelo.trim()) return setErro("Preencha o nome e o modelo do carro.");
    // Opcional. Um número antigo que não mudou não impede salvar.
    if (celular && celular !== item?.celular && !celularValido(celular)) return setErro("Confira o celular com DDD ou deixe em branco.");
    if (!placaValida(f.placa)) return setErro("Confira a placa, por exemplo ABC1D23.");
    if (!f.data_prevista || !f.hora_prevista) return setErro("Escolha o dia e o horário.");
    if (!preco.trim() || !Number.isFinite(valor) || valor < 0) return setErro("Digite um preço válido, por exemplo 80,00.");
    const campos = { ...f, celular, preco: valor, nome: f.nome.trim(), modelo: f.modelo.trim(), obs: f.obs.trim() };
    executar(() => (item ? atualizar(item.id, campos, [item.status]) : criar(campos)), f.data_prevista);
  }

  const servicoAntigo = !SERVICOS.some((s) => s.nome === f.servico);

  return (
    <Dialogo titulo={item ? "Editar agendamento" : "Encaixar carro"} aoFechar={aoFechar}>
      <form onSubmit={salvar} noValidate className="grid grid-cols-2 gap-4">
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="e-data" className="rotulo">Dia previsto</label>
          <input id="e-data" type="date" value={f.data_prevista} onChange={(e) => mudar({ data_prevista: e.target.value })} className="campo" />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="e-hora" className="rotulo">Horário previsto</label>
          <input id="e-hora" type="time" value={f.hora_prevista} onChange={(e) => mudar({ hora_prevista: e.target.value })} className="campo" />
        </div>
        <div className="col-span-2">
          <label htmlFor="e-servico" className="rotulo">Serviço</label>
          <select id="e-servico" value={f.servico} onChange={(e) => mudarServico(e.target.value, f.porte)} className="campo">
            {servicoAntigo && <option>{f.servico}</option>}
            {SERVICOS.map((s) => <option key={s.id}>{s.nome}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="e-porte" className="rotulo">Porte</label>
          <select id="e-porte" value={f.porte} onChange={(e) => mudarServico(f.servico, e.target.value as Porte)} className="campo">
            {PORTES.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="e-preco" className="rotulo">Preço (R$)</label>
          <input id="e-preco" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} className="campo" />
        </div>
        <div className="col-span-2">
          <label htmlFor="e-status" className="rotulo">Situação</label>
          <select id="e-status" value={f.status} onChange={(e) => mudar({ status: e.target.value as Status })} className="campo">
            {Object.entries(STATUS).map(([id, s]) => <option key={id} value={id}>{s.nome}</option>)}
          </select>
        </div>
        <div className="col-span-2 sm:col-span-1"><CampoPlaca id="e-placa" valor={f.placa} aoMudar={(placa) => mudar({ placa })} /></div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="e-modelo" className="rotulo">Modelo do carro</label>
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
        <button disabled={ocupado} className="botao-principal col-span-2">{item ? "Salvar alterações" : "Encaixar carro"}</button>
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

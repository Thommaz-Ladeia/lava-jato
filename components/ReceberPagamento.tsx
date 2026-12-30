"use client";

import { useState } from "react";
import { FORMAS_PAGAMENTO } from "@/lib/config";
import type { Agendamento, NovoAgendamento } from "@/lib/types";
import { hojeISO, reais } from "@/lib/utils";
import Dialogo from "./Dialogo";

type Props = { item: Agendamento; aoFechar: () => void; aoConfirmar: (campos: Partial<NovoAgendamento>) => void };

/** Forma e data do pagamento, na hora de entregar ou depois. */
export default function ReceberPagamento({ item, aoFechar, aoConfirmar }: Props) {
  const [forma, setForma] = useState("");
  const [data, setData] = useState(hojeISO);
  const entregue = item.status === "entregue";
  return (
    <Dialogo titulo={`Receber ${reais(item.preco)}`} aoFechar={aoFechar}>
      <p className="-mt-3">{item.modelo}, {item.nome}. {item.servico}.</p>
      <fieldset className="mt-5">
        <legend className="rotulo">Forma de pagamento</legend>
        <div className="grid grid-cols-2 gap-2">
          {FORMAS_PAGAMENTO.map((f) => (
            <button key={f.id} type="button" aria-pressed={forma === f.id} onClick={() => setForma(f.id)} className="opcao min-h-[46px] !rounded-full !text-center font-semibold">{f.nome}</button>
          ))}
        </div>
      </fieldset>
      <label htmlFor="r-data" className="rotulo mt-4">Data do pagamento</label>
      <input id="r-data" type="date" max={hojeISO()} value={data} onChange={(e) => setData(e.target.value)} className="campo" />
      <button type="button" disabled={!forma || !data || data > hojeISO()} onClick={() => aoConfirmar({ status: "entregue", pago_em: data, forma_pagamento: forma })} className="botao-principal mt-5 !min-h-[48px] w-full">
        {entregue ? "Receber" : "Entregar e receber"}
      </button>
      {!entregue && <button type="button" onClick={() => aoConfirmar({ status: "entregue" })} className="mt-2 min-h-[48px] w-full font-semibold underline underline-offset-4">Entregar e receber depois</button>}
    </Dialogo>
  );
}

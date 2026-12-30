import type { Agendamento, Status } from "@/lib/types";
import { dataCurta, formatarCelular, nomeDaForma, reais, STATUS } from "@/lib/utils";
import { MiniVeiculo } from "./Carro";

type Props = {
  a: Agendamento;
  /** Data, quando a lista mistura dias diferentes. */
  quando?: string;
  /** Mostra o pagamento. Só no painel: o cliente não recebe essa informação. */
  pagamento?: boolean;
  /** Botões, em uma linha só. */
  children?: React.ReactNode;
};

const ETAPAS: Status[] = ["agendado", "confirmado", "lavando", "pronto", "entregue"];

export function Situacao({ status }: { status: Status }) {
  return <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[status]?.cor}`}>{STATUS[status]?.nome ?? status}</span>;
}

export function PlacaCurta({ valor }: { valor: string }) {
  if (!valor) return null;
  return <span className="rounded border border-tinta bg-white px-1.5 font-placa text-sm font-bold leading-[18px] tracking-wide text-tinta">{valor}</span>;
}

/** Pago (como e quando) ou, depois de entregue, o aviso de que falta pagar. */
export function Pagamento({ a }: { a: Agendamento }) {
  if (a.status === "cancelado" || (!a.pago_em && a.status !== "entregue")) return null;
  return (
    <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${a.pago_em ? "bg-pago-claro text-pago-escuro" : "bg-falta-claro text-falta-escuro"}`}>
      {a.pago_em ? `${a.forma_pagamento ? nomeDaForma(a.forma_pagamento) : "Pago"} em ${dataCurta(a.pago_em)}` : "Falta pagar"}
    </span>
  );
}

/** Agendamento compacto, igual no painel e em "Meus horários". */
export default function Cartao({ a, quando, pagamento, children }: Props) {
  const etapa = ETAPAS.indexOf(a.status);
  return (
    <li className="rounded-2xl bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold tabular-nums">
          {quando && <span className="mr-2 inline-block first-letter:uppercase">{quando}</span>}
          <span className="text-xl leading-6">{a.hora_prevista}</span>
        </p>
        <Situacao status={a.status} />
      </div>
      {etapa >= 0 && (
        <div aria-hidden="true" className="mt-2.5 grid grid-cols-5 gap-1">
          {ETAPAS.map((e, i) => (
            <span key={e} className={`h-1 rounded-full ${i > etapa ? "bg-cinza-escuro" : a.status === "entregue" ? "bg-pago" : "bg-vermelho"}`} />
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center gap-3">
        <MiniVeiculo porte={a.porte} className="w-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <strong className="min-w-0 break-words text-lg leading-6">{a.modelo}</strong>
            <PlacaCurta valor={a.placa} />
          </p>
          <p>{a.servico}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 self-start">
          <strong className="text-lg leading-6 tabular-nums">{reais(a.preco)}</strong>
          {pagamento && <Pagamento a={a} />}
        </div>
      </div>
      {a.nome && (
        <p className="mt-2 text-sm text-nevoa">
          {a.nome}{a.celular && <>, <span className="whitespace-nowrap">{formatarCelular(a.celular)}</span></>}
        </p>
      )}
      {a.obs && <p className="mt-2 break-words rounded-lg bg-fundo px-3 py-2 text-sm">{a.obs}</p>}
      {children && <div className="mt-3 flex gap-2">{children}</div>}
    </li>
  );
}

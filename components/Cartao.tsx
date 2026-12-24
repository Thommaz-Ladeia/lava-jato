import type { Agendamento } from "@/lib/types";
import { formatarCelular, reais, STATUS } from "@/lib/utils";

type Props = {
  a: Agendamento;
  /** Data, quando a lista mistura dias diferentes. */
  quando?: string;
  /** Botões, em uma linha só. */
  children?: React.ReactNode;
};

/** Agendamento compacto, igual no painel e em "Meus horários". */
export default function Cartao({ a, quando, children }: Props) {
  return (
    <li className="rounded-xl border border-linha p-3 sm:flex sm:items-center sm:gap-5 sm:px-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2 sm:justify-start sm:gap-3">
          <p className="min-w-0 break-words text-lg font-bold leading-6">
            <span className="mr-2 tabular-nums">{a.hora_prevista}</span>
            {a.modelo}
          </p>
          <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${STATUS[a.status]?.cor}`}>{STATUS[a.status]?.nome ?? a.status}</span>
        </div>
        {quando && <p className="text-sm font-semibold first-letter:uppercase">{quando}</p>}
        <p className="mt-0.5">{a.servico}, <strong className="font-semibold">{reais(a.preco)}</strong></p>
        {(a.nome || a.placa) && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-nevoa">
            {a.nome && <span>{a.nome}{a.celular && <>, <span className="whitespace-nowrap">{formatarCelular(a.celular)}</span></>}</span>}
            {a.placa && <span className="rounded border border-tinta px-1.5 font-placa text-sm font-bold leading-[18px] tracking-wide text-tinta">{a.placa}</span>}
          </p>
        )}
        {a.obs && <p className="mt-0.5 break-words text-sm">Obs.: {a.obs}</p>}
      </div>
      {children && <div className="mt-2.5 flex gap-2 sm:mt-0 sm:shrink-0">{children}</div>}
    </li>
  );
}

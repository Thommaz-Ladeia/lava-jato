import { PORTES, SERVICOS } from "@/lib/config";
import { reais } from "@/lib/utils";

/** Consulta rápida no painel. Os valores vêm de lib/config.ts. */
export default function TabelaPrecos() {
  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-left tabular-nums">
        <thead className="border-b border-linha text-sm text-nevoa">
          <tr>
            <th scope="col" className="py-2 pr-3 font-medium">Serviço</th>
            {PORTES.map((p) => <th key={p.id} scope="col" className="px-3 py-2 text-right font-medium">{p.nome}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-linha">
          {SERVICOS.map((s) => (
            <tr key={s.id}>
              <th scope="row" className="py-3 pr-3 font-semibold">
                {s.nome}
                <span className="block text-sm font-normal text-nevoa">Leva {s.duracao}</span>
              </th>
              {PORTES.map((p) => <td key={p.id} className="whitespace-nowrap px-3 py-3 text-right">{reais(s.precos[p.id])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

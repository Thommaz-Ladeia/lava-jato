import { PORTES } from "@/lib/config";
import type { Porte } from "@/lib/types";
import { MiniVeiculo } from "./Carro";

/** Os quatro tipos de veículo em uma linha, com o desenho de cada um. */
export default function EscolherPorte({ valor, aoMudar }: { valor: Porte; aoMudar: (p: Porte) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2" role="group" aria-label="Tipo de veículo">
      {PORTES.map((p) => (
        <button key={p.id} type="button" aria-pressed={valor === p.id} aria-label={p.nome} onClick={() => aoMudar(p.id)} className="opcao flex min-h-[76px] flex-col items-center justify-center gap-1 px-1.5 py-2">
          <MiniVeiculo porte={p.id} className="w-full max-w-[72px]" />
          <span className="text-sm font-semibold">{p.curto}</span>
        </button>
      ))}
    </div>
  );
}

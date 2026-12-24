import { limparPlaca } from "@/lib/utils";

const faixa = "flex items-center justify-center bg-tinta font-semibold leading-none text-white";

export function Placa({ valor }: { valor: string }) {
  if (!valor) return null;
  return (
    <span className="inline-block w-[112px] shrink-0 self-start overflow-hidden rounded-md border-2 border-tinta bg-white text-center">
      <span className={`${faixa} h-3.5 text-[9px]`} aria-hidden="true">BRASIL</span>
      <span className="block font-placa text-[26px] font-bold leading-[30px] tracking-wide text-tinta">
        {valor}
      </span>
    </span>
  );
}

export function CampoPlaca({ valor, aoMudar, id }: { valor: string; aoMudar: (v: string) => void; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="rotulo">Placa (opcional)</label>
      <div className="w-full max-w-[240px] overflow-hidden rounded-lg border-[3px] border-tinta bg-white focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-vermelho">
        <span className={`${faixa} h-6 text-sm`} aria-hidden="true">BRASIL</span>
        <input
          id={id}
          value={valor}
          onChange={(e) => aoMudar(limparPlaca(e.target.value))}
          placeholder="ABC1D23"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="block w-full bg-white text-center font-placa text-5xl font-bold leading-[60px] tracking-wide text-tinta placeholder:text-[#C8C8C8] focus:outline-none"
        />
      </div>
    </div>
  );
}

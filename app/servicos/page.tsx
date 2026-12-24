import type { Metadata } from "next";
import Link from "next/link";
import { PORTES, SERVICOS } from "@/lib/config";
import { reais } from "@/lib/utils";

export const metadata: Metadata = { title: "Serviços e preços" };

export default function Pagina() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">Serviços e preços</h1>
      <p className="mt-2 max-w-[60ch] text-lg">Os valores são uma previsão. Toque no preço do seu carro para agendar.</p>
      <div className="mt-8 divide-y divide-[#C9DCEC] border-y border-[#C9DCEC]">
        {SERVICOS.map((s) => (
          <section key={s.id} className="grid gap-4 py-6 md:grid-cols-[1fr_1.3fr] md:items-center">
            <div>
              <h2 className="text-xl font-bold">{s.nome}</h2>
              <p>{s.descricao}</p>
              <p className="text-sm text-nevoa">Leva {s.duracao}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PORTES.map((p) => (
                <Link key={p.id} href={`/?servico=${s.id}&porte=${p.id}`} className="opcao px-2 py-3 text-center">
                  <span className="block text-sm">{p.nome}</span>
                  <span className="block text-lg font-bold">{reais(s.precos[p.id])}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

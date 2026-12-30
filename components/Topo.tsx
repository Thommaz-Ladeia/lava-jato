"use client";

import { CalendarPlus, Clock, LayoutDashboard, Tag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NOME } from "@/lib/config";
import Logo from "./Logo";

const LINKS = [
  { href: "/", nome: "Agendar", curto: "Agendar", Icone: CalendarPlus },
  { href: "/servicos", nome: "Serviços", curto: "Serviços", Icone: Tag },
  { href: "/meus-agendamentos", nome: "Meus horários", curto: "Horários", Icone: Clock },
  { href: "/painel", nome: "Painel", curto: "Painel", Icone: LayoutDashboard },
];

/** No computador, os links ficam no topo. No celular, numa barra de vidro embaixo. */
export default function Topo() {
  const caminho = usePathname();
  return (
    <>
      {/* No celular fica preso no topo: o iPhone usa a cor dele na área do relógio, em vez de desfocar o conteúdo. */}
      <header className="sticky top-0 z-30 bg-black pt-[calc(env(safe-area-inset-top)+var(--folga-topo))] text-white sm:static sm:pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-x-4 px-4 py-2 sm:px-6 sm:py-0">
          <Link href="/" className="flex items-center gap-2.5 py-2 text-xl font-bold tracking-wide focus-visible:outline-white">
            <Logo />
            {NOME}
          </Link>
          <nav aria-label="Principal" className="-mx-2 hidden sm:flex">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={caminho === l.href ? "page" : undefined}
                className="border-y-4 border-transparent px-4 py-3.5 font-medium hover:border-b-white/50 focus-visible:outline-white aria-[current=page]:border-b-vermelho"
              >
                {l.nome}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Mesma ideia embaixo: mantém branca a área da barrinha, e não preta como o fundo da página. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-1 bg-fundo sm:hidden" />
      <nav aria-label="Principal" className="barra-cliente vidro fixed inset-x-3 bottom-[var(--barra)] z-20 mx-auto grid h-16 max-w-md grid-cols-4 gap-1 rounded-full p-1.5 sm:hidden">
        {LINKS.map(({ href, curto, Icone }) => (
          <Link
            key={href}
            href={href}
            aria-current={caminho === href ? "page" : undefined}
            className="flex flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold text-tinta transition-colors active:bg-tinta/10 aria-[current=page]:bg-vermelho aria-[current=page]:text-white"
          >
            <Icone aria-hidden="true" className="h-5 w-5" />
            {curto}
          </Link>
        ))}
      </nav>
    </>
  );
}

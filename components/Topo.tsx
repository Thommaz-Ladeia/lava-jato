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
      <header className="bg-tinta pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-x-4 px-4 pb-1 pt-3 sm:px-6 sm:pb-0 sm:pt-1">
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
                className="border-b-4 border-transparent px-4 py-4 font-medium hover:border-white/50 focus-visible:outline-white aria-[current=page]:border-vermelho"
              >
                {l.nome}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <nav aria-label="Principal" className="vidro fixed inset-x-3 bottom-[var(--barra)] z-20 mx-auto grid h-16 max-w-md grid-cols-4 gap-1 rounded-full p-1.5 sm:hidden">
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

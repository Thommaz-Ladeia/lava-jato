"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NOME } from "@/lib/config";

const LINKS = [
  { href: "/", nome: "Agendar" },
  { href: "/servicos", nome: "Serviços" },
  { href: "/meus-agendamentos", nome: "Meus horários" },
];

export default function Topo() {
  const caminho = usePathname();
  return (
    <header className="bg-azul text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 pt-2 sm:px-6 sm:pt-0">
        <Link href="/" className="py-2 text-xl font-bold focus-visible:outline-white">
          {NOME}
        </Link>
        <nav aria-label="Principal" className="-mx-2 flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={caminho === l.href ? "page" : undefined}
              className="border-b-4 border-transparent px-2.5 py-3 font-medium hover:border-white/50 focus-visible:outline-white aria-[current=page]:border-amarelo sm:px-4 sm:py-4"
            >
              {l.nome}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

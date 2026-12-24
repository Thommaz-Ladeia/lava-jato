import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import Link from "next/link";
import Topo from "@/components/Topo";
import { FUNCIONAMENTO, NOME } from "@/lib/config";
import "./globals.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-barlow" });
const condensada = Barlow_Condensed({ subsets: ["latin"], weight: ["700"], variable: "--font-barlow-condensed" });

export const metadata: Metadata = {
  title: { default: `${NOME}: agende a lavagem do seu carro`, template: `%s | ${NOME}` },
  description: "Escolha o serviço, o dia e o horário previsto para lavar seu carro.",
};

export const viewport: Viewport = { themeColor: "#0B4FD8" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${barlow.variable} ${condensada.variable}`}>
      <body className="flex min-h-dvh flex-col font-sans">
        <Topo />
        <main className="flex-1">{children}</main>
        <footer className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 px-4 py-6 text-sm text-nevoa sm:px-6">
          <p>{FUNCIONAMENTO}</p>
          <Link href="/painel" className="underline underline-offset-4 hover:text-tinta">
            Painel do lava-jato
          </Link>
        </footer>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import Link from "next/link";
import Topo from "@/components/Topo";
import { FUNCIONAMENTO, NOME } from "@/lib/config";
import "./globals.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-barlow" });
const condensada = Barlow_Condensed({ subsets: ["latin"], weight: ["700"], variable: "--font-barlow-condensed" });

export const metadata: Metadata = {
  title: { default: `${NOME}: agende a lavagem do seu carro ou moto`, template: `%s | ${NOME}` },
  description: "Escolha o serviço, o dia e o horário previsto para lavar seu carro ou sua moto.",
  // Na tela de início do iPhone, a barra do relógio é preta e o app começa abaixo dela.
  // Com "black-translucent" o app passava por trás, e o desfoque do iOS borrava o logo.
  appleWebApp: { capable: true, title: NOME, statusBarStyle: "black" },
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`scroll-pt-[calc(env(safe-area-inset-top)+var(--folga-topo)+64px)] sm:scroll-pt-0 scroll-pb-[calc(var(--barra)+80px)] sm:scroll-pb-0 ${barlow.variable} ${condensada.variable}`}>
      <body className="flex min-h-dvh flex-col font-sans">
        <Topo />
        <div className="flex flex-1 flex-col bg-fundo pb-[calc(var(--barra)+68px)] sm:pb-0">
          <main className="flex-1">{children}</main>
          <footer className="barra-cliente mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 px-4 py-6 text-sm text-nevoa sm:px-6">
            <p>{FUNCIONAMENTO}</p>
            <Link href="/painel" className="underline underline-offset-4 hover:text-tinta">
              Painel do lava-jato
            </Link>
          </footer>
        </div>
      </body>
    </html>
  );
}

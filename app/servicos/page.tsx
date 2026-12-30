import type { Metadata } from "next";
import TabelaPrecos from "@/components/TabelaPrecos";

export const metadata: Metadata = { title: "Serviços e preços" };

export default function Pagina() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">Serviços e preços</h1>
      <p className="mt-1">Escolha o veículo e toque no serviço para agendar. Os valores são uma previsão.</p>
      <TabelaPrecos agendar />
    </div>
  );
}

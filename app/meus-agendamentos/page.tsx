import type { Metadata } from "next";
import MeusAgendamentos from "@/components/MeusAgendamentos";
import SoNoNavegador from "@/components/SoNoNavegador";

export const metadata: Metadata = { title: "Meus horários" };

export default function Pagina() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">Meus horários</h1>
      <SoNoNavegador><MeusAgendamentos /></SoNoNavegador>
    </div>
  );
}

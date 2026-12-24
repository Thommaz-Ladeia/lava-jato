import type { Metadata } from "next";
import AcessoPainel from "@/components/AcessoPainel";
import SoNoNavegador from "@/components/SoNoNavegador";

export const metadata: Metadata = { title: "Painel", robots: { index: false } };

export default function Pagina() {
  return <SoNoNavegador><AcessoPainel /></SoNoNavegador>;
}

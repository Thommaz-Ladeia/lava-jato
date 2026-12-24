import type { Metadata } from "next";
import Entrar from "@/components/Entrar";
import Painel from "@/components/Painel";
import SoNoNavegador from "@/components/SoNoNavegador";
import { estaLogado } from "@/lib/sessao";

export const metadata: Metadata = { title: "Painel", robots: { index: false } };

export default async function Pagina() {
  if (!(await estaLogado())) return <Entrar />;
  return <SoNoNavegador><Painel comSenha={!!process.env.ADMIN_PASSWORD} /></SoNoNavegador>;
}

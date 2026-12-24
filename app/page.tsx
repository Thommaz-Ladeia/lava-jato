import Agendar from "@/components/Agendar";
import { PORTES, SERVICOS } from "@/lib/config";

type Props = { searchParams: Promise<{ servico?: string; porte?: string }> };

export default async function Pagina({ searchParams }: Props) {
  const q = await searchParams;
  return (
    <Agendar
      porteInicial={PORTES.find((p) => p.id === q.porte)?.id}
      servicoInicial={SERVICOS.find((s) => s.id === q.servico)?.id}
    />
  );
}

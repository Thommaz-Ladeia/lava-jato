// Tudo que o lava-jato costuma mudar fica neste arquivo.
import type { Porte, Servico } from "./types";

export const NOME = "BOX DETAIL";
export const TABELA = "agenda_lavajato";
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? "";

export const PORTES: { id: Porte; nome: string; exemplo: string }[] = [
  { id: "hatch", nome: "Hatch", exemplo: "Onix, HB20, Gol" },
  { id: "sedan", nome: "Sedan", exemplo: "Corolla, Virtus, Cronos" },
  { id: "suv", nome: "SUV ou picape", exemplo: "Compass, Creta, Toro" },
];

// PREÇOS DE EXEMPLO: troque pelos valores reais.
export const SERVICOS: Servico[] = [
  {
    id: "simples",
    nome: "Lavagem simples",
    descricao: "Lavagem por fora, rodas e pneus.",
    duracao: "cerca de 40 min",
    precos: { hatch: 40, sedan: 50, suv: 60 },
  },
  {
    id: "completa",
    nome: "Lavagem completa",
    descricao: "Por fora e por dentro, com aspiração, painel e vidros.",
    duracao: "cerca de 1h30",
    precos: { hatch: 70, sedan: 80, suv: 100 },
  },
  {
    id: "higienizacao",
    nome: "Higienização interna",
    descricao: "Limpeza profunda de bancos, teto e carpete.",
    duracao: "cerca de 4h",
    precos: { hatch: 200, sedan: 230, suv: 280 },
  },
  {
    id: "polimento",
    nome: "Polimento",
    descricao: "Remove riscos leves e devolve o brilho da pintura.",
    duracao: "cerca de 5h",
    precos: { hatch: 300, sedan: 350, suv: 420 },
  },
];

export const HORARIOS = [
  "08:00", "09:00", "10:00", "11:00", "13:00",
  "14:00", "15:00", "16:00", "17:00",
];

// 0 = domingo, 6 = sábado
export const DIAS_FECHADOS = [0];
export const FUNCIONAMENTO = "Segunda a sábado, das 8h às 18h";

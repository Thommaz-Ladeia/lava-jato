// Tudo que o lava-jato costuma mudar fica neste arquivo.
import type { Porte, Servico } from "./types";

export const NOME = "BOX DETAIL";
export const TABELA = "agenda_lavajato";
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? "";

export const PORTES: { id: Porte; nome: string; curto: string; exemplo: string }[] = [
  { id: "moto", nome: "Moto", curto: "Moto", exemplo: "CG, Biz, Fazer" },
  { id: "hatch", nome: "Hatch", curto: "Hatch", exemplo: "Onix, HB20, Gol" },
  { id: "sedan", nome: "Sedan", curto: "Sedan", exemplo: "Corolla, Virtus, Cronos" },
  { id: "suv", nome: "SUV ou picape", curto: "SUV", exemplo: "Compass, Creta, Toro" },
];

// PREÇOS DE EXEMPLO: troque pelos valores reais.
export const SERVICOS: Servico[] = [
  {
    id: "simples",
    nome: "Lavagem simples",
    descricao: "Lavagem por fora, rodas e pneus.",
    duracao: "cerca de 40 min",
    precos: { moto: 25, hatch: 40, sedan: 50, suv: 60 },
    moto: { descricao: "Lavagem geral, rodas e pneus.", duracao: "cerca de 30 min" },
  },
  {
    id: "completa",
    nome: "Lavagem completa",
    descricao: "Por fora e por dentro, com aspiração, painel e vidros.",
    duracao: "cerca de 1h30",
    precos: { moto: 40, hatch: 70, sedan: 80, suv: 100 },
    moto: { descricao: "Lavagem detalhada, motor, corrente e acabamento.", duracao: "cerca de 1h" },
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
    precos: { moto: 150, hatch: 300, sedan: 350, suv: 420 },
    moto: { descricao: "Remove riscos leves do tanque e das carenagens.", duracao: "cerca de 2h" },
  },
];

export const FORMAS_PAGAMENTO = [
  { id: "pix", nome: "Pix" },
  { id: "dinheiro", nome: "Dinheiro" },
  { id: "debito", nome: "Débito" },
  { id: "credito", nome: "Crédito" },
];

export const HORARIOS = [
  "08:00", "09:00", "10:00", "11:00", "13:00",
  "14:00", "15:00", "16:00", "17:00",
];

// 0 = domingo, 6 = sábado
export const DIAS_FECHADOS = [0];
export const FUNCIONAMENTO = "Segunda a sábado, das 8h às 18h";

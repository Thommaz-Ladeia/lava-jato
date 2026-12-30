import { DIAS_FECHADOS, FORMAS_PAGAMENTO, HORARIOS, NOME, SERVICOS } from "./config";
import type { Agendamento, Porte, Servico, Status } from "./types";

export const soDigitos = (v: string) => v.replace(/\D/g, "");

export function formatarCelular(v: string) {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d && `(${d}`;
  const corte = d.length === 11 ? 7 : 6;
  const resto = d.slice(corte);
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${resto && `-${resto}`}`;
}

const DDDS = new Set(
  ("11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 " +
    "61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99").split(" "),
);

// Celular com 9 na frente ou fixo (que também pode ter WhatsApp), com DDD que existe.
export function celularValido(v: string) {
  const d = soDigitos(v);
  return DDDS.has(d.slice(0, 2)) && /^\d{2}(9\d{8}|[2-5]\d{7})$/.test(d) && !/(\d)\1{7}$/.test(d);
}

// Para comparar nomes sem diferenciar acentos nem maiúsculas.
export const semAcento = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const limparPlaca = (v: string) =>
  v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);

// A placa é opcional. Se vier, aceita o padrão antigo (ABC1234) e o Mercosul (ABC1D23).
export const placaValida = (v: string) => !v || /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(v);

export const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function paraISO(d: Date) {
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${String(d.getDate()).padStart(2, "0")}`;
}

export const hojeISO = () => paraISO(new Date());

export function deISO(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function somarDias(iso: string, n: number) {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return paraISO(d);
}

export const dataLonga = (iso: string) =>
  deISO(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

export const dataCurta = (iso: string) =>
  deISO(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export const diaDaSemana = (iso: string) =>
  deISO(iso).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");

export const dataNumerica = (iso: string) => deISO(iso).toLocaleDateString("pt-BR");

export const nomeDoMes = (iso: string) => deISO(iso).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

// Semana de segunda a domingo.
export function limitesDaSemana(iso: string): [string, string] {
  const inicio = somarDias(iso, -((deISO(iso).getDay() + 6) % 7));
  return [inicio, somarDias(inicio, 6)];
}

export function limitesDoMes(iso: string): [string, string] {
  const d = deISO(iso);
  return [paraISO(new Date(d.getFullYear(), d.getMonth(), 1)), paraISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
}

export const nomeDaForma = (id: string) => FORMAS_PAGAMENTO.find((f) => f.id === id)?.nome ?? (id || "Não informado");

// Previsto soma tudo que não foi cancelado; recebido, só o que foi pago.
export function totais(lista: Agendamento[]) {
  const soma = (l: Agendamento[]) => l.reduce((t, a) => t + a.preco, 0);
  const validos = lista.filter((a) => a.status !== "cancelado");
  return {
    carros: validos.length,
    cancelados: lista.length - validos.length,
    previsto: soma(validos),
    recebido: soma(validos.filter((a) => a.pago_em)),
  };
}

export const diaFechado = (iso: string) => DIAS_FECHADOS.includes(deISO(iso).getDay());

// Horários oferecidos ao cliente. Hoje, só os que ainda não passaram.
export function horariosDoDia(iso: string) {
  if (diaFechado(iso) || iso < hojeISO()) return [];
  if (iso !== hojeISO()) return HORARIOS;
  const agora = new Date();
  const hhmm = `${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`;
  return HORARIOS.filter((h) => h > hhmm);
}

export function proximosDias(quantos: number) {
  const dias: string[] = [];
  for (let iso = hojeISO(); dias.length < quantos; iso = somarDias(iso, 1)) {
    if (horariosDoDia(iso).length) dias.push(iso);
  }
  return dias;
}

export const precoPrevisto = (servico: string, porte: Porte) =>
  SERVICOS.find((s) => s.nome === servico)?.precos[porte] ?? 0;

/** Serviços oferecidos para o porte, com o preço, a descrição e a duração dele. */
export const servicosDoPorte = (porte: Porte) =>
  SERVICOS.flatMap((s: Servico) => {
    const preco = s.precos[porte];
    if (preco === undefined) return [];
    const { descricao, duracao } = (porte === "moto" && s.moto) || s;
    return [{ id: s.id, nome: s.nome, preco, descricao, duracao }];
  });

// Do serviço mais barato ao mais caro para o porte.
export function faixaDePreco(porte: Porte) {
  const precos = SERVICOS.flatMap((s) => s.precos[porte] ?? []);
  return `De ${reais(Math.min(...precos))} a ${reais(Math.max(...precos))}`;
}

export const STATUS: Record<Status, { nome: string; cor: string }> = {
  agendado: { nome: "Aguardando confirmação", cor: "bg-vermelho text-white" },
  confirmado: { nome: "Confirmado", cor: "bg-cinza text-tinta" },
  lavando: { nome: "Lavando", cor: "bg-tinta text-white" },
  pronto: { nome: "Pronto", cor: "bg-falta-claro text-falta-escuro" },
  entregue: { nome: "Entregue", cor: "bg-pago-claro text-pago-escuro" },
  cancelado: { nome: "Cancelado", cor: "bg-cinza text-nevoa line-through" },
};

export function linkWhatsApp(numero: string, texto: string) {
  const d = soDigitos(numero);
  const destino = d ? (d.length <= 11 ? `55${d}` : d) : "";
  return `https://wa.me/${destino}?text=${encodeURIComponent(texto)}`;
}

export const carroComPlaca = (a: Pick<Agendamento, "modelo" | "placa">) =>
  a.placa ? `${a.modelo} (${a.placa})` : a.modelo;

const ehMoto = (a: Pick<Agendamento, "porte">) => a.porte === "moto";
const linhaDoVeiculo = (a: Agendamento) => `*${ehMoto(a) ? "Moto" : "Carro"}:* ${carroComPlaca(a)}`;

// Uma informação por linha. No WhatsApp, *texto* aparece em negrito.
const detalhes = (a: Agendamento, valor: string) =>
  [
    linhaDoVeiculo(a),
    `*Serviço:* ${a.servico}`,
    `*Dia:* ${dataLonga(a.data_prevista)}`,
    `*Horário:* ${a.hora_prevista}`,
    `*${valor}:* ${reais(a.preco)}`,
  ].join("\n");

const paragrafos = (...p: string[]) => p.join("\n\n");

/** Do lava-jato para o cliente, conforme a situação. */
export function mensagemCliente(a: Agendamento) {
  const oi = `Olá, ${a.nome.split(" ")[0]}!`;
  switch (a.status) {
    case "agendado":
      return paragrafos(oi, `Recebemos seu pedido no *${NOME}*. Esta é a previsão:`, detalhes(a, "Valor previsto"), "O horário e o valor ainda podem mudar.");
    case "confirmado":
      return paragrafos(oi, `Seu horário no *${NOME}* está *confirmado*.`, detalhes(a, "Valor previsto"), "Se precisar mudar, é só responder esta mensagem.");
    case "lavando":
      return oi; // Sem aviso de início: o cliente só é avisado quando fica pronto.
    case "pronto":
      return paragrafos(oi, ehMoto(a) ? "Sua moto está *pronta para retirada*." : "Seu carro está *pronto para retirada*.", `${linhaDoVeiculo(a)}\n*Serviço:* ${a.servico}\n*Valor:* ${reais(a.preco)}`, `Esperamos você no *${NOME}*.`);
    case "entregue":
      return paragrafos(oi, `Obrigado por trazer ${ehMoto(a) ? "sua" : "seu"} ${a.modelo} ao *${NOME}*. Até a próxima!`);
    case "cancelado":
      return paragrafos(oi, `Seu horário no *${NOME}* foi *cancelado*.`, `${linhaDoVeiculo(a)}\n*Serviço:* ${a.servico}\n*Dia:* ${dataLonga(a.data_prevista)}\n*Horário:* ${a.hora_prevista}`, "Para marcar outro horário, é só responder esta mensagem.");
  }
}

/** Do cliente para o lava-jato, depois de agendar. */
export const mensagemPedido = (a: Agendamento) =>
  paragrafos("Olá! Pedi um horário pelo app.", `*Nome:* ${a.nome}\n${detalhes(a, "Valor previsto")}${a.obs && `\n*Observação:* ${a.obs}`}`, "Pode confirmar, por favor?");

// Dados do cliente guardados neste aparelho para o próximo agendamento.
const CHAVE = "lavacar_cliente";
export type Cliente = { nome: string; celular: string; placa: string; modelo: string };
const VAZIO: Cliente = { nome: "", celular: "", placa: "", modelo: "" };

export function lerCliente(): Cliente {
  try {
    return { ...VAZIO, ...JSON.parse(localStorage.getItem(CHAVE) ?? "{}") };
  } catch {
    return VAZIO;
  }
}

export function guardarCliente(c: Partial<Cliente>) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ ...lerCliente(), ...c }));
  } catch {
    // Navegador sem armazenamento: o app funciona, só não lembra os dados.
  }
}

// Escolhas do agendamento em andamento. Somem ao fechar a aba.
const CHAVE_RASCUNHO = "lavacar_rascunho";
export type Rascunho = {
  porte?: Porte;
  servicoId?: string;
  data: string;
  hora: string;
  dados: Cliente & { obs: string };
};

export function lerRascunho(): Rascunho | null {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_RASCUNHO) ?? "null");
  } catch {
    return null;
  }
}

export function guardarRascunho(r: Rascunho) {
  try {
    sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(r));
  } catch {}
}

export function esquecerCliente() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {}
}

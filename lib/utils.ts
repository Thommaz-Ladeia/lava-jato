import { DIAS_FECHADOS, HORARIOS, SERVICOS } from "./config";
import type { Agendamento, Porte, Status } from "./types";

export const soDigitos = (v: string) => v.replace(/\D/g, "");

export function formatarCelular(v: string) {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d && `(${d}`;
  const corte = d.length === 11 ? 7 : 6;
  const resto = d.slice(corte);
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${resto && `-${resto}`}`;
}

export const limparPlaca = (v: string) =>
  v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);

// Aceita o padrão antigo (ABC1234) e o Mercosul (ABC1D23).
export const placaValida = (v: string) => /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(v);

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

export const STATUS: Record<Status, { nome: string; cor: string }> = {
  agendado: { nome: "Aguardando confirmação", cor: "bg-amarelo text-tinta" },
  confirmado: { nome: "Confirmado", cor: "bg-agua text-azul-escuro" },
  lavando: { nome: "Lavando", cor: "bg-azul text-white" },
  pronto: { nome: "Pronto", cor: "bg-[#CFF3DC] text-[#0B5A2C]" },
  entregue: { nome: "Entregue", cor: "bg-slate-200 text-slate-700" },
  cancelado: { nome: "Cancelado", cor: "bg-[#FBE0E2] text-perigo" },
};

export function linkWhatsApp(numero: string, texto: string) {
  const d = soDigitos(numero);
  const destino = d ? (d.length <= 11 ? `55${d}` : d) : "";
  return `https://wa.me/${destino}?text=${encodeURIComponent(texto)}`;
}

export function mensagemCliente(a: Agendamento) {
  const oi = `Olá, ${a.nome.split(" ")[0]}!`;
  const carro = `${a.modelo} (${a.placa})`;
  const quando = `${dataLonga(a.data_prevista)}, às ${a.hora_prevista}`;
  switch (a.status) {
    case "agendado":
    case "confirmado":
      return `${oi} Previsão para o seu ${carro}: ${a.servico}, ${quando}. Valor previsto: ${reais(a.preco)}.`;
    case "lavando":
      return `${oi} Começamos a cuidar do seu ${carro}. Avisamos quando estiver pronto.`;
    case "pronto":
      return `${oi} Seu ${carro} está pronto para retirada. Valor: ${reais(a.preco)}.`;
    case "entregue":
      return `${oi} Obrigado por trazer seu ${carro}. Até a próxima!`;
    case "cancelado":
      return `${oi} O agendamento do seu ${carro} para ${quando} foi cancelado.`;
  }
}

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

export function esquecerCliente() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {}
}

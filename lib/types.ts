export type Porte = "moto" | "hatch" | "sedan" | "suv";

export type Status =
  | "agendado"
  | "confirmado"
  | "lavando"
  | "pronto"
  | "entregue"
  | "cancelado";

export interface Servico {
  id: string;
  nome: string;
  descricao: string;
  duracao: string;
  /** Sem preço para um porte, o serviço não é oferecido para ele. */
  precos: Partial<Record<Porte, number>>;
  /** Texto próprio para motos, quando muda. */
  moto?: { descricao: string; duracao: string };
}

// Mesmas colunas da tabela agenda_lavajato no Supabase.
export interface Agendamento {
  id: string | number;
  nome: string;
  celular: string;
  placa: string;
  modelo: string;
  porte: Porte;
  servico: string; // nome do serviço
  data_prevista: string; // YYYY-MM-DD
  hora_prevista: string; // HH:mm
  preco: number;
  status: Status;
  obs: string;
}

export type NovoAgendamento = Omit<Agendamento, "id">;

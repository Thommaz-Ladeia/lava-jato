// Toda leitura e gravação no Supabase passa por aqui.
import type { PostgrestError } from "@supabase/supabase-js";
import { TABELA } from "./config";
import { banco } from "./supabase";
import type { Agendamento, NovoAgendamento, Status } from "./types";
import { limparPlaca, semAcento, soDigitos } from "./utils";

// Direto na tabela, só o dono. O cliente usa as funções do banco (supabase/tabela.sql).
const tabela = () => banco().from(TABELA);

const MUDOU = "Este agendamento mudou desde que você abriu a página. Atualize e tente de novo.";

function traduzir(e: PostgrestError) {
  console.error("Supabase:", e);
  if (["PGRST205", "42P01"].includes(e.code)) {
    return new Error(`A tabela ${TABELA} não foi encontrada. Rode o arquivo supabase/tabela.sql.`);
  }
  if (["PGRST204", "42703"].includes(e.code)) {
    return new Error(`Falta uma coluna na tabela ${TABELA}. Rode o arquivo supabase/tabela.sql.`);
  }
  if (e.code === "PGRST202") {
    return new Error("Falta atualizar o banco. Rode o arquivo supabase/tabela.sql.");
  }
  if (["42501", "PGRST301", "PGRST303"].includes(e.code)) {
    return new Error("Seu acesso terminou. Saia e entre de novo no painel.");
  }
  // Mensagens escritas por nós nas funções do banco.
  if (e.code === "P0001") return new Error(e.message);
  return new Error("Não foi possível acessar a agenda. Confira sua conexão e tente de novo.");
}

function normalizar(l: Record<string, unknown>): Agendamento {
  const texto = (v: unknown) => (v == null ? "" : String(v));
  return {
    id: l.id as string | number,
    nome: texto(l.nome),
    celular: texto(l.celular),
    placa: texto(l.placa),
    modelo: texto(l.modelo),
    porte: (texto(l.porte) || "hatch") as Agendamento["porte"],
    servico: texto(l.servico),
    data_prevista: texto(l.data_prevista).slice(0, 10),
    hora_prevista: texto(l.hora_prevista).slice(0, 5),
    preco: Number(l.preco) || 0,
    status: (texto(l.status) || "agendado") as Status,
    obs: texto(l.obs),
    // Banco ainda sem a coluna: vale a regra antiga, em que entregue era o mesmo que pago.
    pago_em: ("pago_em" in l ? texto(l.pago_em) : l.status === "entregue" ? texto(l.data_prevista) : "").slice(0, 10),
    forma_pagamento: texto(l.forma_pagamento),
  };
}

// ---- Cliente, sem login ----

export async function pedir(novo: Omit<NovoAgendamento, "status" | "pago_em" | "forma_pagamento">): Promise<Agendamento> {
  const { error } = await banco().rpc("pedir_horario", {
    p_nome: novo.nome,
    p_celular: novo.celular,
    p_placa: novo.placa,
    p_modelo: novo.modelo,
    p_porte: novo.porte,
    p_servico: novo.servico,
    p_data: novo.data_prevista,
    p_hora: novo.hora_prevista,
    p_preco: novo.preco,
    p_obs: novo.obs,
  });
  if (error) throw traduzir(error);
  return { ...novo, id: "", status: "agendado", pago_em: "", forma_pagamento: "" };
}

export async function remarcar(id: Agendamento["id"], celular: string, dia: string, hora: string) {
  const { data, error } = await banco().rpc("cliente_remarcar", { p_id: String(id), p_celular: celular, p_data: dia, p_hora: hora });
  if (error) throw traduzir(error);
  if (!data) throw new Error(MUDOU);
}

export async function cancelar(id: Agendamento["id"], celular: string) {
  const { data, error } = await banco().rpc("cliente_cancelar", { p_id: String(id), p_celular: celular });
  if (error) throw traduzir(error);
  if (!data) throw new Error(MUDOU);
}

export async function buscarDoCliente(celular: string) {
  const { data, error } = await banco().rpc("horarios_do_cliente", { p_celular: celular });
  if (error) throw traduzir(error);
  return (data as Record<string, unknown>[]).map(normalizar);
}

// Só os horários, sem dados de outros clientes.
export async function carrosPorHorario(dia: string) {
  const { data, error } = await banco().rpc("carros_por_horario", { p_data: dia });
  if (error) throw traduzir(error);
  return Object.fromEntries((data as { hora: string; total: number }[]).map((l) => [l.hora, l.total])) as Record<string, number>;
}

// ---- Dono, com login ----

// No banco, "ainda não foi pago" é nulo: uma data não aceita texto vazio.
const paraOBanco = (c: Partial<NovoAgendamento>): Record<string, unknown> => ("pago_em" in c ? { ...c, pago_em: c.pago_em || null } : c);

export async function criar(novo: Omit<NovoAgendamento, "pago_em" | "forma_pagamento"> & Partial<NovoAgendamento>) {
  const { data, error } = await tabela().insert(paraOBanco(novo)).select().single();
  if (error) throw traduzir(error);
  return normalizar(data);
}

export async function listarDia(dia: string) {
  const { data, error } = await tabela()
    .select("*")
    .eq("data_prevista", dia)
    .order("hora_prevista");
  if (error) throw traduzir(error);
  return data.map(normalizar);
}

// O que estava marcado para o período e o que foi pago nele, mesmo que marcado para outra data.
// O Supabase devolve no máximo 1000 linhas por vez, então busca em páginas.
export async function listarPeriodo(inicio: string, fim: string) {
  const PAGINA = 1000;
  const lista: Agendamento[] = [];
  let comPagamento = true;
  for (;;) {
    const marcado = `and(data_prevista.gte.${inicio},data_prevista.lte.${fim})`;
    const { data, error } = await tabela()
      .select("*")
      .or(comPagamento ? `${marcado},and(pago_em.gte.${inicio},pago_em.lte.${fim})` : marcado)
      .order("id")
      .range(lista.length, lista.length + PAGINA - 1);
    // Banco ainda sem a coluna de pagamento: busca só pela data marcada.
    if (error?.code === "42703" && comPagamento) {
      comPagamento = false;
      continue;
    }
    if (error) throw traduzir(error);
    lista.push(...data.map(normalizar));
    if (data.length < PAGINA) return lista;
  }
}

// Procura por parte do nome, do celular ou da placa, em qualquer data. Mais recentes primeiro.
export async function procurar(termo: string) {
  const nome = semAcento(termo).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const numero = soDigitos(termo);
  const placa = limparPlaca(termo);
  const filtros: string[] = [];
  // O banco diferencia "João" de "Joao": letras que podem ter acento viram curinga e o nome é conferido abaixo.
  if (nome) filtros.push(`nome.ilike."%${nome.replace(/[aeioucn ]/g, "_")}%"`);
  if (numero.length >= 3) filtros.push(`celular.like."%${numero}%"`);
  if (placa) filtros.push(`placa.ilike."%${placa}%"`);
  if (!filtros.length) return [];
  const { data, error } = await tabela()
    .select("*")
    .or(filtros.join(","))
    .order("data_prevista", { ascending: false })
    .order("hora_prevista", { ascending: false })
    .limit(1000);
  if (error) throw traduzir(error);
  return data
    .map(normalizar)
    .filter(
      (a) =>
        (nome && semAcento(a.nome).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").includes(nome)) ||
        (numero.length >= 3 && a.celular.includes(numero)) ||
        (placa && a.placa.includes(placa)),
    )
    .slice(0, 50);
}

// Dias, de hoje em diante, com pedidos que o lava-jato ainda não confirmou.
export async function diasPendentes(hoje: string) {
  const { data, error } = await tabela()
    .select("data_prevista")
    .eq("status", "agendado")
    .gte("data_prevista", hoje)
    .order("data_prevista");
  if (error) throw traduzir(error);
  const total: Record<string, number> = {};
  for (const l of data) {
    const d = String(l.data_prevista).slice(0, 10);
    total[d] = (total[d] ?? 0) + 1;
  }
  return total;
}

// `somenteSe` evita alterar um agendamento que mudou de status nesse meio tempo.
export async function atualizar(
  id: Agendamento["id"],
  campos: Partial<NovoAgendamento>,
  somenteSe?: Status[],
) {
  let q = tabela().update(paraOBanco(campos)).eq("id", id);
  if (somenteSe) q = q.in("status", somenteSe);
  const { data, error } = await q.select();
  if (error) throw traduzir(error);
  if (!data.length) {
    throw new Error(MUDOU);
  }
  return normalizar(data[0]);
}

export async function excluir(id: Agendamento["id"]) {
  const { data, error } = await tabela().delete().eq("id", id).select("id");
  if (error) throw traduzir(error);
  if (!data.length) throw new Error("Este agendamento já não existe. Atualize a página.");
}

export const mensagemDeErro = (e: unknown) =>
  e instanceof Error ? e.message : "Algo deu errado. Tente de novo.";

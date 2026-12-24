// Toda leitura e gravação no Supabase passa por aqui.
import { createClient, type PostgrestError } from "@supabase/supabase-js";
import { TABELA } from "./config";
import type { Agendamento, NovoAgendamento, Status } from "./types";
import { limparPlaca, semAcento, soDigitos } from "./utils";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const cliente = url && chave ? createClient(url, chave) : null;

function tabela() {
  if (!cliente) {
    throw new Error("O Supabase não está configurado. Preencha o arquivo .env.local e reinicie o app.");
  }
  return cliente.from(TABELA);
}

function traduzir(e: PostgrestError) {
  console.error("Supabase:", e);
  if (["PGRST205", "42P01"].includes(e.code)) {
    return new Error(`A tabela ${TABELA} não foi encontrada. Rode o arquivo supabase/tabela.sql.`);
  }
  if (["PGRST204", "42703"].includes(e.code)) {
    return new Error(`Falta uma coluna na tabela ${TABELA}. Rode o arquivo supabase/tabela.sql.`);
  }
  if (e.code === "42501") {
    return new Error("O Supabase bloqueou o acesso. Rode o arquivo supabase/tabela.sql para criar as permissões.");
  }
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
  };
}

export async function criar(novo: NovoAgendamento) {
  const { data, error } = await tabela().insert(novo).select().single();
  if (error) throw traduzir(error);
  return normalizar(data);
}

export async function buscarDoCliente(celular: string) {
  const { data, error } = await tabela()
    .select("*")
    .eq("celular", celular)
    .order("data_prevista", { ascending: false })
    .order("hora_prevista", { ascending: false });
  if (error) throw traduzir(error);
  return data.map(normalizar);
}

// Só os horários, sem dados de outros clientes.
export async function carrosPorHorario(dia: string) {
  const { data, error } = await tabela()
    .select("hora_prevista")
    .eq("data_prevista", dia)
    .neq("status", "cancelado");
  if (error) throw traduzir(error);
  const total: Record<string, number> = {};
  for (const l of data) {
    const h = String(l.hora_prevista ?? "").slice(0, 5);
    total[h] = (total[h] ?? 0) + 1;
  }
  return total;
}

export async function listarDia(dia: string) {
  const { data, error } = await tabela()
    .select("*")
    .eq("data_prevista", dia)
    .order("hora_prevista");
  if (error) throw traduzir(error);
  return data.map(normalizar);
}

// O Supabase devolve no máximo 1000 linhas por vez, então busca em páginas.
export async function listarPeriodo(inicio: string, fim: string) {
  const PAGINA = 1000;
  const lista: Agendamento[] = [];
  for (;;) {
    const { data, error } = await tabela()
      .select("*")
      .gte("data_prevista", inicio)
      .lte("data_prevista", fim)
      .order("id")
      .range(lista.length, lista.length + PAGINA - 1);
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
  let q = tabela().update(campos).eq("id", id);
  if (somenteSe) q = q.in("status", somenteSe);
  const { data, error } = await q.select();
  if (error) throw traduzir(error);
  if (!data.length) {
    throw new Error("Este agendamento mudou desde que você abriu a página. Atualize e tente de novo.");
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

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Guarda também o login do dono neste navegador. Nulo quando faltam as variáveis. */
export const cliente = url && chave ? createClient(url, chave) : null;

export function banco() {
  if (!cliente) {
    throw new Error("O Supabase não está configurado. Preencha as variáveis de ambiente e reinicie o app.");
  }
  return cliente;
}

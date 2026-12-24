// Login do dono. Quem decide o acesso aos dados é o banco (supabase/tabela.sql).
import { banco } from "./supabase";

export async function entrar(email: string, senha: string) {
  const { error } = await banco().auth.signInWithPassword({ email, password: senha });
  if (!error) return;
  if (error.code === "invalid_credentials") throw new Error("E-mail ou senha incorretos.");
  if (error.code === "email_not_confirmed") throw new Error("Este e-mail ainda não foi confirmado no Supabase.");
  if (error.status === 429) throw new Error("Muitas tentativas. Espere alguns minutos e tente de novo.");
  throw new Error("Não foi possível entrar. Confira sua conexão e tente de novo.");
}

export const sair = () => banco().auth.signOut({ scope: "local" });

export async function ehDono() {
  const { data, error } = await banco().rpc("eh_dono");
  if (!error) return data === true;
  if (error.code === "PGRST202") throw new Error("Falta atualizar o banco. Rode o arquivo supabase/tabela.sql.");
  throw new Error("Não foi possível conferir o acesso. Confira sua conexão e tente de novo.");
}

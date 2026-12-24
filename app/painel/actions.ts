"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, conferirSenha } from "@/lib/sessao";

export async function entrar(_: string, form: FormData) {
  if (!process.env.ADMIN_PASSWORD) return "Defina ADMIN_PASSWORD no arquivo .env.local e reinicie o app.";
  const valor = conferirSenha(String(form.get("senha") ?? ""));
  if (!valor) return "Senha incorreta.";
  (await cookies()).set(COOKIE, valor, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  redirect("/painel");
}

export async function sair() {
  (await cookies()).delete(COOKIE);
  redirect("/painel");
}

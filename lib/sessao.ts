import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "lavacar_painel";

const assinar = (senha: string) => createHmac("sha256", senha).update("painel").digest("hex");

function iguais(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Valor do cookie quando a senha confere; null quando não confere. */
export function conferirSenha(senha: string) {
  const certa = process.env.ADMIN_PASSWORD;
  return certa && iguais(assinar(senha), assinar(certa)) ? assinar(certa) : null;
}

export async function estaLogado() {
  const certa = process.env.ADMIN_PASSWORD;
  // Lê o cookie antes de tudo para a página nunca ser gerada de forma estática.
  const valor = (await cookies()).get(COOKIE)?.value;
  // TEMPORÁRIO: sem ADMIN_PASSWORD, o painel fica aberto para qualquer pessoa.
  if (!certa) return true;
  return !!valor && iguais(valor, assinar(certa));
}

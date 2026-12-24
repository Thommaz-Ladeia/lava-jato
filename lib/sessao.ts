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
  const valor = (await cookies()).get(COOKIE)?.value;
  return !!certa && !!valor && iguais(valor, assinar(certa));
}

"use client";

import { useActionState } from "react";
import { entrar } from "@/app/painel/actions";
import Aviso from "./Aviso";

export default function Entrar() {
  const [erro, acao, enviando] = useActionState(entrar, "");
  return (
    <form action={acao} className="mx-auto grid max-w-sm gap-4 px-4 py-14">
      <h1 className="text-3xl font-bold">Painel do lava-jato</h1>
      <div>
        <label htmlFor="senha" className="rotulo">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required className="campo" />
      </div>
      {erro && <Aviso>{erro}</Aviso>}
      <button disabled={enviando} className="botao-principal">Entrar</button>
    </form>
  );
}

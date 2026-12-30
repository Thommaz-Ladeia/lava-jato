"use client";

import { useState } from "react";
import { entrar } from "@/lib/acesso";
import { mensagemDeErro } from "@/lib/agenda";
import Aviso from "./Aviso";

export default function Entrar() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !senha) return setErro("Preencha o e-mail e a senha.");
    setErro("");
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="mx-auto grid max-w-sm gap-4 px-4 py-10 sm:py-16">
      <div>
        <h1 className="text-3xl font-bold">Painel</h1>
        <p className="mt-1">Área do dono. Entre para ver a agenda.</p>
      </div>
      <div>
        <label htmlFor="email" className="rotulo">E-mail</label>
        <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required className="campo" />
      </div>
      <div>
        <label htmlFor="senha" className="rotulo">Senha</label>
        <input id="senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required className="campo" />
      </div>
      {erro && <Aviso>{erro}</Aviso>}
      <button disabled={enviando} className="botao-principal">{enviando ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}

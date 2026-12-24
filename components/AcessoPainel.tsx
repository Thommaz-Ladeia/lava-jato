"use client";

import { useEffect, useState } from "react";
import { ehDono, sair } from "@/lib/acesso";
import { mensagemDeErro } from "@/lib/agenda";
import { cliente } from "@/lib/supabase";
import Aviso from "./Aviso";
import Carregando from "./Carregando";
import Entrar from "./Entrar";
import Painel from "./Painel";

/** Mostra o painel só para o dono. Mesmo sem esta tela, o banco recusa quem não é dono. */
export default function AcessoPainel() {
  // undefined: ainda lendo o login guardado; null: ninguém entrou.
  const [usuario, setUsuario] = useState<string | null | undefined>(cliente ? undefined : null);
  const [conferido, setConferido] = useState<{ usuario: string; dono: boolean } | null>(null);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!cliente) return;
    const { data } = cliente.auth.onAuthStateChange((_, sessao) => setUsuario(sessao?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!usuario) return;
    let ativo = true;
    ehDono()
      .then((dono) => ativo && setConferido({ usuario, dono }))
      .catch((e) => ativo && setErro(mensagemDeErro(e)));
    return () => {
      ativo = false;
    };
  }, [usuario, tentativa]);

  if (usuario === null) return <Entrar />;
  if (usuario && conferido?.usuario === usuario) {
    if (conferido.dono) return <Painel />;
    return (
      <div className="mx-auto grid max-w-md gap-4 px-4 py-14">
        <h1 className="text-3xl font-bold">Sem acesso</h1>
        <p>Esta conta não é a do dono do lava-jato.</p>
        <button type="button" onClick={sair} className="botao-principal">Entrar com outra conta</button>
      </div>
    );
  }
  if (erro) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <Aviso aoTentar={() => { setErro(""); setTentativa((t) => t + 1); }}>{erro}</Aviso>
      </div>
    );
  }
  return <Carregando>Abrindo o painel…</Carregando>;
}

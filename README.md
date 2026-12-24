# BOX DETAIL

App de agendamento de lavagem de carro, feito com Next.js e Supabase.

- **Agendar:** porte do carro, serviço, dia, horário previsto e dados do cliente.
- **Serviços:** preços previstos por porte.
- **Meus horários:** o cliente consulta pelo celular, remarca ou cancela.
- **Painel** (`/painel`): o lava-jato confirma pedidos, ajusta horário e preço, encaixa carros e avisa o cliente no WhatsApp. Tem busca por nome, celular ou placa, e mostra o resumo do dia, da semana e do mês e a tabela de preços.

O horário e o preço são previsões. Mais de um carro pode pedir o mesmo horário, e o lava-jato ajusta no painel.

## 1. Preparar o Supabase

1. Abra **SQL Editor > New query**, cole o conteúdo de `supabase/tabela.sql` e clique em **Run**. Ele cria ou completa a tabela `agenda_lavajato` sem apagar agendamentos.
2. Para carregar os exemplos, abra **Table Editor > agenda_lavajato > Insert > Import data from CSV** e escolha `supabase/agenda_lavajato.csv`.

## 2. Rodar no computador

```bash
npm install
cp .env.example .env.local
npm run dev
```

Preencha o `.env.local` antes do último comando:

| Variável | O que é |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto no Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública (`anon`) do projeto |
| `ADMIN_PASSWORD` | Senha do painel. **Vazia, o painel fica aberto para qualquer pessoa** |
| `NEXT_PUBLIC_WHATSAPP` | WhatsApp do lava-jato com DDD (opcional) |

O app abre em http://localhost:3000.

## 3. Mudar preços e horários

Nome, serviços, preços, horários e dias fechados ficam em `lib/config.ts`. **Os preços atuais são exemplos.**

## 4. Publicar

Envie para o GitHub e importe o repositório na Vercel. Cadastre lá as mesmas variáveis do `.env.local`.

## Antes de usar com clientes reais

Esta versão é para testes. A permissão `testes_acesso_total`, criada pelo SQL, deixa qualquer pessoa com o endereço do app ler, alterar e apagar agendamentos direto no banco. A senha protege a tela do painel, mas não o banco.

Antes de divulgar o app:

1. Trocar a senha única por login do Supabase Auth.
2. Remover `testes_acesso_total` e liberar leitura e edição só para o lava-jato.
3. Passar a consulta, a remarcação e o cancelamento do cliente para funções no servidor.

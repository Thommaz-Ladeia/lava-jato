# BOX DETAIL

App de agendamento de lavagem de carros e motos, feito com Next.js e Supabase.

- **Agendar:** tipo de veículo (moto, hatch, sedan ou SUV), serviço, dia, horário previsto e dados do cliente.
- **Serviços:** preços previstos por tipo de veículo.
- **Meus horários:** o cliente consulta pelo celular, remarca ou cancela.
- **Painel** (`/painel`): o lava-jato confirma pedidos, ajusta horário e preço, encaixa veículos e avisa o cliente no WhatsApp quando fica pronto. Tem busca por nome, celular ou placa e a tabela de preços.
- **Resumo** (no painel): recebido e a receber por dia, semana, mês ou período, com gráficos, filtros e lista. "Recebido" é o que foi pago, contado na data do pagamento. A forma (Pix, dinheiro, débito ou crédito) e a data são registradas ao entregar; também dá para entregar e receber depois.

O horário e o preço são previsões. Mais de um veículo pode pedir o mesmo horário, e o lava-jato ajusta no painel.

## 1. Preparar o Supabase

1. Abra **SQL Editor > New query**, cole o conteúdo de `supabase/tabela.sql` e clique em **Run**. Ele cria ou completa a tabela `agenda_lavajato` sem apagar agendamentos e protege os dados.
2. Em **Authentication > Users > Add user > Create new user**, crie a conta do dono com e-mail e senha forte, e marque **Auto Confirm User**.
3. Abra `supabase/dono.sql`, troque o e-mail pelo dessa conta e rode no **SQL Editor**.
4. Para carregar os exemplos, abra **Table Editor > agenda_lavajato > Insert > Import data from CSV** e escolha `supabase/agenda_lavajato.csv`.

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
| `NEXT_PUBLIC_WHATSAPP` | WhatsApp do lava-jato com DDD (opcional) |

O app abre em http://localhost:3000.

## 3. Mudar preços e horários

Nome, serviços, preços, horários e dias fechados ficam em `lib/config.ts`. **Os preços atuais são exemplos.**

## 4. Publicar

Envie para o GitHub e importe o repositório na Vercel. Cadastre lá as mesmas variáveis do `.env.local`.

## Segurança

- O painel exige login. A tabela só pode ser lida e alterada por contas da lista `donos`; ter uma conta no Supabase não basta.
- O cliente agenda, consulta, remarca e cancela por funções do banco, sem ler a tabela.
- "Meus horários" pede só o celular: quem souber o número de um cliente vê, remarca ou cancela os horários dele. Antes de divulgar o app, vale confirmar o número por código.

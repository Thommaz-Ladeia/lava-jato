-- BOX DETAIL: libera o painel para o dono.
-- 1. Crie a conta em Authentication > Users > Add user > Create new user (marque "Auto Confirm User").
-- 2. Troque o e-mail abaixo pelo da conta e rode em SQL Editor > New query > Run.
do $$
declare
  conta uuid;
begin
  select id into conta from auth.users where lower(email) = lower('EMAIL-DO-DONO@exemplo.com');
  if conta is null then
    raise exception 'Conta não encontrada. Crie o usuário em Authentication > Users e confira o e-mail neste arquivo.';
  end if;
  insert into public.donos (user_id) values (conta) on conflict do nothing;
end $$;

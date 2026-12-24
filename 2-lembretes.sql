-- =====================================================================
-- IRON RATS · lembretes por notificação (opcional)
-- Rode DEPOIS do 1-supabase.sql e de publicar a função "lembretes".
-- Cole tudo no SQL Editor e toque em RUN. Pode rodar de novo.
-- Não é preciso editar nada: as chaves são criadas sozinhas no servidor.
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Guardado só para o servidor: sem política de RLS e sem permissão, o app não lê.
create table if not exists public.segredos_servidor (nome text primary key, valor text not null);
alter table public.segredos_servidor enable row level security;
revoke all on public.segredos_servidor from anon, authenticated;
grant select, insert, update on public.segredos_servidor to service_role;
insert into public.segredos_servidor (nome, valor)
values ('cron', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (nome) do nothing;

-- Evita mandar o mesmo lembrete duas vezes.
create table if not exists public.lembretes_enviados (
  user_id  uuid not null references auth.users(id) on delete cascade,
  lembrete text not null,
  quando   timestamp not null,
  primary key (user_id, lembrete, quando)
);
alter table public.lembretes_enviados enable row level security;
revoke all on public.lembretes_enviados from anon, authenticated;
grant all on public.lembretes_enviados to service_role;
grant select, delete on public.inscricoes_push to service_role;

create or replace function public.carga_hora_local(f text, t timestamptz)
returns timestamp language plpgsql stable set search_path = '' as $$
begin
  return t at time zone coalesce(nullif(f, ''), 'America/Sao_Paulo');
exception when others then
  return t at time zone 'America/Sao_Paulo';
end $$;
revoke all on function public.carga_hora_local(text, timestamptz) from public, anon, authenticated;

-- Lembretes que venceram nos últimos 15 minutos. Já marca como enviados.
create or replace function public.lembretes_vencidos(agora timestamptz default now())
returns table (user_id uuid, id text, texto text, rota text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  delete from public.lembretes_enviados e where e.quando < (agora at time zone 'UTC') - interval '3 days';
  return query
  with bons as materialized (
    select l.user_id, l.id, l.dados, public.carga_hora_local(l.dados->>'fuso', agora) as aqui
    from public.lembretes l
    where not l.excluido and l.dados->>'ativo' = 'true'
      and l.dados->>'hora' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      and jsonb_typeof(l.dados->'dias') = 'array'
      and exists (select 1 from public.inscricoes_push i where i.user_id = l.user_id)
  ), horas as (       -- hoje e ontem, para o lembrete de 23:58 não se perder
    select b.*, b.aqui::date - d as dia, (b.aqui::date - d) + (b.dados->>'hora')::time as quando
    from bons b cross join generate_series(0, 1) d
  ), novos as (
    insert into public.lembretes_enviados (user_id, lembrete, quando)
    select h.user_id, h.id, h.quando from horas h
    where h.quando <= h.aqui and h.quando > h.aqui - interval '15 minutes'
      and h.dados->'dias' @> to_jsonb(extract(dow from h.dia)::int)
    on conflict do nothing
    returning lembretes_enviados.user_id, lembretes_enviados.lembrete
  )
  select n.user_id, n.lembrete, left(l.dados->>'texto', 120), left(coalesce(l.dados->>'rota', 'hoje'), 40)
  from novos n join public.lembretes l on l.user_id = n.user_id and l.id = n.lembrete;
end $$;
revoke all on function public.lembretes_vencidos(timestamptz) from public, anon, authenticated;
grant execute on function public.lembretes_vencidos(timestamptz) to service_role;

-- Chama a função "lembretes". O endereço é gravado por ela na primeira vez
-- que alguém liga as notificações no app.
create or replace function public.carga_chamar_lembretes()
returns void language plpgsql security definer set search_path = '' as $$
declare endereco text; segredo text;
begin
  select valor into endereco from public.segredos_servidor where nome = 'url';
  select valor into segredo  from public.segredos_servidor where nome = 'cron';
  if endereco is null or not exists (select 1 from public.inscricoes_push) then return; end if;
  perform net.http_post(url := endereco, body := '{"acao":"cron"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', segredo),
    timeout_milliseconds := 30000);
end $$;
revoke all on function public.carga_chamar_lembretes() from public, anon, authenticated;

select cron.schedule('carga-lembretes', '*/5 * * * *', 'select public.carga_chamar_lembretes()');
notify pgrst, 'reload schema';

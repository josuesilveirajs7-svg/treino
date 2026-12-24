-- =====================================================================
-- IRON RATS · banco de dados (Supabase / PostgreSQL)
-- Cole TUDO no SQL Editor do Supabase e toque em RUN. Pode rodar de novo
-- quando quiser: nada é apagado.
-- =====================================================================

-- 1) Regras que valem para todas as tabelas -----------------------------
-- "atualizado_em" vem do aparelho; vence sempre a edição mais recente.
-- "servidor_em" é o relógio do servidor, usado para baixar só as novidades.
create or replace function public.carga_antes_de_gravar()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.atualizado_em < old.atualizado_em then
      return null;                       -- edição antiga: ignora
    end if;
    new.user_id := old.user_id;
  end if;
  if new.atualizado_em > now() + interval '5 minutes' then
    new.atualizado_em := now();          -- relógio do aparelho adiantado
  end if;
  new.servidor_em := clock_timestamp();
  return new;
end $$;

-- 2) Uma tabela por assunto, todas com o mesmo formato e com RLS ---------
do $$
declare
  t text;
  tabelas text[] := array[
    'perfil','ajustes',                                     -- cadastro
    'exercicios','exercicio_prefs','rotinas','programas',   -- planejamento
    'sessoes','cardios',                                    -- treinos feitos
    'pesos','medidas','fotos',                              -- corpo
    'diario','alimentos','receitas','planos_alimentares',   -- dieta
    'compras','agua','suplementos','suplemento_tomadas','jejuns',
    'habitos','desafios','conquistas','lembretes'];         -- hábitos
begin
  foreach t in array tabelas loop
    execute format($f$
      create table if not exists public.%I (
        user_id       uuid        not null default auth.uid()
                                  references auth.users(id) on delete cascade,
        id            text        not null check (length(id) between 1 and 80),
        dados         jsonb       not null default '{}'::jsonb
                                  check (pg_column_size(dados) < 1000000),
        atualizado_em timestamptz not null default now(),
        excluido      boolean     not null default false,
        servidor_em   timestamptz not null default clock_timestamp(),
        primary key (user_id, id)
      )$f$, t);
    execute format('create index if not exists %I on public.%I (user_id, servidor_em)', t||'_novidades', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "dono" on public.%I', t);
    execute format('create policy "dono" on public.%I for all to authenticated
                    using ((select auth.uid()) = user_id)
                    with check ((select auth.uid()) = user_id)', t);
    execute format('drop trigger if exists antes_de_gravar on public.%I', t);
    execute format('create trigger antes_de_gravar before insert or update on public.%I
                    for each row execute function public.carga_antes_de_gravar()', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- 3) Baixar novidades de todas as tabelas em uma chamada só --------------
-- Roda com as permissões de quem chama: a RLS continua valendo.
create or replace function public.novidades(desde timestamptz, limite int default 500)
returns table (tabela text, id text, dados jsonb, atualizado_em timestamptz,
               excluido boolean, servidor_em timestamptz)
language plpgsql stable security invoker set search_path = '' as $$
declare
  t text;
  consulta text := '';
begin
  foreach t in array array[
    'perfil','ajustes','exercicios','exercicio_prefs','rotinas','programas',
    'sessoes','cardios','pesos','medidas','fotos','diario','alimentos','receitas',
    'planos_alimentares','compras','agua','suplementos','suplemento_tomadas','jejuns',
    'habitos','desafios','conquistas','lembretes'] loop
    consulta := consulta || case when consulta = '' then '' else ' union all ' end || format(
      '(select %L::text, id, dados, atualizado_em, excluido, servidor_em from public.%I
        where user_id = (select auth.uid()) and servidor_em > $1 order by servidor_em limit $2)', t, t);
  end loop;
  return query execute
    'select * from (' || consulta || ') x order by servidor_em limit $2'
    using desde, least(greatest(limite, 1), 500);
end $$;
revoke all on function public.novidades(timestamptz, int) from public, anon;
grant execute on function public.novidades(timestamptz, int) to authenticated;

-- 4) Notificações push (endereço de cada aparelho) -----------------------
create table if not exists public.inscricoes_push (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint  text not null check (endpoint like 'https://%' and length(endpoint) < 1000),
  p256dh    text not null check (length(p256dh) < 200),
  auth      text not null check (length(auth) < 100),
  fuso      text not null default 'America/Sao_Paulo' check (length(fuso) < 64),
  criado_em timestamptz not null default now(),
  primary key (user_id, endpoint)
);
alter table public.inscricoes_push enable row level security;
drop policy if exists "dono" on public.inscricoes_push;
create policy "dono" on public.inscricoes_push for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.inscricoes_push from anon;
grant select, insert, update, delete on public.inscricoes_push to authenticated;

-- 5) Uso da IA: cada pessoa só LÊ o próprio; quem grava é o servidor -----
create table if not exists public.uso_ia (
  user_id uuid not null references auth.users(id) on delete cascade,
  dia     date not null default current_date,
  total   int  not null default 0,
  primary key (user_id, dia)
);
alter table public.uso_ia enable row level security;
drop policy if exists "dono le" on public.uso_ia;
create policy "dono le" on public.uso_ia for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.uso_ia from anon, authenticated;
grant select on public.uso_ia to authenticated;
grant all on public.uso_ia to service_role;

create or replace function public.contar_uso_ia(quem uuid, maximo int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.uso_ia as u (user_id, dia, total) values (quem, current_date, 1)
  on conflict (user_id, dia) do update set total = u.total + 1
    where u.total < maximo
  returning total into n;
  return n is not null and n <= maximo;
end $$;
revoke all on function public.contar_uso_ia(uuid, int) from public, anon, authenticated;
grant execute on function public.contar_uso_ia(uuid, int) to service_role;

-- 6) Fotos: bucket privado, cada pessoa só enxerga a própria pasta -------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg','image/webp','image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "carga fotos do dono" on storage.objects;
create policy "carga fotos do dono" on storage.objects for all to authenticated
  using      (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 7) Excluir a conta e TUDO dela (as tabelas apagam em cascata) ----------
create or replace function public.excluir_minha_conta()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

notify pgrst, 'reload schema';

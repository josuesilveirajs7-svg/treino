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

-- 8) Competição: ranking de presença entre quem aceitou participar -------
-- As tabelas de treino continuam privadas. O ranking só devolve apelido,
-- dias treinados e faltas, e só para quem também participa.
create table if not exists public.competicao (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  apelido   text check (length(apelido) between 2 and 20),
  cor       int  not null default 0 check (cor between 0 and 4),
  ativo     boolean not null default true,
  entrou_em date not null,
  saiu_em   date
);
create unique index if not exists competicao_apelido on public.competicao (lower(apelido));
-- meta de dias por semana, com a data em que passou a valer
create table if not exists public.competicao_metas (
  user_id uuid not null references auth.users(id) on delete cascade,
  desde   date not null,
  meta    int  not null check (meta between 1 and 7),
  primary key (user_id, desde)
);
alter table public.competicao enable row level security;
alter table public.competicao_metas enable row level security;
revoke all on public.competicao, public.competicao_metas from anon, authenticated;
drop policy if exists "dono le" on public.competicao;
create policy "dono le" on public.competicao for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.competicao to authenticated;
create index if not exists sessoes_dia on public.sessoes (user_id, (dados->>'data'));
create index if not exists cardios_dia on public.cardios (user_id, (dados->>'data'));

create or replace function public.competicao_hoje() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

create or replace function public.competicao_dias(perfil jsonb) returns int
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(perfil->'diasSemana') = 'array'
    then least(7, greatest(1, jsonb_array_length(perfil->'diasSemana'))) else 3 end $$;

-- mudou os dias de treino no perfil: a meta nova vale na próxima segunda
create or replace function public.competicao_meta_mudou() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  nova int := public.competicao_dias(new.dados);
  prox date := date_trunc('week', public.competicao_hoje())::date + 7;
begin
  if new.excluido or not exists (select 1 from public.competicao c where c.user_id = new.user_id) then return null; end if;
  delete from public.competicao_metas m where m.user_id = new.user_id and m.desde = prox;
  if nova is distinct from (select m.meta from public.competicao_metas m where m.user_id = new.user_id order by m.desde desc limit 1) then
    insert into public.competicao_metas values (new.user_id, prox, nova);
  end if;
  return null;
end $$;
drop trigger if exists competicao_meta on public.perfil;
create trigger competicao_meta after insert or update on public.perfil
  for each row execute function public.competicao_meta_mudou();

create or replace function public.competicao_entrar(nome text, cor_nova int default 0)
returns void language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  hj date := public.competicao_hoje();
  limpo text := btrim(regexp_replace(nome, '\s+', ' ', 'g'));
  antes public.competicao;
begin
  if eu is null then raise exception 'não autenticado'; end if;
  if limpo is null or length(limpo) not between 2 and 20 or limpo ~ '[[:cntrl:]<>@]' then
    raise exception 'apelido_invalido'; end if;
  select * into antes from public.competicao c where c.user_id = eu;
  begin
    if antes.user_id is null then
      insert into public.competicao (user_id, apelido, cor, entrou_em) values (eu, limpo, cor_nova, hj);
    else
      -- sair e voltar logo em seguida não zera as faltas
      update public.competicao c set apelido = limpo, cor = cor_nova, ativo = true, saiu_em = null,
        entrou_em = case when antes.ativo or antes.saiu_em > hj - 28 then antes.entrou_em else hj end
      where c.user_id = eu;
    end if;
  exception when unique_violation then raise exception 'apelido_em_uso';
  end;
  if not exists (select 1 from public.competicao_metas m where m.user_id = eu) then
    insert into public.competicao_metas
    select eu, date_trunc('week', hj)::date, public.competicao_dias((select p.dados from public.perfil p where p.user_id = eu and p.id = 'perfil' and not p.excluido));
  end if;
end $$;

create or replace function public.competicao_sair()
returns void language sql security definer set search_path = '' as $$
  update public.competicao set ativo = false, apelido = null, saiu_em = public.competicao_hoje()
  where user_id = auth.uid() and ativo $$;

-- semanas: 1 = esta; 4 = esta e as três anteriores; 12 = as últimas doze.
-- Falta = dia da meta semanal que não foi cumprido. Na semana atual só conta
-- quando já não sobram dias para cumprir a meta.
create or replace function public.ranking(semanas int default 4)
returns table (eu boolean, apelido text, cor int, dias int, meta int, faltas int, semana int[], desde date)
language plpgsql stable security definer set search_path = '' as $$
declare
  hj date := public.competicao_hoje();
  seg date := date_trunc('week', hj)::date;
  ini date := seg - 7 * (least(greatest(coalesce(semanas, 4), 1), 12) - 1);
begin
  if not exists (select 1 from public.competicao c where c.user_id = auth.uid() and c.ativo) then
    raise exception 'fora_da_competicao'; end if;
  return query
  with gente as materialized (select c.* from public.competicao c where c.ativo),
  calendario as materialized (select d::date as dia, d::date::text as txt from generate_series(ini, hj, interval '1 day') d),
  -- a data é comparada como texto: um registro com data estranha é ignorado
  treinos as (
    select s.user_id, s.dados->>'data' as txt from public.sessoes s join gente g using (user_id)
    where s.dados->>'data' between ini::text and hj::text and not s.excluido
      and jsonb_path_exists(s.dados, '$.ex[*].series[*] ? (@.ok == true)')
    union
    select s.user_id, s.dados->>'data' from public.cardios s join gente g using (user_id)
    where s.dados->>'data' between ini::text and hj::text and not s.excluido
      and jsonb_path_exists(s.dados, '$ ? (@.seg >= 600)')
  ),
  feitos as materialized (
    select g.user_id, k.dia, date_trunc('week', k.dia)::date as s
    from treinos t join calendario k using (txt) join gente g using (user_id)
    where k.dia >= date_trunc('week', g.entrou_em)::date
  ),
  contados as materialized (
    select f.user_id, f.s, count(*)::int as fez, count(*) filter (where f.dia = hj)::int as fez_hoje,
      array_agg(extract(isodow from f.dia)::int order by f.dia) as quais
    from feitos f group by f.user_id, f.s
  ),
  porsemana as (
    select g.user_id, w::date as s, coalesce(c.fez, 0) as fez, coalesce(c.fez_hoje, 0) as fez_hoje,
      least((select m.meta from public.competicao_metas m where m.user_id = g.user_id
             order by (m.desde <= w::date) desc, case when m.desde <= w::date then m.desde end desc, m.desde limit 1),
            w::date + 7 - greatest(g.entrou_em, w::date)) as meta
    from gente g cross join generate_series(ini, seg, interval '7 days') w
    left join contados c on c.user_id = g.user_id and c.s = w::date
    where w::date + 6 >= g.entrou_em
  ),
  soma as (
    select p.user_id, sum(p.fez)::int as dias, sum(p.meta)::int as meta,
      sum(greatest(0, p.meta - p.fez - case when p.s < seg then 0 else seg + 7 - hj - p.fez_hoje end))::int as faltas
    from porsemana p group by p.user_id
  )
  select g.user_id = auth.uid(), g.apelido, g.cor, x.dias, x.meta, x.faltas,
    coalesce(c.quais, '{}'), g.entrou_em
  from gente g join soma x using (user_id) left join contados c on c.user_id = g.user_id and c.s = seg
  order by x.faltas, x.dias desc, lower(g.apelido) limit 500;
end $$;
revoke all on function public.competicao_hoje(), public.competicao_dias(jsonb), public.competicao_meta_mudou(),
  public.competicao_entrar(text, int), public.competicao_sair(), public.ranking(int) from public, anon;
grant execute on function public.competicao_entrar(text, int), public.competicao_sair(), public.ranking(int) to authenticated;

notify pgrst, 'reload schema';

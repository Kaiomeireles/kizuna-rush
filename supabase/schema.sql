-- Kizuna Rush · ranking global
--
-- Como usar: no painel do Supabase, abra "SQL Editor", cole este arquivo
-- inteiro e clique em "Run". Pode rodar de novo sem medo: tudo é idempotente.
-- Passo a passo completo em docs/RANKING_ONLINE.md.
--
-- Segurança, em resumo:
--   * A tabela é pública só para LEITURA, e só das colunas do ranking
--     (o identificador do aparelho fica escondido).
--   * Ninguém escreve direto na tabela: só pelas funções abaixo, que validam
--     a partida e limitam uma partida a cada 20 segundos por aparelho.
--   * As regras (constraints) recusam pontuações impossíveis.
--   Não impede um trapaceiro esperto de fabricar uma partida plausível;
--   para uma demo, isso é suficiente.

create table if not exists public.scores (
  id          uuid primary key default gen_random_uuid(),
  device      text not null,
  name        text not null check (char_length(name) between 1 and 16),
  hero_id     text not null check (hero_id in ('akari', 'daichi', 'yumi')),
  seconds     integer not null check (seconds between 0 and 600),
  kills       integer not null check (kills between 0 and 30000),
  level       integer not null check (level between 1 and 150),
  victory     boolean not null,
  score       integer not null,
  week        text not null,
  version     text,
  created_at  timestamptz not null default now(),

  -- Mesma fórmula de js/leaderboard.js (scoreFor).
  constraint scores_formula check (
    score = seconds * 10 + kills + level * 50 + case when victory then 2000 else 0 end
  ),
  -- Vitória só existe quem sobreviveu aos 10 minutos.
  constraint scores_victory_time check (not victory or seconds >= 590),
  -- Limites de plausibilidade: abates e níveis por segundo.
  constraint scores_kills_rate check (kills <= seconds * 25 + 100),
  constraint scores_level_rate check (level <= 5 + seconds / 3)
);

-- v0.3: a partida guarda o mapa e a Ameaça, para o ranking não misturar Ameaça 0 com Ameaça 5.
alter table public.scores add column if not exists map_id text not null default 'asakusa';
alter table public.scores add column if not exists threat smallint not null default 0;
alter table public.scores drop constraint if exists scores_map_check;
alter table public.scores add constraint scores_map_check check (map_id in ('asakusa', 'kyoto', 'patio'));
alter table public.scores drop constraint if exists scores_threat_check;
alter table public.scores add constraint scores_threat_check check (threat between 0 and 5);

create index if not exists scores_score_idx on public.scores (score desc);
create index if not exists scores_week_score_idx on public.scores (week, score desc);
create index if not exists scores_device_idx on public.scores (device, created_at desc);

alter table public.scores enable row level security;

drop policy if exists "ranking e publico para leitura" on public.scores;
create policy "ranking e publico para leitura"
  on public.scores for select
  to anon, authenticated
  using (true);

-- Leitura só das colunas do ranking; nada de escrever direto.
revoke all on public.scores from anon, authenticated;
grant select (id, name, hero_id, seconds, kills, level, victory, score, week, created_at, map_id, threat)
  on public.scores to anon, authenticated;

-- ---------------------------------------------------------------
-- Filtro de apelido: o ranking é público. Mesma ideia de js/nomes.js, em versão curta.
-- ---------------------------------------------------------------
create or replace function public.unaccent_basic(p text)
returns text
language sql
immutable
as $$
  select translate(p, 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN');
$$;

create or replace function public.nome_ok(p_name text)
returns boolean
language sql
immutable
as $$
  select translate(lower(public.unaccent_basic(p_name)), '013457@$!', 'oieastasi') !~
    '(caralho|cacete|merda|bosta|buceta|piroca|punheta|fodase|cuzao|arrombado|babaca|vagabundo|fuck|shit|bitch|asshole|nigger|faggot|nazi|hitler)';
$$;

-- ---------------------------------------------------------------
-- Enviar uma partida. Devolve a posição no mundo e na semana,
-- dentro do mesmo mapa e da mesma Ameaça.
-- ---------------------------------------------------------------
drop function if exists public.submit_score(text, text, text, integer, integer, integer, boolean, integer, text);

create or replace function public.submit_score(
  p_device   text,
  p_name     text,
  p_hero_id  text,
  p_seconds  integer,
  p_kills    integer,
  p_level    integer,
  p_victory  boolean,
  p_score    integer,
  p_version  text default null,
  p_map_id   text default 'asakusa',
  p_threat   integer default 0
)
returns table (out_id uuid, out_rank bigint, out_week_rank bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_week text := to_char(now() at time zone 'utc', 'IYYY-"W"IW');
  v_id   uuid;
  v_name text;
begin
  if char_length(coalesce(p_device, '')) not between 8 and 64 then
    raise exception 'aparelho invalido';
  end if;

  if exists (
    select 1 from public.scores s
    where s.device = p_device and s.created_at > now() - interval '20 seconds'
  ) then
    raise exception 'partidas seguidas demais';
  end if;

  v_name := case when public.nome_ok(btrim(p_name)) then btrim(p_name) else 'Anônimo' end;

  insert into public.scores (device, name, hero_id, seconds, kills, level, victory, score, week, version, map_id, threat)
  values (p_device, v_name, p_hero_id, p_seconds, p_kills, p_level, p_victory, p_score, v_week, left(p_version, 16), p_map_id, p_threat)
  returning scores.id into v_id;

  return query
    select
      v_id,
      (select count(*) + 1 from public.scores s where s.map_id = p_map_id and s.threat = p_threat and s.score > p_score),
      (select count(*) + 1 from public.scores s where s.map_id = p_map_id and s.threat = p_threat and s.week = v_week and s.score > p_score);
end;
$$;

-- ---------------------------------------------------------------
-- Trocar o nome de uma partida recém-enviada (o jogador digita depois).
-- Só vale para o mesmo aparelho e nos primeiros 15 minutos.
-- ---------------------------------------------------------------
create or replace function public.rename_score(
  p_id      uuid,
  p_device  text,
  p_name    text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.scores
     set name = case when public.nome_ok(btrim(p_name)) then btrim(p_name) else 'Anônimo' end
   where id = p_id
     and device = p_device
     and created_at > now() - interval '15 minutes';
end;
$$;

revoke all on function public.submit_score(text, text, text, integer, integer, integer, boolean, integer, text, text, integer) from public;
revoke all on function public.rename_score(uuid, text, text) from public;
grant execute on function public.submit_score(text, text, text, integer, integer, integer, boolean, integer, text, text, integer) to anon, authenticated;
grant execute on function public.rename_score(uuid, text, text) to anon, authenticated;

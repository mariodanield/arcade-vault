-- Tablas, índice, vista, RLS y permisos (SPEC 06).

create table public.games (
  id text primary key,
  title text not null,
  short text not null,
  long text not null,
  cat text not null check (cat in ('ARCADE', 'PUZZLE', 'SHOOTER', 'VERSUS')),
  cover text not null,
  color text not null check (color in ('cyan', 'magenta', 'green', 'yellow')),
  controls text,
  playable boolean not null default false,
  sort_order integer not null unique
);

create table public.scores (
  id bigint generated always as identity primary key,
  game_id text not null references public.games (id),
  player_name text not null check (
    char_length(player_name) between 1 and 10
    and player_name = regexp_replace(player_name, '^\s+|\s+$', '', 'g')
    and player_name = upper(player_name)
  ),
  score integer not null check (score between 1 and 10000000),
  created_at timestamptz not null default now()
);

create index scores_ranking_idx on public.scores (game_id, score desc, created_at);

create view public.game_stats
with (security_invoker = true) as
select g.id as game_id, max(s.score) as best, count(s.id)::integer as plays
from public.games g
left join public.scores s on s.game_id = g.id
group by g.id;

alter table public.games enable row level security;
alter table public.scores enable row level security;

create policy "Catálogo visible para todos" on public.games
  for select to anon, authenticated using (true);

create policy "Puntuaciones visibles para todos" on public.scores
  for select to anon, authenticated using (true);

create policy "Guardar solo en juegos jugables" on public.scores
  for insert to anon, authenticated
  with check (
    exists (select 1 from public.games g where g.id = game_id and g.playable)
  );

-- Supabase concede todo por defecto: se revoca y se concede lo justo.
revoke all on public.games, public.scores, public.game_stats from anon, authenticated;
grant select on public.games, public.scores, public.game_stats to anon, authenticated;
-- id y created_at los pone la base de datos: así no se puede falsear el desempate.
grant insert (game_id, player_name, score) on public.scores to anon, authenticated;

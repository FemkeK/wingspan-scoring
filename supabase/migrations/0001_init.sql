-- Wingspan scoring app: initial schema
-- Single shared friend group. RLS trust boundary = "can this user authenticate at all"
-- (enforced by disabling public signup + inviting known emails in the Supabase dashboard),
-- not per-row ownership checks.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- players
-- ---------------------------------------------------------------------------
create table public.players (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.players enable row level security;

create policy players_select on public.players for select to authenticated using (true);
create policy players_insert on public.players for insert to authenticated with check (true);
create policy players_update on public.players for update to authenticated using (true) with check (true);
create policy players_delete on public.players for delete to authenticated using (true);

-- ---------------------------------------------------------------------------
-- games
-- ---------------------------------------------------------------------------
create table public.games (
  id            uuid primary key default gen_random_uuid(),
  played_on     date not null,
  uses_europe   boolean not null default false,
  uses_oceania  boolean not null default false,
  uses_asia     boolean not null default false,
  uses_americas boolean not null default false,
  notes         text,
  created_by    uuid references auth.users(id) default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint games_has_expansion check (
    uses_europe or uses_oceania or uses_asia or uses_americas
  )
);

create index idx_games_played_on on public.games (played_on);

alter table public.games enable row level security;

create policy games_select on public.games for select to authenticated using (true);
create policy games_insert on public.games for insert to authenticated with check (true);
create policy games_update on public.games for update to authenticated using (true) with check (true);
create policy games_delete on public.games for delete to authenticated using (true);

-- ---------------------------------------------------------------------------
-- game_scores
-- ---------------------------------------------------------------------------
create table public.game_scores (
  id                uuid primary key default gen_random_uuid(),
  game_id           uuid not null references public.games(id) on delete cascade,
  player_id         uuid not null references public.players(id) on delete restrict,
  birds             integer check (birds >= 0),
  bonus_cards       integer check (bonus_cards >= 0),
  round_goals       integer check (round_goals >= 0),
  eggs              integer check (eggs >= 0),
  food_on_cards     integer check (food_on_cards >= 0),
  tucked_cards      integer check (tucked_cards >= 0),
  nectar            integer check (nectar >= 0),           -- Oceania only
  duet_group        integer check (duet_group >= 0),       -- Asia only
  hummingbird_track integer check (hummingbird_track >= 0), -- Asia only
  total integer generated always as (
    coalesce(birds, 0) + coalesce(bonus_cards, 0) + coalesce(round_goals, 0) +
    coalesce(eggs, 0) + coalesce(food_on_cards, 0) + coalesce(tucked_cards, 0) +
    coalesce(nectar, 0) + coalesce(duet_group, 0) + coalesce(hummingbird_track, 0)
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, player_id)
);

create index idx_game_scores_player on public.game_scores (player_id);
create index idx_game_scores_game on public.game_scores (game_id);

alter table public.game_scores enable row level security;

create policy game_scores_select on public.game_scores for select to authenticated using (true);
create policy game_scores_insert on public.game_scores for insert to authenticated with check (true);
create policy game_scores_update on public.game_scores for update to authenticated using (true) with check (true);
create policy game_scores_delete on public.game_scores for delete to authenticated using (true);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger games_set_updated_at before update on public.games
  for each row execute function public.set_updated_at();
create trigger game_scores_set_updated_at before update on public.game_scores
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- create_game_with_scores: atomic insert of a game + all its player scores
-- security invoker (not definer) so RLS still applies under the caller's role
-- ---------------------------------------------------------------------------
create or replace function public.create_game_with_scores(
  p_played_on date,
  p_uses_europe boolean,
  p_uses_oceania boolean,
  p_uses_asia boolean,
  p_uses_americas boolean,
  p_notes text,
  p_scores jsonb -- [{"player_id": "...", "birds": 10, "bonus_cards": 5, ...}, ...]
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_game_id uuid;
begin
  insert into public.games (played_on, uses_europe, uses_oceania, uses_asia, uses_americas, notes)
  values (p_played_on, p_uses_europe, p_uses_oceania, p_uses_asia, p_uses_americas, p_notes)
  returning id into v_game_id;

  insert into public.game_scores (
    game_id, player_id, birds, bonus_cards, round_goals, eggs,
    food_on_cards, tucked_cards, nectar, duet_group, hummingbird_track
  )
  select
    v_game_id,
    (elem->>'player_id')::uuid,
    (elem->>'birds')::int,
    (elem->>'bonus_cards')::int,
    (elem->>'round_goals')::int,
    (elem->>'eggs')::int,
    (elem->>'food_on_cards')::int,
    (elem->>'tucked_cards')::int,
    (elem->>'nectar')::int,
    (elem->>'duet_group')::int,
    (elem->>'hummingbird_track')::int
  from jsonb_array_elements(p_scores) as elem;

  return v_game_id;
end;
$$;

grant execute on function public.create_game_with_scores to authenticated;

-- ---------------------------------------------------------------------------
-- score_details: flattened join view used as the single source for stats
-- security_invoker = true is critical: without it the view would run with the
-- owning role's privileges and silently bypass the RLS policies above.
-- ---------------------------------------------------------------------------
create or replace view public.score_details
with (security_invoker = true) as
select
  gs.id as score_id,
  g.id as game_id,
  g.played_on,
  extract(year from g.played_on)::int as played_year,
  extract(month from g.played_on)::int as played_month,
  g.uses_europe, g.uses_oceania, g.uses_asia, g.uses_americas,
  p.id as player_id,
  p.name as player_name,
  gs.birds, gs.bonus_cards, gs.round_goals, gs.eggs, gs.food_on_cards, gs.tucked_cards,
  gs.nectar, gs.duet_group, gs.hummingbird_track, gs.total
from public.game_scores gs
join public.games g on g.id = gs.game_id
join public.players p on p.id = gs.player_id;

grant select on public.score_details to authenticated;

-- ---------------------------------------------------------------------------
-- update_game_with_scores: atomic update of a game + full replace of its
-- player scores (simpler and safer than diffing an edited player roster).
-- security invoker so RLS still applies under the caller's role.
-- ---------------------------------------------------------------------------
create or replace function public.update_game_with_scores(
  p_game_id uuid,
  p_played_on date,
  p_uses_europe boolean,
  p_uses_oceania boolean,
  p_uses_asia boolean,
  p_uses_americas boolean,
  p_notes text,
  p_scores jsonb
) returns void
language plpgsql
security invoker
as $$
begin
  update public.games
  set played_on = p_played_on,
      uses_europe = p_uses_europe,
      uses_oceania = p_uses_oceania,
      uses_asia = p_uses_asia,
      uses_americas = p_uses_americas,
      notes = p_notes
  where id = p_game_id;

  delete from public.game_scores where game_id = p_game_id;

  insert into public.game_scores (
    game_id, player_id, birds, bonus_cards, round_goals, eggs,
    food_on_cards, tucked_cards, nectar, duet_group, hummingbird_track
  )
  select
    p_game_id,
    (elem->>'player_id')::uuid,
    (elem->>'birds')::int,
    (elem->>'bonus_cards')::int,
    (elem->>'round_goals')::int,
    (elem->>'eggs')::int,
    (elem->>'food_on_cards')::int,
    (elem->>'tucked_cards')::int,
    (elem->>'nectar')::int,
    (elem->>'duet_group')::int,
    (elem->>'hummingbird_track')::int
  from jsonb_array_elements(p_scores) as elem;
end;
$$;

grant execute on function public.update_game_with_scores to authenticated;

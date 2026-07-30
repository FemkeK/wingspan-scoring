-- Wingspan scoring app: track who started each game.
-- Nullable: historical games won't have this, and it stays optional going forward.

alter table public.games
  add column starting_player_id uuid references public.players(id) on delete set null;

-- ---------------------------------------------------------------------------
-- create_game_with_scores / update_game_with_scores: add p_starting_player_id.
-- Postgres treats a changed argument list as a new overload rather than a
-- replace, so the old signatures must be dropped first.
-- ---------------------------------------------------------------------------
drop function if exists public.create_game_with_scores(
  date, boolean, boolean, boolean, boolean, text, jsonb
);
drop function if exists public.update_game_with_scores(
  uuid, date, boolean, boolean, boolean, boolean, text, jsonb
);

create or replace function public.create_game_with_scores(
  p_played_on date,
  p_uses_europe boolean,
  p_uses_oceania boolean,
  p_uses_asia boolean,
  p_uses_americas boolean,
  p_notes text,
  p_starting_player_id uuid,
  p_scores jsonb
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_game_id uuid;
begin
  insert into public.games (
    played_on, uses_europe, uses_oceania, uses_asia, uses_americas, notes, starting_player_id
  )
  values (
    p_played_on, p_uses_europe, p_uses_oceania, p_uses_asia, p_uses_americas, p_notes,
    p_starting_player_id
  )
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

create or replace function public.update_game_with_scores(
  p_game_id uuid,
  p_played_on date,
  p_uses_europe boolean,
  p_uses_oceania boolean,
  p_uses_asia boolean,
  p_uses_americas boolean,
  p_notes text,
  p_starting_player_id uuid,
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
      notes = p_notes,
      starting_player_id = p_starting_player_id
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

-- ---------------------------------------------------------------------------
-- score_details: append starting_player_id at the end (create or replace view
-- only allows adding columns at the end, not inserting/reordering them).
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
  gs.nectar, gs.duet_group, gs.hummingbird_track, gs.total,
  g.starting_player_id
from public.game_scores gs
join public.games g on g.id = gs.game_id
join public.players p on p.id = gs.player_id;

grant select on public.score_details to authenticated;

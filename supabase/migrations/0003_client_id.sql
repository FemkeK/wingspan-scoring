-- Makes creating a game idempotent. The app generates an id per game before
-- sending it; if the same game arrives twice (for example because the reply to
-- the first attempt got lost and it was queued offline), the existing game is
-- returned instead of a second one being created.
--
-- p_client_id has a default, so older versions of the app keep working.

alter table public.games add column if not exists client_id uuid unique;

drop function if exists public.create_game_with_scores(
  date, boolean, boolean, boolean, boolean, text, uuid, jsonb
);

create or replace function public.create_game_with_scores(
  p_played_on date,
  p_uses_europe boolean,
  p_uses_oceania boolean,
  p_uses_asia boolean,
  p_uses_americas boolean,
  p_notes text,
  p_starting_player_id uuid,
  p_scores jsonb,
  p_client_id uuid default null
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_game_id uuid;
begin
  -- A null client_id never conflicts, so this only skips real repeats.
  insert into public.games (
    played_on, uses_europe, uses_oceania, uses_asia, uses_americas, notes,
    starting_player_id, client_id
  )
  values (
    p_played_on, p_uses_europe, p_uses_oceania, p_uses_asia, p_uses_americas, p_notes,
    p_starting_player_id, p_client_id
  )
  on conflict (client_id) do nothing
  returning id into v_game_id;

  if v_game_id is null then
    select id into v_game_id from public.games where client_id = p_client_id;
    return v_game_id;
  end if;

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

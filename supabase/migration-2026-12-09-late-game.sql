-- Verified Final Siege and Overdrive progress per village. Safe to run again.
begin;

-- v0.17: public late-game progress is derived by check_base, including its verification budget.
alter table public.bases
  add column if not exists finale_beaten boolean not null default false,
  add column if not exists overdrive_power bigint not null default 0,
  add column if not exists overdrive_boundary jsonb,
  add column if not exists overdrive_peak bigint not null default 0,
  add column if not exists overdrive_credit numeric not null default 30,
  add column if not exists overdrive_credit_at timestamptz not null default now();

create or replace function public.check_base()
returns trigger language plpgsql set search_path = '' as $$
declare
  th int;
  cleared int;
  credit int := 0;
  supported int;
  tracks jsonb := coalesce(new.save -> 'overdrive', '{}'::jsonb);
  won jsonb := coalesce(new.save -> 'finaleBeaten', 'false'::jsonb);
  siege numeric;
  boundary numeric;
  best numeric;
  track record;
  lvl numeric;
  claimed numeric := 0;
  baseline bigint := 0;
  allowed bigint;
begin
  th := least(greatest(coalesce((new.save ->> 'townHallLevel')::int, 0), 0), 20); -- Village Hall 20 is the top level (v0.11)
  cleared := greatest(coalesce((new.save ->> 'wavesCleared')::int, 0), 0);
  new.town_hall := th;
  if tg_op = 'INSERT' then
    -- A village that starts with history (imported from a browser) can't be checked: it starts counted for
    -- at most its Village Hall level, and the rest is counted at the usual pace as it is played and saved.
    new.verified_cleared := least(cleared, th);
    new.max_nights := 0;
    new.last_night_at := now();
    new.best_wave := least(greatest(new.best_wave, 0), new.verified_cleared);
    new.best_wave_at := case when new.best_wave > 0 then now() end;
  else
    new.user_id := old.user_id;
    new.created_at := old.created_at;
    new.max_nights := old.max_nights;
    new.last_night_at := old.last_night_at;
    -- Fewer nights than counted (an older save came back): count from there.
    new.verified_cleared := least(old.verified_cleared, cleared);
    if cleared > new.verified_cleared then
      -- Nights not counted yet: at most one per 30 s since the last counted one, and 5 per save.
      credit := least(cleared - new.verified_cleared, 5,
        floor(extract(epoch from (now() - coalesce(old.last_night_at, old.created_at))) / 30)::int);
    end if;
    if credit > 0 then
      new.verified_cleared := new.verified_cleared + credit;
      new.last_night_at := now();
      if th >= 10 then new.max_nights := old.max_nights + credit; end if;
    end if;
    -- The furthest wave this village can have survived: every wave counted for it. It only goes up.
    supported := new.verified_cleared;
    new.best_wave := greatest(old.best_wave, least(greatest(new.best_wave, 0), supported));
    new.best_wave_at := case when new.best_wave > old.best_wave then now() else old.best_wave_at end;
  end if;
  -- v0.17: never accept caller-supplied verified columns, on insert or update.
  if jsonb_typeof(won) <> 'boolean' or jsonb_typeof(tracks) <> 'object' then
    raise exception 'Invalid late-game progress.';
  end if;
  for track in select * from jsonb_each(tracks) loop
    if track.key <> all(array['cannon','archer','mortar','wizard','firework','spear','multiTurret',
        'ksi','mousetrap','flock','ra','catapult','altar','queenAltar','mageAltar','caseoAltar'])
       or jsonb_typeof(track.value) <> 'number' then raise exception 'Invalid Overdrive track.'; end if;
    lvl := (track.value #>> '{}')::numeric;
    if lvl < 0 or lvl <> trunc(lvl) then raise exception 'Invalid Overdrive level.'; end if;
    if lvl > 0 and track.key = any(array['altar','queenAltar','mageAltar','caseoAltar']) and not exists (
      select 1 from jsonb_array_elements(new.save -> 'buildings') b
      where b ->> 'type' = track.key and b -> 'level' = '20'::jsonb
    ) then raise exception 'Hero Overdrive requires level 20.'; end if;
    claimed := claimed + lvl;
  end loop;
  if claimed > 9007199254740991 or (won = 'false'::jsonb and claimed > 0) then
    raise exception 'Invalid Overdrive Power.';
  end if;
  new.finale_beaten := false;
  if won = 'true'::jsonb then
    if jsonb_typeof(new.save #> '{endless,start}') is distinct from 'number' then
      raise exception 'Invalid Final Siege wave.';
    end if;
    siege := (new.save #>> '{endless,start}')::numeric;
    if siege < 150 or siege <> trunc(siege) or siege > cleared then raise exception 'Invalid Final Siege wave.'; end if;
    if jsonb_typeof(new.save #> '{endless,checkpoint}') is distinct from 'number' or
       jsonb_typeof(new.save #> '{endless,best}') is distinct from 'number' then raise exception 'Invalid Endless checkpoint.'; end if;
    boundary := (new.save #>> '{endless,checkpoint}')::numeric;
    best := (new.save #>> '{endless,best}')::numeric;
    if boundary < siege or mod(boundary - siege, 10) <> 0 or boundary > cleared or best <> trunc(best)
       or best < cleared or best >= boundary + 10 then raise exception 'Invalid Endless checkpoint.'; end if;
    new.finale_beaten := new.verified_cleared >= siege;
    if tg_op = 'UPDATE' and old.finale_beaten and old.save #> '{endless,start}' = new.save #> '{endless,start}' then
      new.finale_beaten := true;
    end if;
  end if;
  new.overdrive_boundary := null;
  new.overdrive_peak := 0;
  new.overdrive_credit := 30;
  if tg_op = 'UPDATE' then
    new.overdrive_boundary := old.overdrive_boundary;
    new.overdrive_peak := old.overdrive_peak;
    baseline := old.overdrive_power;
    new.overdrive_credit := least(30, old.overdrive_credit + greatest(0,
      extract(epoch from (now() - old.overdrive_credit_at))) / 30);
    -- Returning to the saved checkpoint can restore levels already verified for this village.
    if old.overdrive_boundary -> 'tracks' = tracks and old.overdrive_boundary -> 'wave' = to_jsonb(cleared)
       and old.overdrive_boundary -> 'start' = to_jsonb(siege) then
      baseline := greatest(baseline, (old.overdrive_boundary ->> 'power')::bigint);
    end if;
  end if;
  new.overdrive_credit_at := now();
  if not new.finale_beaten then claimed := 0; end if;
  allowed := least(greatest(0, claimed - baseline), floor(new.overdrive_credit), 30);
  new.overdrive_power := least(claimed, baseline + allowed);
  new.overdrive_peak := greatest(new.overdrive_peak, new.overdrive_power);
  new.overdrive_credit := new.overdrive_credit - allowed;
  if new.finale_beaten and boundary = cleared and new.checkpoint -> 'overdrive' = tracks
     and new.checkpoint -> 'wavesCleared' = to_jsonb(cleared) and new.checkpoint #> '{endless,start}' = to_jsonb(siege) then
    new.overdrive_boundary := jsonb_build_object('start', siege, 'wave', cleared, 'tracks', tracks, 'power', new.overdrive_power);
  end if;
  return new;
end $$;

drop function if exists public.get_village_leaderboard(int, int);
create or replace function public.get_village_leaderboard(lim int default 10, off int default 0)
returns table (rank bigint, pos bigint, username text, village_name text, best_wave int, town_hall int, is_me boolean, base_id uuid, finale_beaten boolean, overdrive_power bigint)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  l int := least(greatest(coalesce(lim, 10), 1), 100);
  o int := least(greatest(coalesce(off, 0), 0), 10000);
begin
  if auth.uid() is null then return; end if;
  perform public.rate_limit_hit('leaderboard', 40, 60);
  return query
  with ranked as (
    select rank() over (order by b.best_wave desc, b.best_wave_at asc nulls last) as rank,
           row_number() over (order by b.best_wave desc, b.best_wave_at asc nulls last, b.id) as pos,
           row_number() over (partition by b.user_id order by b.best_wave desc, b.best_wave_at asc nulls last, b.id) as own_order,
           p.username,
           (p.public_bases or b.user_id = auth.uid()) as shown,
           b.finale_beaten, b.overdrive_power, b.name, b.id, b.best_wave, b.town_hall, (b.user_id = auth.uid()) as is_me
    from public.bases b
    join public.profiles p on p.id = b.user_id
    where b.best_wave > 0
  )
  select r.rank, r.pos, r.username, case when r.shown then r.name end, r.best_wave, r.town_hall, r.is_me,
         case when r.shown then r.id end, r.finale_beaten, r.overdrive_power
  from ranked r
  where (r.pos > o and r.pos <= o + l) or (r.is_me and r.own_order = 1)
  order by r.pos;
end $$;

create or replace function public.get_player_profile(name text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid;
  result jsonb;
begin
  if auth.uid() is null then return null; end if;
  perform public.rate_limit_hit('profile', 40, 60);
  if name is null or char_length(name) > 16 then return null; end if;
  select id into uid from public.profiles where lower(username) = lower(name);
  if uid is null then return null; end if;
  with board as (
    -- Every village's leaderboard rank (the same order as get_village_leaderboard).
    select b.id, b.user_id, rank() over (order by b.best_wave desc, b.best_wave_at asc nulls last) as rank
    from public.bases b where b.best_wave > 0
  ), mine as (
    select b.*, bd.rank from public.bases b left join board bd on bd.id = b.id where b.user_id = uid
  )
  select jsonb_build_object(
    'username', p.username,
    'joined_at', p.created_at,
    'public_bases', p.public_bases,
    'is_me', uid = auth.uid(),
    'best_wave', coalesce((select max(m.best_wave) from mine m), s.best_wave, 0),
    'best_town_hall', coalesce((select max(m.town_hall) from mine m), s.best_town_hall, 0),
    'rank', (select min(m.rank) from mine m),
    'achievements', case when p.public_bases or uid = auth.uid() then
                       coalesce((select jsonb_agg(jsonb_build_object('id', a.achievement, 'base_id', a.base_id, 'earned_at', a.earned_at)
                                             order by a.earned_at, a.base_id, a.achievement)
                                 from public.achievements a join mine m on m.id = a.base_id
                                 where a.user_id = uid and m.save is not null), '[]'::jsonb)
                     else '[]'::jsonb end,
    'bases', case when p.public_bases or uid = auth.uid() then
               coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'town_hall', m.town_hall,
                                                            'finale_beaten', m.finale_beaten, 'overdrive_power', m.overdrive_power,
                                                            'best_wave', m.best_wave, 'wave', m.wave, 'rank', m.rank)
                                          order by m.best_wave desc, m.best_wave_at asc nulls last, m.id)
                         from mine m where m.save is not null), '[]'::jsonb)
             else '[]'::jsonb end
  ) into result
  from public.profiles p
  left join public.player_stats s on s.user_id = p.id
  where p.id = uid;
  return result;
end $$;

revoke execute on function public.get_player_profile(text) from public, anon;
grant execute on function public.get_player_profile(text) to authenticated;
revoke execute on function public.get_village_leaderboard(int, int) from public, anon;
grant execute on function public.get_village_leaderboard(int, int) to authenticated;
revoke execute on function public.check_base() from public, anon, authenticated;
commit;

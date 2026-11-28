-- v0.15.5: one device at a time also for making and deleting villages.
-- Run once in the Supabase SQL editor (Dashboard -> SQL Editor -> New query -> paste -> Run), AFTER the v0.15.5
-- game is deployed and after migration-2026-11-28-single-session.sql. Safe to run again. Also in schema.sql.
--
-- v0.15.4 made the database refuse a village SAVE from a device the account has moved away from (the newest login
-- wins). A device like that could still MAKE or DELETE a village. From now on:
-- - a new village (insert into bases) carries the device id in bases.session_id, like a save, and is refused unless it
--   is the account's device (bases_session_insert, the same check_base_session as saves; the id is never kept);
-- - a village is deleted through delete_base(p_base, p_session), which hands the device id to the bases_session_delete
--   trigger; a delete from any other device, or a plain delete without a device id, is refused while the account has
--   a device.
-- The refusal is IBTD_SESSION_REPLACED (P0001): the game stops on that device and shows "opened on another device".
--
-- Before this runs, v0.15.5 finds delete_base missing and deletes as before, and its new villages' device id is
-- cleared by the first save (bases_session); nothing is refused. Accounts with no device yet (no login since
-- v0.15.4's migration ran) are never refused. The SQL editor and the service role (no signed-in player) never are.
-- (The columns are added here too, so this file can't fail on a database without the v0.15.4 migration.)

alter table public.profiles add column if not exists active_session text;
alter table public.bases add column if not exists session_id text;

-- (As in migration-2026-11-28-single-session.sql: a save, and now a new village, from any other device is refused.)
create or replace function public.check_base_session()
returns trigger language plpgsql set search_path = '' as $$
declare
  active text;
begin
  if auth.uid() is not null then
    select p.active_session into active from public.profiles p where p.id = new.user_id;
    if active is not null and new.session_id is distinct from active then
      raise exception 'IBTD_SESSION_REPLACED: this account was opened on another device.' using errcode = 'P0001';
    end if;
  end if;
  new.session_id := null; -- the device id is only checked, never kept: every save has to bring its own
  return new;
end $$;

drop trigger if exists bases_session_insert on public.bases;
create trigger bases_session_insert before insert on public.bases
  for each row execute function public.check_base_session();

-- A delete is refused unless delete_base said which device it comes from and that device is the account's.
create or replace function public.check_base_delete()
returns trigger language plpgsql set search_path = '' as $$
declare
  active text;
begin
  if auth.uid() is not null then
    select p.active_session into active from public.profiles p where p.id = old.user_id;
    if active is not null and nullif(current_setting('ibtd.session', true), '') is distinct from active then
      raise exception 'IBTD_SESSION_REPLACED: this account was opened on another device.' using errcode = 'P0001';
    end if;
  end if;
  return old;
end $$;

drop trigger if exists bases_session_delete on public.bases;
create trigger bases_session_delete before delete on public.bases
  for each row execute function public.check_base_delete();

-- Delete one of your villages from this device. Runs as the player (security invoker), so the row rules still decide
-- which villages are theirs; the device id lives only for this one statement's transaction.
create or replace function public.delete_base(p_base uuid, p_session text)
returns void language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in.'; end if;
  perform set_config('ibtd.session', coalesce(p_session, ''), true);
  delete from public.bases where id = p_base and user_id = auth.uid();
  perform set_config('ibtd.session', '', true);
end $$;

revoke execute on function public.delete_base(uuid, text) from public, anon;
grant execute on function public.delete_base(uuid, text) to authenticated;
revoke execute on function public.check_base_session() from public, anon, authenticated;
revoke execute on function public.check_base_delete() from public, anon, authenticated;

notify pgrst, 'reload schema';

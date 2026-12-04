begin;

-- Supabase Auth updates the password/ban and app metadata in one transaction.
-- The marker lives in admin-only app_metadata, never in user-editable metadata.
create function kaavora_private.apply_staff_operation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  operation jsonb := new.raw_app_meta_data->'agenda_staff_operation';
  actor uuid;
  actor_session uuid;
  action_name text;
begin
  if operation is null or operation is not distinct from old.raw_app_meta_data->'agenda_staff_operation' then
    return new;
  end if;

  actor := (operation->>'actor')::uuid;
  actor_session := (operation->>'session')::uuid;
  action_name := operation->>'action';
  if actor = new.id or action_name is null or action_name not in ('reset_password', 'deactivate') then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  perform 1 from public.staff_profiles
    where id = actor and role = 'director' and active and not must_change_password
    for share;
  if not found or not exists (
    select 1 from auth.sessions
    where id = actor_session and user_id = actor and (not_after is null or not_after > now())
  ) then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  update public.staff_profiles
    set active = action_name <> 'deactivate',
        must_change_password = action_name = 'reset_password' or must_change_password
    where id = new.id and active and role in ('deputy', 'teacher', 'librarian');
  if not found then
    raise exception 'Conta não gerenciável' using errcode = '42501';
  end if;

  delete from auth.sessions where user_id = new.id;
  insert into public.audit_events(actor_id, action, entity_type, entity_id)
    values (actor, case action_name when 'reset_password' then 'staff_password_reset' else 'staff_deactivated' end, 'staff', new.id);

  -- Do not retain the operation marker or director's session ID in the target's profile metadata.
  new.raw_app_meta_data := new.raw_app_meta_data - 'agenda_staff_operation';
  return new;
end;
$$;

revoke all on function kaavora_private.apply_staff_operation() from public, anon, authenticated;
create trigger kaavora_staff_management
  before update of raw_app_meta_data on auth.users
  for each row execute function kaavora_private.apply_staff_operation();

-- A service-only readiness probe prevents an Auth write before the trigger is installed.
create function public.staff_management_ready() returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from pg_catalog.pg_trigger t
    join pg_catalog.pg_class c on c.oid = t.tgrelid
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'auth' and c.relname = 'users'
      and t.tgname = 'kaavora_staff_management' and t.tgenabled in ('O', 'A')
  )
$$;
revoke all on function public.staff_management_ready() from public, anon, authenticated;
grant execute on function public.staff_management_ready() to service_role;

commit;

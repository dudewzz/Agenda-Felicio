begin;
create or replace function kaavora_private.staff_session_valid() returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from auth.sessions s where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now()))
$$;
revoke all on function kaavora_private.staff_session_valid() from public,anon,authenticated;
grant execute on function kaavora_private.staff_session_valid() to authenticated;
alter policy own_profile on public.staff_profiles using (id=(select auth.uid()) and active and (select kaavora_private.staff_session_valid()));
commit;
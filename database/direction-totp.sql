begin;

-- Rollout is opt-in. A direction account with no confirmed factor retains
-- its existing login; a confirmed authenticator requires AAL2 in the API.
create or replace function kaavora_private.current_staff_role() returns text
language sql stable security definer set search_path = '' as $$
  select p.role
  from public.staff_profiles p
  join auth.sessions s on s.user_id=p.id and s.id::text=auth.jwt()->>'session_id'
  where p.id=auth.uid() and p.active and not p.must_change_password
    and (s.not_after is null or s.not_after>now())
    and (
      p.role not in ('director','deputy')
      or not exists (
        select 1 from auth.mfa_factors f where f.user_id=p.id and f.status='verified' and f.factor_type='totp'
      )
      or (auth.jwt()->>'aal'='aal2' and s.aal::text='aal2')
    )
$$;

commit;

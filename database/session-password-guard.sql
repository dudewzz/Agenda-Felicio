begin;
create or replace function kaavora_private.current_staff_role() returns text language sql stable security definer set search_path='' as $$
select p.role from public.staff_profiles p where p.id=auth.uid() and p.active and not p.must_change_password and exists(select 1 from auth.sessions s where s.user_id=p.id and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now()))
$$;
create function kaavora_private.password_changed() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.encrypted_password is distinct from old.encrypted_password and new.encrypted_password is not null and new.encrypted_password<>'' then
 update public.staff_profiles set must_change_password=false where id=new.id and active and must_change_password;
 end if;
 return new;
end $$;
revoke all on function kaavora_private.password_changed() from public,anon,authenticated;
create trigger kaavora_password_changed after update of encrypted_password on auth.users for each row execute function kaavora_private.password_changed();
commit;
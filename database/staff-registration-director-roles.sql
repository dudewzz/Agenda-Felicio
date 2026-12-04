begin;
create or replace function public.register_staff_profile(p_actor uuid,p_id uuid,p_name text,p_role text) returns void language plpgsql security invoker set search_path='' as $$begin
if p_role is null or p_role not in ('director','deputy','teacher','librarian') or not exists(select 1 from public.staff_profiles where id=p_actor and active and not must_change_password and (role='director' or (role='deputy' and p_role in ('teacher','librarian')))) then raise exception 'Acesso negado'; end if;
insert into public.staff_profiles(id,name,role,active,must_change_password) values(p_id,p_name,p_role,true,true);
insert into public.audit_events(actor_id,action,entity_type,entity_id) values(p_actor,'staff_created','staff',p_id);
end$$;
revoke all on function public.register_staff_profile(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.register_staff_profile(uuid,uuid,text,text) to service_role;
commit;
-- Read-only catalog assertions; run on an isolated database or production.
begin read only;
do $$
declare t record; f record; n integer;
begin
 select count(*) into n from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname='public' and c.relkind='r';
 if n<12 then raise exception 'Expected school tables missing'; end if;
 for t in select c.oid,c.relname,c.relrowsecurity from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname='public' and c.relkind='r' loop
 if not t.relrowsecurity then raise exception 'Missing RLS: %',t.relname; end if;
 if has_table_privilege('anon',t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') then raise exception 'Anonymous table access: %',t.relname; end if;
 if has_table_privilege('authenticated',t.oid,'INSERT,UPDATE,DELETE,TRUNCATE') then raise exception 'Direct user writes: %',t.relname; end if;
 end loop;
 for f in select p.oid,p.proname from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='kaavora_private' and p.proname in ('create_reservation','change_reservation','create_student','create_loan','change_loan','password_changed') loop
 if has_function_privilege('anon',f.oid,'EXECUTE') then raise exception 'Anonymous RPC access: %',f.proname; end if;
 -- Authenticated callers require EXECUTE on private implementations because public wrappers are SECURITY INVOKER.
 if f.proname='password_changed' and has_function_privilege('authenticated',f.oid,'EXECUTE') then raise exception 'Unsafe trigger access'; end if;
 end loop;
 if has_function_privilege('anon','public.register_staff_profile(uuid,uuid,text,text)','EXECUTE') or has_function_privilege('authenticated','public.register_staff_profile(uuid,uuid,text,text)','EXECUTE') then raise exception 'Staff registration not server-only'; end if;
 if not has_function_privilege('service_role','public.register_staff_profile(uuid,uuid,text,text)','EXECUTE') then raise exception 'Missing server permission'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{}',true);
do $$
begin
  begin perform public.create_student('CI test',null); raise exception 'unexpected access'; exception when insufficient_privilege then null; end;
  begin perform public.create_loan(null,'CI test',current_date); raise exception 'unexpected access'; exception when insufficient_privilege then null; end;
  begin perform public.change_loan(array[]::uuid[],'return',null); raise exception 'unexpected access'; exception when insufficient_privilege then null; end;
  begin perform public.create_reservation(null,null,current_date,array[]::smallint[],'CI test'); raise exception 'unexpected access'; exception when insufficient_privilege then null; end;
  begin perform public.change_reservation(null,'confirmed',null); raise exception 'unexpected access'; exception when insufficient_privilege then null; end;
  begin perform public.close_school_year(2026,'{}'::jsonb); raise exception 'unexpected access'; exception when insufficient_privilege then null; end;
  begin perform public.reservation_calendar(current_date,current_date); raise exception 'unexpected access'; exception when insufficient_privilege then null; end;
end $$;
select 'Security catalog and 7 identity checks passed' as result;
rollback;

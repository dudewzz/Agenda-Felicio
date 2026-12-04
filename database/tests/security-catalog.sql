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
 if has_function_privilege('anon',f.oid,'EXECUTE') or has_function_privilege('authenticated',f.oid,'EXECUTE') then raise exception 'Unsafe RPC access: %',f.proname; end if;
 end loop;
 if has_function_privilege('anon','public.register_staff_profile(uuid,uuid,text,text)','EXECUTE') or has_function_privilege('authenticated','public.register_staff_profile(uuid,uuid,text,text)','EXECUTE') then raise exception 'Staff registration not server-only'; end if;
 if not has_function_privilege('service_role','public.register_staff_profile(uuid,uuid,text,text)','EXECUTE') then raise exception 'Missing server permission'; end if;
end $$;
rollback;

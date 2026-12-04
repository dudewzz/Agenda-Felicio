begin;

create function kaavora_private.manage_student_record(
  p_action text,p_id uuid,p_name text default null,p_class uuid default null
) returns void language plpgsql security definer set search_path='' as $$
declare
  actor uuid := kaavora_private.require_staff(array['director','deputy']);
  pupil public.students%rowtype;
  target_name text;
  target_class uuid;
begin
  select * into strict pupil from public.students where id=p_id for update;

  if p_action='delete_student' then
    delete from public.students where id=p_id;
  elsif p_action in ('rename_student','transfer_student') then
    target_name := case when p_action='rename_student' then btrim(p_name) else pupil.name end;
    target_class := case when p_action='transfer_student' then p_class else pupil.class_id end;
    if exists(select 1 from public.students s where s.class_id=target_class and lower(s.name)=lower(target_name) and s.id<>p_id)
    then raise exception 'Aluno já cadastrado na turma' using errcode='23505'; end if;
    update public.students set name=target_name,class_id=target_class where id=p_id;
  else
    raise exception 'Operação inválida' using errcode='22023';
  end if;

  insert into public.audit_events(actor_id,action,entity_type,entity_id)
    values(actor,p_action,'student',p_id);
end;
$$;

create function public.manage_student_record(p_action text,p_id uuid,p_name text default null,p_class uuid default null)
returns void language sql security invoker set search_path='' as $$
  select kaavora_private.manage_student_record(p_action,p_id,p_name,p_class)
$$;

revoke all on function public.manage_student_record(text,uuid,text,uuid),
  kaavora_private.manage_student_record(text,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.manage_student_record(text,uuid,text,uuid),
  kaavora_private.manage_student_record(text,uuid,text,uuid) to authenticated;

commit;

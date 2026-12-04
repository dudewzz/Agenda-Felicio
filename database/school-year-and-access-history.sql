begin;

create unique index audit_session_login_once on public.audit_events(entity_id)
  where action like 'login:%' and entity_type='auth_session';

create function kaavora_private.record_school_access() returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=kaavora_private.require_staff(array['director','deputy','teacher','librarian']);
begin
  insert into public.audit_events(actor_id,action,entity_type,entity_id)
  values(actor,'login:'||kaavora_private.current_staff_role(),'auth_session',(auth.jwt()->>'session_id')::uuid)
  on conflict do nothing;
end;
$$;

create function kaavora_private.close_school_year(p_year integer,p_review jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=kaavora_private.require_staff(array['director','deputy']);
  current_year integer;
  item record;
  target uuid;
  promoted integer:=0;
  retained integer:=0;
  graduated integer:=0;
begin
  select school_year into current_year from public.school_settings where id for update;
  if p_year is distinct from current_year then raise exception 'Ano letivo desatualizado' using errcode='22023'; end if;
  if jsonb_typeof(p_review) is distinct from 'object' then raise exception 'Revisão inválida' using errcode='22023'; end if;

  lock table public.classes,public.students,public.loans,public.loan_warnings in share row exclusive mode;
  if (select count(*) from jsonb_object_keys(p_review))<>(select count(*) from public.students)
    or exists(select 1 from public.students s where not(p_review ? s.id::text))
  then raise exception 'A lista de alunos mudou. Revise novamente.' using errcode='22023'; end if;

  for item in
    select s.id,s.class_id,c.grade,p_review->s.id::text as choice
    from public.students s join public.classes c on c.id=s.class_id order by s.id
  loop
    if item.choice->>'from' is distinct from item.class_id::text then
      raise exception 'Uma turma foi alterada. Revise novamente.' using errcode='22023';
    end if;

    case item.choice->>'action'
      when 'retain' then retained:=retained+1;
      when 'graduate' then
        if item.grade<>12 or exists(select 1 from public.loans l where l.student_id=item.id and l.returned_at is null and l.cancelled_at is null)
        then raise exception 'Formando inválido ou com empréstimo pendente' using errcode='22023'; end if;
        delete from public.loan_warnings w using public.loans l where w.loan_id=l.id and l.student_id=item.id;
        delete from public.loans where student_id=item.id;
        delete from public.students where id=item.id;
        graduated:=graduated+1;
      when 'promote' then
        if item.grade>=12 then raise exception 'Série de destino inválida' using errcode='22023'; end if;
        target:=null;
        if item.choice->>'target' is not null then
          select id into target from public.classes where id=(item.choice->>'target')::uuid and grade=item.grade+1;
          if target is null then raise exception 'Turma de destino inválida' using errcode='22023'; end if;
        else
          insert into public.classes(grade,label) values(item.grade+1,btrim(item.choice->>'label'))
          on conflict(grade,label) do update set label=excluded.label returning id into target;
        end if;
        update public.students set class_id=target where id=item.id;
        promoted:=promoted+1;
      else raise exception 'Destino inválido' using errcode='22023';
    end case;
  end loop;
  if exists(select 1 from public.students group by class_id,lower(btrim(name)) having count(*)>1)
  then raise exception 'Há alunos homônimos na mesma turma' using errcode='22023'; end if;
  insert into public.year_closures(school_year,actor_id,promoted,retained,graduated)
    values(p_year,actor,promoted,retained,graduated);
  update public.school_settings set school_year=p_year+1 where id;
  insert into public.audit_events(actor_id,action,entity_type) values(actor,'school_year_closed','school_year');
end;
$$;

create function public.school_access_counts() returns table(day date,total bigint)
language sql stable security invoker set search_path='' as $$
  select timezone('America/Sao_Paulo',created_at)::date,count(*)
  from public.audit_events
  where entity_type='auth_session' and action like 'login:%'
    and created_at >= ((timezone('America/Sao_Paulo',now())::date-6)::timestamp at time zone 'America/Sao_Paulo')
  group by 1
$$;
revoke all on function public.school_access_counts() from public,anon,authenticated;
grant execute on function public.school_access_counts() to authenticated;

create function public.record_school_access() returns void language sql security invoker set search_path='' as $$
  select kaavora_private.record_school_access()
$$;
create function public.close_school_year(p_year integer,p_review jsonb) returns void language sql security invoker set search_path='' as $$
  select kaavora_private.close_school_year(p_year,p_review)
$$;

revoke all on function public.record_school_access(),kaavora_private.record_school_access(),
 public.close_school_year(integer,jsonb),kaavora_private.close_school_year(integer,jsonb) from public,anon,authenticated;
grant execute on function public.record_school_access(),kaavora_private.record_school_access(),
 public.close_school_year(integer,jsonb),kaavora_private.close_school_year(integer,jsonb) to authenticated;

commit;

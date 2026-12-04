begin;

alter table public.spaces
  add column space_type text not null default '' check (length(space_type) <= 80),
  add column capacity text not null default '' check (length(capacity) <= 80);

create function kaavora_private.manage_school_structure(
  p_action text, p_id uuid default null, p_name text default null,
  p_grade smallint default null, p_type text default null, p_capacity text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := kaavora_private.require_staff(array['director','deputy']);
  item_id uuid;
  entity text;
begin
  case p_action
    when 'create_space' then
      entity := 'space';
      insert into public.spaces(name,space_type,capacity)
        values(btrim(p_name),coalesce(btrim(p_type),''),coalesce(btrim(p_capacity),''))
        returning id into item_id;
    when 'deactivate_space' then
      entity := 'space';
      lock table public.reservations in share row exclusive mode;
      update public.spaces s set active=false
        where s.id=p_id and s.active and not exists(
          select 1 from public.reservations r join public.school_slots h on h.id=r.slot_id
          where r.space_id=s.id and r.status in ('pending','confirmed')
            and r.day+h.ends>timezone('America/Sao_Paulo',statement_timestamp())
        ) returning s.id into item_id;
    when 'create_class' then
      entity := 'class';
      insert into public.classes(grade,label) values(p_grade,upper(btrim(p_name))) returning id into item_id;
    when 'rename_class' then
      entity := 'class';
      update public.classes set label=upper(btrim(p_name)) where id=p_id returning id into item_id;
    when 'delete_class' then
      entity := 'class';
      delete from public.classes where id=p_id returning id into item_id;
    else
      raise exception 'Operação inválida' using errcode='22023';
  end case;
  if item_id is null then
    raise exception 'Registro indisponível ou com reservas ativas' using errcode='22023';
  end if;
  insert into public.audit_events(actor_id,action,entity_type,entity_id)
    values(actor,p_action,entity,item_id);
end;
$$;

create function public.manage_school_structure(
  p_action text, p_id uuid default null, p_name text default null,
  p_grade smallint default null, p_type text default null, p_capacity text default null
) returns void
language sql security invoker set search_path = '' as $$
  select kaavora_private.manage_school_structure(p_action,p_id,p_name,p_grade,p_type,p_capacity)
$$;

revoke all on function public.manage_school_structure(text,uuid,text,smallint,text,text),
  kaavora_private.manage_school_structure(text,uuid,text,smallint,text,text) from public,anon,authenticated;
grant execute on function public.manage_school_structure(text,uuid,text,smallint,text,text),
  kaavora_private.manage_school_structure(text,uuid,text,smallint,text,text) to authenticated;

-- Serialize the active-space check with space deactivation.
create or replace function kaavora_private.create_reservation(p_space uuid,p_teacher uuid,p_day date,p_slots smallint[],p_purpose text) returns uuid[] language plpgsql security definer set search_path='' as $$
declare v_actor uuid; v_role text; v_slot smallint; v_id uuid; v_ids uuid[]:='{}'; v_status text;
begin
 v_actor:=kaavora_private.require_staff(array['director','deputy','teacher','librarian']);
 v_role:=kaavora_private.current_staff_role();
 lock table public.reservations in row exclusive mode;
 if v_role='teacher' and p_teacher is distinct from v_actor then raise exception 'Acesso negado' using errcode='42501'; end if;
 if p_slots is null or cardinality(p_slots) not between 1 and 11 or p_purpose is null or length(btrim(p_purpose)) not between 1 and 500 then raise exception 'Dados inválidos'; end if;
 if not exists(select 1 from public.staff_profiles where id=p_teacher and active and role='teacher') or not exists(select 1 from public.spaces where id=p_space and active) then raise exception 'Professor ou espaço inválido'; end if;
 v_status:=case when v_role='teacher' then 'pending' else 'confirmed' end;
 foreach v_slot in array p_slots loop
 if not exists(select 1 from public.school_slots s cross join public.school_settings c where s.id=v_slot and s.enabled and s.starts>=c.opens and s.ends<=c.closes and extract(isodow from p_day) between 1 and case when c.saturday then 6 else 5 end and p_day+s.starts>timezone('America/Sao_Paulo',statement_timestamp())) then raise exception 'Horário indisponível'; end if;
 insert into public.reservations(space_id,teacher_id,created_by,day,slot_id,purpose,status) values(p_space,p_teacher,v_actor,p_day,v_slot,btrim(p_purpose),v_status) returning id into v_id;
 insert into public.audit_events(actor_id,action,entity_type,entity_id) values(v_actor,'reservation_'||v_status,'reservation',v_id);
 v_ids:=array_append(v_ids,v_id);
 end loop;
 if v_role='teacher' then insert into public.notifications(recipient_id,message) select id,'Nova solicitação de reserva' from public.staff_profiles where active and role in ('director','deputy'); else insert into public.notifications(recipient_id,message) values(p_teacher,'Reserva confirmada em seu nome'); end if;
 return v_ids;
end $$;

commit;

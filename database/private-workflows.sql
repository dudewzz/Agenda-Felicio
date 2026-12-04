begin;
alter table public.reservations add column closed_by uuid references public.staff_profiles(id), add column closed_at timestamptz;
create function kaavora_private.require_staff(p_roles text[]) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid:=auth.uid(); v_role text;
begin
 v_role:=kaavora_private.current_staff_role();
 if v_id is null or v_role is null or not(v_role=any(p_roles)) then raise exception 'Acesso negado' using errcode='42501'; end if;
 return v_id;
end $$;
create function kaavora_private.create_reservation(p_space uuid,p_teacher uuid,p_day date,p_slots smallint[],p_purpose text) returns uuid[] language plpgsql security definer set search_path='' as $$
declare v_actor uuid; v_role text; v_slot smallint; v_id uuid; v_ids uuid[]:='{}'; v_status text;
begin
 v_actor:=kaavora_private.require_staff(array['director','deputy','teacher','librarian']);
 v_role:=kaavora_private.current_staff_role();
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
create function kaavora_private.change_reservation(p_id uuid,p_status text,p_reason text default null) returns void language plpgsql security definer set search_path='' as $$
declare v_actor uuid; v_role text; r public.reservations%rowtype; v_end time; v_start time; v_now timestamp:=timezone('America/Sao_Paulo',statement_timestamp()); v_allowed boolean:=false;
begin
 v_actor:=kaavora_private.require_staff(array['director','deputy','teacher','librarian']); v_role:=kaavora_private.current_staff_role();
 select * into r from public.reservations where id=p_id for update;
 if not found or (v_role='teacher' and r.teacher_id<>v_actor) then raise exception 'Acesso negado' using errcode='42501'; end if;
 select starts,ends into v_start,v_end from public.school_slots where id=r.slot_id;
 if r.status='pending' and v_role in ('director','deputy') and (p_status='refused' or (p_status='confirmed' and r.day+v_start>v_now)) then v_allowed:=true;
 elsif r.status in ('pending','confirmed') and p_status='cancelled' and r.day+v_start>v_now then v_allowed:=true;
 elsif r.status='confirmed' and p_status in ('used','unused') and v_role<>'librarian' and r.day+v_end<=v_now then v_allowed:=true; end if;
 if not v_allowed then raise exception 'Transição não permitida'; end if;
 if p_status in ('cancelled','refused') and (p_reason is null or length(btrim(p_reason)) not between 1 and 500) then raise exception 'Justificativa obrigatória'; end if;
 update public.reservations set status=p_status,reason=case when p_status in ('cancelled','refused') then btrim(p_reason) else null end,closed_by=case when p_status in ('cancelled','refused','used','unused') then v_actor else null end,closed_at=case when p_status in ('cancelled','refused','used','unused') then statement_timestamp() else null end where id=p_id;
 insert into public.audit_events(actor_id,action,entity_type,entity_id) values(v_actor,'reservation_'||p_status,'reservation',p_id);
 if v_actor<>r.teacher_id then insert into public.notifications(recipient_id,message) values(r.teacher_id,'Reserva atualizada: '||p_status||coalesce(' · '||btrim(p_reason),'')); end if;
end $$;
create function kaavora_private.create_student(p_name text,p_class uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare v_actor uuid; v_id uuid;
begin
 v_actor:=kaavora_private.require_staff(array['director','deputy','librarian']);
 insert into public.students(name,class_id) values(btrim(p_name),p_class) returning id into v_id;
 insert into public.audit_events(actor_id,action,entity_type,entity_id) values(v_actor,'student_created','student',v_id);
 return v_id;
end $$;
create function kaavora_private.create_loan(p_student uuid,p_book text,p_due date) returns uuid language plpgsql security definer set search_path='' as $$
declare v_actor uuid; v_id uuid;
begin
 v_actor:=kaavora_private.require_staff(array['librarian']);
 insert into public.loans(student_id,book,due_date,created_by) values(p_student,btrim(p_book),p_due,v_actor) returning id into v_id;
 insert into public.audit_events(actor_id,action,entity_type,entity_id) values(v_actor,'loan_created','loan',v_id);
 return v_id;
end $$;
create function kaavora_private.change_loan(p_ids uuid[],p_action text,p_reason text default null) returns void language plpgsql security definer set search_path='' as $$
declare v_actor uuid; l public.loans%rowtype; v_id uuid; v_today date:=timezone('America/Sao_Paulo',statement_timestamp())::date;
begin
 v_actor:=kaavora_private.require_staff(array['librarian']);
 if p_ids is null or cardinality(p_ids) not between 1 and 100 or p_action is null or p_action not in ('return','cancel','warn') then raise exception 'Operação inválida'; end if;
 if p_action='cancel' and (cardinality(p_ids)<>1 or p_reason is null or length(btrim(p_reason)) not between 1 and 500) then raise exception 'Justificativa obrigatória'; end if;
 for v_id in select distinct x from unnest(p_ids) x order by x loop
 select * into l from public.loans where id=v_id for update;
 if not found or l.returned_at is not null or l.cancelled_at is not null then raise exception 'Empréstimo indisponível'; end if;
 if p_action='return' then update public.loans set returned_at=statement_timestamp(),returned_by=v_actor where id=v_id;
 elsif p_action='cancel' then update public.loans set cancelled_at=statement_timestamp(),cancelled_by=v_actor,reason=btrim(p_reason) where id=v_id;
 else if l.due_date>=v_today then raise exception 'Empréstimo não está atrasado'; end if; insert into public.loan_warnings(loan_id,actor_id) values(v_id,v_actor);
 end if;
 insert into public.audit_events(actor_id,action,entity_type,entity_id) values(v_actor,'loan_'||p_action,'loan',v_id);
 end loop;
end $$;
revoke all on function kaavora_private.require_staff(text[]),kaavora_private.create_reservation(uuid,uuid,date,smallint[],text),kaavora_private.change_reservation(uuid,text,text),kaavora_private.create_student(text,uuid),kaavora_private.create_loan(uuid,text,date),kaavora_private.change_loan(uuid[],text,text) from public,anon,authenticated;
commit;
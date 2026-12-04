begin;
create or replace function kaavora_private.change_reservation(p_id uuid,p_status text,p_reason text default null) returns void language plpgsql security definer set search_path='' as $$
declare v_actor uuid; v_role text; r public.reservations%rowtype; v_end time; v_start time; v_now timestamp:=timezone('America/Sao_Paulo',statement_timestamp()); v_allowed boolean:=false;
begin
 v_actor:=kaavora_private.require_staff(array['director','deputy','teacher','librarian']); v_role:=kaavora_private.current_staff_role();
 select * into r from public.reservations where id=p_id for update;
 if not found or (v_role='teacher' and r.teacher_id<>v_actor) then raise exception 'Acesso negado' using errcode='42501'; end if;
 select starts,ends into v_start,v_end from public.school_slots where id=r.slot_id;
 if r.status='pending' and v_role='teacher' and r.teacher_id=v_actor and (p_status='refused' or (p_status='confirmed' and r.day+v_start>v_now)) then v_allowed:=true;
 elsif r.status in ('pending','confirmed') and p_status='cancelled' and r.day+v_start>v_now then v_allowed:=true;
 elsif r.status='confirmed' and p_status in ('used','unused') and v_role<>'librarian' and r.day+v_end<=v_now then v_allowed:=true; end if;
 if not v_allowed then raise exception 'Transição não permitida'; end if;
 if p_status in ('cancelled','refused') and (p_reason is null or length(btrim(p_reason)) not between 1 and 500) then raise exception 'Justificativa obrigatória'; end if;
 update public.reservations set status=p_status,reason=case when p_status in ('cancelled','refused') then btrim(p_reason) else null end,closed_by=case when p_status in ('cancelled','refused','used','unused') then v_actor else null end,closed_at=case when p_status in ('cancelled','refused','used','unused') then statement_timestamp() else null end where id=p_id;
 insert into public.audit_events(actor_id,action,entity_type,entity_id) values(v_actor,'reservation_'||p_status,'reservation',p_id);
 if v_actor<>r.teacher_id then insert into public.notifications(recipient_id,message) values(r.teacher_id,'Reserva atualizada: '||p_status||coalesce(' · '||btrim(p_reason),'')); end if;
end $$;
commit;

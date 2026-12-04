begin;

create function kaavora_private.save_school_settings(
  p_opens time, p_closes time, p_saturday boolean, p_loan_days integer, p_slots smallint[]
) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid := kaavora_private.require_staff(array['director','deputy']);
begin
  if p_opens is null or p_closes is null or p_opens>=p_closes
    or p_saturday is null or p_loan_days is null or p_loan_days not between 1 and 365
    or not exists(select 1 from public.school_slots where id=any(p_slots) and starts>=p_opens and ends<=p_closes)
    or exists(select 1 from unnest(p_slots) x where x is null or not exists(select 1 from public.school_slots h where h.id=x))
  then raise exception 'Configuração inválida' using errcode='22023'; end if;

  lock table public.reservations in share row exclusive mode;
  if exists(
    select 1 from public.reservations r join public.school_slots h on h.id=r.slot_id
    where r.status in ('pending','confirmed') and r.day+h.starts>timezone('America/Sao_Paulo',statement_timestamp())
      and (not(h.id=any(p_slots)) or h.starts<p_opens or h.ends>p_closes or extract(isodow from r.day)>case when p_saturday then 6 else 5 end)
  ) then raise exception 'A alteração impediria reservas futuras' using errcode='22023'; end if;

  update public.school_settings set opens=p_opens,closes=p_closes,saturday=p_saturday,loan_days=p_loan_days where id;
  update public.school_slots set enabled=id=any(p_slots);
  insert into public.audit_events(actor_id,action,entity_type) values(actor,'school_settings_saved','school_settings');
end;
$$;

create function public.save_school_settings(p_opens time,p_closes time,p_saturday boolean,p_loan_days integer,p_slots smallint[])
returns void language sql security invoker set search_path='' as $$
  select kaavora_private.save_school_settings(p_opens,p_closes,p_saturday,p_loan_days,p_slots)
$$;

create function kaavora_private.mark_school_notices_read(p_ids uuid[])
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid := kaavora_private.require_staff(array['director','deputy','teacher','librarian']);
begin
  update public.notifications set read_at=statement_timestamp()
    where recipient_id=actor and read_at is null and id=any(p_ids);
end;
$$;

create function public.mark_school_notices_read(p_ids uuid[])
returns void language sql security invoker set search_path='' as $$
  select kaavora_private.mark_school_notices_read(p_ids)
$$;

revoke all on function public.save_school_settings(time,time,boolean,integer,smallint[]),
  kaavora_private.save_school_settings(time,time,boolean,integer,smallint[]),
  public.mark_school_notices_read(uuid[]),kaavora_private.mark_school_notices_read(uuid[]) from public,anon,authenticated;
grant execute on function public.save_school_settings(time,time,boolean,integer,smallint[]),
  kaavora_private.save_school_settings(time,time,boolean,integer,smallint[]),
  public.mark_school_notices_read(uuid[]),kaavora_private.mark_school_notices_read(uuid[]) to authenticated;

commit;

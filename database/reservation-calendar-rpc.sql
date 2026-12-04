begin;

-- The shared calendar needs occupancy and teacher names, while reservation
-- details remain subject to the existing row-level read policies.
create function kaavora_private.reservation_calendar(p_start date, p_end date)
returns table (id uuid, space_id uuid, teacher_name text, day date, slot_id smallint, status text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform kaavora_private.require_staff(array['director', 'deputy', 'teacher', 'librarian']);
  if p_start is null or p_end is null or p_end < p_start or p_end - p_start > 62 then
    raise exception 'Intervalo inválido' using errcode = '22023';
  end if;

  return query
    select r.id, r.space_id, p.name, r.day, r.slot_id, r.status
    from public.reservations r
    join public.staff_profiles p on p.id = r.teacher_id
    where r.day between p_start and p_end
      and r.status in ('pending', 'confirmed', 'used', 'unused')
    order by r.day, r.slot_id, r.id;
end;
$$;

create function public.reservation_calendar(p_start date, p_end date)
returns table (id uuid, space_id uuid, teacher_name text, day date, slot_id smallint, status text)
language sql stable security invoker set search_path = '' as $$
  select * from kaavora_private.reservation_calendar(p_start, p_end)
$$;

revoke all on function kaavora_private.reservation_calendar(date, date),
  public.reservation_calendar(date, date) from public, anon, authenticated;
grant execute on function kaavora_private.reservation_calendar(date, date),
  public.reservation_calendar(date, date) to authenticated;

commit;

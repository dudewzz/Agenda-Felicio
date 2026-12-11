begin;

create table public.teacher_weekly_schedule (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.staff_profiles(id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 6),
  slot_id smallint not null references public.school_slots(id),
  room text not null check (length(btrim(room)) between 1 and 120),
  unique (teacher_id, weekday, slot_id)
);

alter table public.teacher_weekly_schedule enable row level security;
revoke all on public.teacher_weekly_schedule from public, anon, authenticated;
grant select, delete on public.teacher_weekly_schedule to authenticated;
grant insert (teacher_id, weekday, slot_id, room),
      update (teacher_id, weekday, slot_id, room)
  on public.teacher_weekly_schedule to authenticated;

create policy direction_weekly_schedule on public.teacher_weekly_schedule
  for all to authenticated
  using ((select kaavora_private.current_staff_role()) in ('director', 'deputy'))
  with check (
    (select kaavora_private.current_staff_role()) in ('director', 'deputy')
    and exists (
      select 1 from public.staff_profiles p
      where p.id = teacher_id and p.role = 'teacher' and p.active
    )
  );

commit;

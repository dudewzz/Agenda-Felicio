begin;
create schema if not exists kaavora_private;
revoke all on schema kaavora_private from public, anon, authenticated;
grant usage on schema kaavora_private to authenticated;
create function kaavora_private.current_staff_role() returns text
language sql stable security definer set search_path = '' as $$
 select role from public.staff_profiles where id=(select auth.uid()) and active and not must_change_password
$$;
revoke all on function kaavora_private.current_staff_role() from public, anon, authenticated;
grant execute on function kaavora_private.current_staff_role() to authenticated;
create policy direction_profiles on public.staff_profiles for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy'));
grant select on public.classes,public.students,public.spaces,public.school_settings,public.school_slots,public.reservations,public.loans,public.loan_warnings,public.notifications,public.audit_events,public.year_closures to authenticated;
create policy classes_read on public.classes for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','librarian'));
create policy students_read on public.students for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','librarian'));
create policy spaces_read on public.spaces for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','teacher','librarian'));
create policy settings_read on public.school_settings for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','teacher','librarian'));
create policy slots_read on public.school_slots for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','teacher','librarian'));
create policy reservations_read on public.reservations for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','librarian') or ((select kaavora_private.current_staff_role())='teacher' and teacher_id=(select auth.uid())));
create policy loans_read on public.loans for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','librarian'));
create policy loan_warnings_read on public.loan_warnings for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','librarian'));
create policy notifications_read on public.notifications for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy','teacher','librarian') and (recipient_id=(select auth.uid()) or (select kaavora_private.current_staff_role()) in ('director','deputy')));
create policy audit_read on public.audit_events for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy'));
create policy year_closures_read on public.year_closures for select to authenticated using ((select kaavora_private.current_staff_role()) in ('director','deputy'));
commit;
begin;

alter table public.library_books add column literary_checked_out integer not null default 0
  check (literary_checked_out >= 0 and literary_checked_out <= copies
    and (category = 'literature' or literary_checked_out = 0)
    and (archived_at is null or literary_checked_out = 0));

alter table public.loans
  add column book_id uuid references public.library_books(id),
  add column quantity integer not null default 1 check (quantity between 1 and 1000000),
  add column revision integer not null default 1 check (revision > 0);
create index loans_catalog_book on public.loans(book_id) where book_id is not null;

create table public.literary_loan_movements (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null,
  book_id uuid not null references public.library_books(id),
  action text not null check (action in ('borrow','edit','return','cancel','remove')),
  stock_delta integer not null,
  due_date date not null,
  actor_id uuid,
  occurred_at timestamptz not null default statement_timestamp()
);
create index literary_loan_movements_book_date on public.literary_loan_movements (book_id, occurred_at desc, id);
alter table public.literary_loan_movements enable row level security;
revoke all on public.literary_loan_movements from public, anon, authenticated;
grant select on public.literary_loan_movements to authenticated;
create policy librarians_read_literary_movements on public.literary_loan_movements
  for select to authenticated using ((select kaavora_private.current_staff_role()) = 'librarian');

create function kaavora_private.update_literary_stock() returns trigger
language plpgsql set search_path = '' as $$
declare
  old_open integer := 0;
  new_open integer := 0;
  changes record;
  movement text;
begin
  if old.book_id is not null and old.returned_at is null and old.cancelled_at is null then
    old_open := old.quantity;
  end if;
  if new.book_id is not null and new.returned_at is null and new.cancelled_at is null then
    new_open := new.quantity;
  end if;
  if old.book_id is null and new.book_id is null then
    return null;
  end if;
  if tg_op = 'UPDATE' and old.book_id is not distinct from new.book_id
      and old_open = new_open and old.due_date = new.due_date then
    return null;
  end if;

  movement := case
    when tg_op = 'INSERT' then 'borrow'
    when tg_op = 'DELETE' then 'remove'
    when new.returned_at is not null and old.returned_at is null then 'return'
    when new.cancelled_at is not null and old.cancelled_at is null then 'cancel'
    else 'edit'
  end;

  for changes in
    select item.id, sum(item.delta)::integer as delta
    from (values (old.book_id, -old_open), (new.book_id, new_open)) as item(id, delta)
    where item.id is not null
    group by item.id order by item.id
  loop
    if changes.delta <> 0 then
      update public.library_books
      set literary_checked_out = literary_checked_out + changes.delta
      where id = changes.id and category = 'literature'
        and (changes.delta < 0 or archived_at is null)
        and literary_checked_out + changes.delta between 0 and copies;
      if not found then
        raise exception 'Exemplares indisponíveis ou livro fora do catálogo' using errcode = 'PT409';
      end if;
    end if;
    insert into public.literary_loan_movements(loan_id,book_id,action,stock_delta,due_date,actor_id)
      values (coalesce(new.id,old.id),changes.id,movement,-changes.delta,
        case when new.book_id = changes.id then new.due_date else old.due_date end,auth.uid());
  end loop;
  return null;
end;
$$;

create trigger update_literary_stock after insert or update or delete on public.loans
  for each row execute function kaavora_private.update_literary_stock();

create function kaavora_private.create_literary_loan(
  p_student uuid,p_book_id uuid,p_quantity integer,p_due date
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := kaavora_private.require_staff(array['librarian']);
  book_title text;
  loan_id uuid;
begin
  select title into book_title from public.library_books
    where id=p_book_id and category='literature' and archived_at is null;
  if not found then
    raise exception 'Livro literário indisponível' using errcode = 'PT409';
  end if;
  insert into public.loans(student_id,book,book_id,quantity,due_date,created_by)
    values(p_student,book_title,p_book_id,p_quantity,p_due,actor) returning id into loan_id;
  insert into public.audit_events(actor_id,action,entity_type,entity_id)
    values(actor,'loan_created','loan',loan_id);
  return loan_id;
end;
$$;

-- Keep the legacy endpoint for books outside the catalog. Match known titles on
-- the server too, including callers that still submit the old free-text form.
create or replace function kaavora_private.create_loan(p_student uuid,p_book text,p_due date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := kaavora_private.require_staff(array['librarian']);
  candidates uuid[];
  loan_id uuid;
begin
  select array_agg(id) into candidates from public.library_books
    where category='literature' and archived_at is null and lower(btrim(title))=lower(btrim(p_book));
  if cardinality(candidates) = 1 then
    return kaavora_private.create_literary_loan(p_student,candidates[1],1,p_due);
  end if;
  if cardinality(candidates) > 1 or exists (
    select from public.library_books where category='literature' and lower(btrim(title))=lower(btrim(p_book))
  ) then
    raise exception 'Selecione a edição cadastrada no catálogo' using errcode = 'PT409';
  end if;
  insert into public.loans(student_id,book,due_date,created_by)
    values(p_student,btrim(p_book),p_due,actor) returning id into loan_id;
  insert into public.audit_events(actor_id,action,entity_type,entity_id) values(actor,'loan_created','loan',loan_id);
  return loan_id;
end;
$$;

create function kaavora_private.edit_literary_loan(
  p_id uuid,p_revision integer,p_book_id uuid,p_quantity integer,p_due date
) returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := kaavora_private.require_staff(array['librarian']);
  book_title text;
begin
  if p_due is null or p_due < timezone('America/Sao_Paulo',statement_timestamp())::date then
    raise exception 'Data de devolução inválida' using errcode = '22023';
  end if;
  select title into book_title from public.library_books
    where id=p_book_id and category='literature' and archived_at is null;
  if not found then
    raise exception 'Livro literário indisponível' using errcode = 'PT409';
  end if;
  update public.loans
    set book=book_title,book_id=p_book_id,quantity=p_quantity,due_date=p_due,revision=revision+1
    where id=p_id and revision=p_revision and book_id is not null
      and returned_at is null and cancelled_at is null;
  if not found then
    raise exception 'Empréstimo já alterado, devolvido ou cancelado' using errcode = 'PT409';
  end if;
  insert into public.audit_events(actor_id,action,entity_type,entity_id)
    values(actor,'loan_edited','loan',p_id);
end;
$$;

create function public.create_literary_loan(p_student uuid,p_book_id uuid,p_quantity integer,p_due date)
returns uuid language sql security invoker set search_path = '' as $$
  select kaavora_private.create_literary_loan(p_student,p_book_id,p_quantity,p_due);
$$;
create function public.edit_literary_loan(p_id uuid,p_revision integer,p_book_id uuid,p_quantity integer,p_due date)
returns void language sql security invoker set search_path = '' as $$
  select kaavora_private.edit_literary_loan(p_id,p_revision,p_book_id,p_quantity,p_due);
$$;
revoke all on function kaavora_private.update_literary_stock(),
  kaavora_private.create_literary_loan(uuid,uuid,integer,date),
  kaavora_private.edit_literary_loan(uuid,integer,uuid,integer,date),
  public.create_literary_loan(uuid,uuid,integer,date),
  public.edit_literary_loan(uuid,integer,uuid,integer,date) from public,anon,authenticated;
grant execute on function kaavora_private.create_literary_loan(uuid,uuid,integer,date),
  kaavora_private.edit_literary_loan(uuid,integer,uuid,integer,date),
  public.create_literary_loan(uuid,uuid,integer,date),
  public.edit_literary_loan(uuid,integer,uuid,integer,date) to authenticated;

do $$
begin
  if exists (select from pg_publication where pubname='supabase_realtime') then
    if not exists (select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='library_books') then
      alter publication supabase_realtime add table public.library_books;
    end if;
    if not exists (select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='loans') then
      alter publication supabase_realtime add table public.loans;
    end if;
  end if;
end $$;

commit;

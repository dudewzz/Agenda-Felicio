begin;

alter table public.library_books add column archived_at timestamptz;
alter policy librarians_manage_catalog on public.library_books
  using (archived_at is null and (select kaavora_private.current_staff_role()) = 'librarian')
  with check (archived_at is null and (select kaavora_private.current_staff_role()) = 'librarian');

create table public.textbook_loans (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.library_books(id),
  book_title text not null,
  teacher_id uuid references public.staff_profiles(id) on delete set null,
  teacher_name text not null,
  borrowed integer not null check (borrowed > 0),
  returned integer not null default 0 check (returned >= 0 and returned <= borrowed),
  created_at timestamptz not null default now()
);
create index textbook_loans_open on public.textbook_loans (book_id) where returned < borrowed;
alter table public.textbook_loans enable row level security;
revoke all on public.textbook_loans from public, anon, authenticated;
grant select on public.textbook_loans to authenticated;
create policy librarians_read_textbook_loans on public.textbook_loans
  for select to authenticated using ((select kaavora_private.current_staff_role()) = 'librarian');

create function kaavora_private.textbook_outstanding(p_book_id uuid)
returns bigint language sql set search_path = '' as $$
  select coalesce(sum(borrowed - returned), 0) from public.textbook_loans
  where book_id = p_book_id and returned < borrowed;
$$;

create function kaavora_private.check_textbook_copies()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.copies < kaavora_private.textbook_outstanding(new.id) then
    raise exception 'Quantidade menor que os exemplares emprestados' using errcode = 'PT409';
  end if;
  return new;
end;
$$;

create trigger check_textbook_copies before update of copies on public.library_books
  for each row when (new.category = 'textbook' and old.copies is distinct from new.copies)
  execute function kaavora_private.check_textbook_copies();

create function kaavora_private.textbook_teachers()
returns table (id uuid, name text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform kaavora_private.require_staff(array['librarian']);
  return query select p.id, p.name from public.staff_profiles p
    where p.role = 'teacher' and p.active order by p.name, p.id;
end;
$$;

create function kaavora_private.borrow_textbooks(p_book_id uuid, p_teacher_id uuid, p_quantity integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  book public.library_books;
  teacher_name text;
begin
  perform kaavora_private.require_staff(array['librarian']);
  select * into book from public.library_books
    where id = p_book_id and category = 'textbook' and archived_at is null for update;
  if not found then
    raise exception 'Livro didático indisponível' using errcode = 'PT409';
  end if;
  if p_quantity is null or p_quantity <= 0
      or p_quantity > book.copies - kaavora_private.textbook_outstanding(book.id) then
    raise exception 'Quantidade indisponível para empréstimo' using errcode = 'PT409';
  end if;
  select p.name into teacher_name from public.staff_profiles p
    where p.id = p_teacher_id and p.role = 'teacher' and p.active;
  if not found then
    raise exception 'Professor indisponível' using errcode = 'PT409';
  end if;
  insert into public.textbook_loans (book_id, book_title, teacher_id, teacher_name, borrowed)
    values (book.id, book.title, p_teacher_id, teacher_name, p_quantity);
end;
$$;

create function kaavora_private.return_textbooks(p_loan_id uuid, p_quantity integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kaavora_private.require_staff(array['librarian']);
  update public.textbook_loans set returned = returned + p_quantity
    where id = p_loan_id and p_quantity > 0 and p_quantity <= borrowed - returned;
  if not found then
    raise exception 'Quantidade maior que o saldo pendente ou empréstimo indisponível' using errcode = 'PT409';
  end if;
end;
$$;

create function kaavora_private.archive_library_book(p_book_id uuid, p_revision integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kaavora_private.require_staff(array['librarian']);
  perform 1 from public.library_books
    where id = p_book_id and archived_at is null and revision = p_revision for update;
  if not found or kaavora_private.textbook_outstanding(p_book_id) > 0 then
    raise exception 'Livro alterado, indisponível ou com exemplares emprestados' using errcode = 'PT409';
  end if;
  update public.library_books set archived_at = now(), revision = revision + 1 where id = p_book_id;
end;
$$;

create function public.textbook_teachers() returns table (id uuid, name text)
language sql stable security invoker set search_path = '' as $$
  select * from kaavora_private.textbook_teachers();
$$;
create function public.borrow_textbooks(p_book_id uuid, p_teacher_id uuid, p_quantity integer) returns void
language sql security invoker set search_path = '' as $$
  select kaavora_private.borrow_textbooks(p_book_id, p_teacher_id, p_quantity);
$$;
create function public.return_textbooks(p_loan_id uuid, p_quantity integer) returns void
language sql security invoker set search_path = '' as $$
  select kaavora_private.return_textbooks(p_loan_id, p_quantity);
$$;
create function public.archive_library_book(p_book_id uuid, p_revision integer) returns void
language sql security invoker set search_path = '' as $$
  select kaavora_private.archive_library_book(p_book_id, p_revision);
$$;

revoke all on function kaavora_private.check_textbook_copies(), kaavora_private.textbook_outstanding(uuid),
  kaavora_private.textbook_teachers(), kaavora_private.borrow_textbooks(uuid, uuid, integer),
  kaavora_private.return_textbooks(uuid, integer), kaavora_private.archive_library_book(uuid, integer),
  public.textbook_teachers(), public.borrow_textbooks(uuid, uuid, integer),
  public.return_textbooks(uuid, integer), public.archive_library_book(uuid, integer)
  from public, anon, authenticated;
grant execute on function kaavora_private.textbook_outstanding(uuid),
  kaavora_private.textbook_teachers(), kaavora_private.borrow_textbooks(uuid, uuid, integer),
  kaavora_private.return_textbooks(uuid, integer), kaavora_private.archive_library_book(uuid, integer),
  public.textbook_teachers(), public.borrow_textbooks(uuid, uuid, integer),
  public.return_textbooks(uuid, integer), public.archive_library_book(uuid, integer) to authenticated;

commit;

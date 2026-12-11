begin;

create table public.library_books (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('textbook', 'literature')),
  title text not null check (length(btrim(title)) between 1 and 200),
  author text not null check (length(btrim(author)) between 1 and 160),
  publisher text not null check (length(btrim(publisher)) between 1 and 120),
  subject text,
  school_grade text,
  genre text,
  copies integer not null check (copies between 0 and 1000000),
  location text not null check (length(btrim(location)) between 1 and 120),
  revision integer not null default 1 check (revision > 0),
  check (
    (category = 'textbook'
      and subject is not null and length(btrim(subject)) between 1 and 100
      and school_grade is not null and length(btrim(school_grade)) between 1 and 60
      and genre is null)
    or
    (category = 'literature'
      and genre is not null and length(btrim(genre)) between 1 and 100
      and subject is null and school_grade is null)
  )
);

create index library_books_category_id on public.library_books (category, id);
alter table public.library_books enable row level security;
revoke all on public.library_books from public, anon, authenticated;
grant select on public.library_books to authenticated;
grant insert (category, title, author, publisher, subject, school_grade, genre, copies, location),
      update (title, author, publisher, subject, school_grade, genre, copies, location, revision)
  on public.library_books to authenticated;

create policy librarians_manage_catalog on public.library_books
  for all to authenticated
  using ((select kaavora_private.current_staff_role()) = 'librarian')
  with check ((select kaavora_private.current_staff_role()) = 'librarian');

create function public.save_library_book(
  p_category text, p_title text, p_author text, p_publisher text, p_subject text,
  p_school_grade text, p_genre text, p_copies integer, p_location text,
  p_id uuid, p_revision integer
)
returns public.library_books
language plpgsql security invoker set search_path = '' as $$
declare
  saved public.library_books;
begin
  if kaavora_private.current_staff_role() is distinct from 'librarian' then
    raise exception 'Acesso ao catálogo restrito à biblioteca' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.library_books
      (category, title, author, publisher, subject, school_grade, genre, copies, location)
    values
      (p_category, btrim(p_title), btrim(p_author), btrim(p_publisher), btrim(p_subject),
       btrim(p_school_grade), btrim(p_genre), p_copies, btrim(p_location))
    returning * into saved;
  else
    update public.library_books
    set title = btrim(p_title), author = btrim(p_author), publisher = btrim(p_publisher),
        subject = btrim(p_subject), school_grade = btrim(p_school_grade), genre = btrim(p_genre),
        copies = p_copies, location = btrim(p_location), revision = revision + 1
    where id = p_id and category = p_category and revision = p_revision
    returning * into saved;

    if not found then
      raise exception 'O cadastro foi alterado ou está indisponível' using errcode = 'PT409';
    end if;
  end if;

  return saved;
end;
$$;

revoke all on function public.save_library_book(text, text, text, text, text, text, text, integer, text, uuid, integer)
  from public, anon, authenticated;
grant execute on function public.save_library_book(text, text, text, text, text, text, text, integer, text, uuid, integer)
  to authenticated;

commit;

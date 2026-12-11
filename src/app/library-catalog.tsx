import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styles from "./page.module.css";
import { TextbookLoans } from "./textbook-loans";

export type CatalogCategory = "textbook" | "literature";

type Book = {
  id: string;
  title: string;
  author: string;
  publisher: string;
  subject: string | null;
  school_grade: string | null;
  genre: string | null;
  copies: number;
  location: string;
  revision: number;
  literary_checked_out: number;
};
type CatalogLoan = {
  id: string;
  quantity: number;
  due_date: string;
  returned_at: string | null;
  cancelled_at: string | null;
  students: {name: string} | null;
};
type Movement = {id: string; action: string; stock_delta: number; due_date: string; occurred_at: string};
const movementLabels: Record<string, string> = {
  borrow: "Empréstimo", edit: "Edição", return: "Devolução", cancel: "Cancelamento", remove: "Baixa do registro",
};
const shortDate = (value: string) => value.split("-").reverse().join("/");

type Request = (path: string, method: string, access: string, body?: object) => Promise<unknown>;
type TextField = "title" | "author" | "publisher" | "subject" | "school_grade" | "genre" | "location";
type Draft = Record<TextField, string> & {copies: string; id?: string; revision?: number};
type Field = {key: TextField; label: string; max: number};

const mainFields: Field[] = [
  {key: "title", label: "Título", max: 200},
  {key: "author", label: "Autor", max: 160},
  {key: "publisher", label: "Editora", max: 120},
];
const categoryFields: Record<CatalogCategory, Field[]> = {
  textbook: [
    {key: "subject", label: "Disciplina", max: 100},
    {key: "school_grade", label: "Ano ou série escolar", max: 60},
  ],
  literature: [{key: "genre", label: "Gênero", max: 100}],
};
const emptyDraft: Draft = {
  title: "", author: "", publisher: "", subject: "", school_grade: "",
  genre: "", copies: "", location: "",
};
const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase("pt-BR");
const collator = new Intl.Collator("pt-BR", {numeric: true, sensitivity: "base"});
const columns = "id,title,author,publisher,subject,school_grade,genre,copies,location,revision,literary_checked_out";

async function loadBooks(request: Request, access: string, category: CatalogCategory) {
  const books: Book[] = [];
  const path = `/rest/v1/library_books?select=${columns}&category=eq.${category}&order=id&limit=500`;
  let cursor = "";
  while (true) {
    const batch = await request(path + cursor, "GET", access) as Book[];
    books.push(...batch);
    if (batch.length < 500) return books;
    cursor = "&id=gt." + encodeURIComponent(batch[batch.length - 1].id);
  }
}

export function LibraryCatalog({category, access, request, stockVersion = 0}: {
  category: CatalogCategory;
  access: string;
  request: Request;
  stockVersion?: number;
}) {
  const [books, setBooks] = useState<Book[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Partial<Record<TextField, string>>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [openBook, setOpenBook] = useState<Book | null>(null);
  const [catalogLoans, setCatalogLoans] = useState<CatalogLoan[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [detailsState, setDetailsState] = useState<"loading" | "ready" | "error">("loading");
  const [deleting, setDeleting] = useState(false);
  const writing = useRef(false);

  useEffect(() => {
    let cancelled = false;
    loadBooks(request, access, category).then(results => {
      if (cancelled) return;
      setBooks(results);
      setLoadState("ready");
    }).catch(() => {
      if (!cancelled) setLoadState("error");
    });
    return () => { cancelled = true; };
  }, [access, category, reload, request, stockVersion]);

  useEffect(() => {
    if (!openBook) return;
    let cancelled = false;
    const id = encodeURIComponent(openBook.id);
    Promise.all([
      request("/rest/v1/loans?select=id,quantity,due_date,returned_at,cancelled_at,students(name)&book_id=eq." + id +
        "&returned_at=is.null&cancelled_at=is.null&order=due_date", "GET", access),
      request("/rest/v1/literary_loan_movements?select=id,action,stock_delta,due_date,occurred_at&book_id=eq." + id +
        "&order=occurred_at.desc,id&limit=50", "GET", access),
    ]).then(([loans, events]) => {
      if (cancelled) return;
      setCatalogLoans(loans as CatalogLoan[]);
      setMovements(events as Movement[]);
      setDetailsState("ready");
    }).catch(() => {
      if (!cancelled) setDetailsState("error");
    });
    return () => { cancelled = true; };
  }, [access, openBook, request, stockVersion]);

  const detailFields = categoryFields[category];
  const fields = [...mainFields, ...detailFields, {key: "location", label: "Localização na biblioteca", max: 120} as const];
  const term = normalize(search);
  const results = books.filter(book =>
    (normalize(book.title).includes(term) || normalize(book.author).includes(term)) &&
    detailFields.every(({key}) => !filters[key] || normalize(book[key] ?? "") === filters[key]),
  ).sort((a, b) => collator.compare(a.title, b.title) || collator.compare(a.author, b.author));

  function refreshCatalog() {
    setLoadState("loading");
    setReload(previous => previous + 1);
  }

  function edit(book?: Book) {
    setDeleting(false);
    setError("");
    setMessage("");
    setDraft(book ? {
      ...emptyDraft,
      ...book,
      copies: String(book.copies),
      subject: book.subject ?? "",
      school_grade: book.school_grade ?? "",
      genre: book.genre ?? "",
    } : emptyDraft);
  }

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft?.id || writing.current) return;
    writing.current = true;
    setSaving(true);
    setError("");
    try {
      await request("/rest/v1/rpc/archive_library_book", "POST", access, {
        p_book_id: draft.id, p_revision: draft.revision,
      });
      setBooks(previous => previous.filter(book => book.id !== draft.id));
      setDraft(null);
      setDeleting(false);
      setMessage("Livro excluído do catálogo.");
      refreshCatalog();
    } catch (cause) {
      setError((cause as {status?: number})?.status === 409
        ? "Não foi possível excluir. Confira se existem exemplares emprestados ou se o livro foi alterado em outro acesso."
        : "Não foi possível excluir o livro. Tente novamente.");
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || writing.current) return;
    const copies = Number(draft.copies);
    if (fields.some(({key}) => !draft[key].trim()) || draft.copies === "" ||
        !Number.isInteger(copies) || copies < 0 || copies > 1000000) {
      setError("Preencha todos os campos e informe uma quantidade inteira de exemplares.");
      return;
    }

    writing.current = true;
    setSaving(true);
    setError("");
    try {
      const response = await request("/rest/v1/rpc/save_library_book", "POST", access, {
        p_category: category,
        p_title: draft.title.trim(),
        p_author: draft.author.trim(),
        p_publisher: draft.publisher.trim(),
        p_subject: category === "textbook" ? draft.subject.trim() : null,
        p_school_grade: category === "textbook" ? draft.school_grade.trim() : null,
        p_genre: category === "literature" ? draft.genre.trim() : null,
        p_copies: copies,
        p_location: draft.location.trim(),
        p_id: draft.id ?? null,
        p_revision: draft.revision ?? null,
      }) as Book | Book[];
      const saved = Array.isArray(response) ? response[0] : response;
      if (!saved?.id) throw new Error("Registro indisponível");
      setBooks(previous => [...previous.filter(book => book.id !== saved.id), saved]);
      refreshCatalog();
      setDraft(null);
      setMessage(draft.id ? "Alterações salvas." : "Livro cadastrado.");
    } catch (cause) {
      const status = (cause as {status?: number})?.status;
      setError(status === 409 || status === 400 && draft.id && category === "literature"
        ? "Confira se o livro foi alterado em outro acesso ou se a quantidade total é menor que a emprestada."
        : draft.id ? "Não foi possível salvar as alterações. Tente novamente."
          : "Não foi possível cadastrar o livro. Tente novamente.");
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return <>
    <div className={styles.inlineEditor}>
      <div className={styles.formTwoColumns}>
        <label>Buscar por título ou autor
          <input type="search" value={search} onChange={event => setSearch(event.target.value)}/>
        </label>
        {detailFields.map(({key, label}) => {
          const options = new Map<string, string>();
          for (const book of books) {
            const value = book[key];
            if (value) options.set(normalize(value), value);
          }
          if (filters[key] && !options.has(filters[key])) options.set(filters[key], filters[key]);
          return <label key={key}>Filtrar por {label.toLocaleLowerCase("pt-BR")}
            <select value={filters[key] ?? ""} onChange={event => setFilters({...filters, [key]: event.target.value})}>
              <option value="">Todos</option>
              {[...options].sort((a, b) => collator.compare(a[1], b[1])).map(([value, name]) =>
                <option key={value} value={value}>{name}</option>
              )}
            </select>
          </label>;
        })}
      </div>
      <div className={styles.editorActions}>
        <button type="button" className={styles.primaryAction}
          disabled={loadState !== "ready" || Boolean(draft)} onClick={() => edit()}>Cadastrar livro</button>
        <button type="button" className={styles.secondaryAction} disabled={loadState === "loading" || Boolean(draft)}
          onClick={refreshCatalog}>Atualizar catálogo</button>
        <button type="button" className={styles.secondaryAction} onClick={() => { setSearch(""); setFilters({}); }}>
          Limpar filtros
        </button>
      </div>
    </div>
    {message && <p role="status">{message}</p>}
    {draft && deleting && <form className={styles.inlineEditor} aria-label="Confirmar exclusão do livro" onSubmit={remove}>
      <h3>Excluir livro do catálogo?</h3>
      <p>{draft.title} · {draft.author}</p>
      <p>O livro sairá do catálogo. O histórico de empréstimos será preservado.</p>
      {error && <p role="alert">{error}</p>}
      <div className={styles.editorActions}>
        <button type="submit" className={styles.dangerAction} disabled={saving}>Confirmar exclusão</button>
        <button type="button" className={styles.secondaryAction} disabled={saving}
          onClick={() => { setDeleting(false); setError(""); }}>Manter livro</button>
      </div>
    </form>}
    {draft && !deleting && <form className={styles.inlineEditor} aria-label={draft.id ? "Editar livro" : "Cadastro de livro"} onSubmit={save}>
      <h3>{draft.id ? "Editar livro" : "Cadastrar livro"}</h3>
      <fieldset className={styles.catalogEditorFields} disabled={saving}>
        <div className={styles.formTwoColumns}>
          {fields.map(({key, label, max}) => <label key={key}>{label}
            <input autoFocus={key === "title"} required maxLength={max} value={draft[key]}
              onChange={event => setDraft({...draft, [key]: event.target.value})}/>
          </label>)}
          <label>Quantidade de exemplares
            <input type="number" inputMode="numeric" required min={0} max={1000000} step={1} value={draft.copies}
              onChange={event => setDraft({...draft, copies: event.target.value})}/>
          </label>
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className={styles.editorActions}>
        <button type="submit" className={styles.primaryAction} disabled={saving}>Salvar livro</button>
        <button type="button" className={styles.secondaryAction} disabled={saving} onClick={() => setDraft(null)}>Cancelar</button>
        {draft.id && <button type="button" className={styles.dangerAction} disabled={saving}
          onClick={() => { setDeleting(true); setError(""); }}>Excluir livro</button>}
      </div>
    </form>}
    <section className={styles.panel} aria-label="Catálogo de livros">
      {loadState === "loading" ? <p role="status">Carregando catálogo…</p>
        : loadState === "error" ? <p role="alert">Não foi possível carregar o catálogo. Use Atualizar catálogo para tentar novamente.</p>
        : results.length === 0 ? <p role="status">
          {books.length ? "Nenhum livro encontrado com esses filtros." : "Nenhum livro cadastrado nesta categoria."}
        </p> : <div className={styles.tableScroll}>
          <table className={styles.dataTable} aria-label="Livros cadastrados">
            <thead><tr>
              <th scope="col">Livro</th>
              <th scope="col">Editora</th>
              {detailFields.map(({key, label}) => <th scope="col" key={key}>{label}</th>)}
              <th scope="col">{category === "literature" ? "Total" : "Exemplares"}</th>
              {category === "literature" && <><th scope="col">Disponíveis</th><th scope="col">Emprestados</th></>}
              <th scope="col">Localização</th>
              <th scope="col">Ações</th>
            </tr></thead>
            <tbody>{results.map(book => <tr key={book.id}>
              <td><strong>{book.title}</strong><small>{book.author}</small></td>
              <td>{book.publisher}</td>
              {detailFields.map(({key}) => <td key={key}>{book[key]}</td>)}
              <td>{book.copies}</td>
              {category === "literature" && <><td>{book.copies - (book.literary_checked_out ?? 0)}</td><td>{book.literary_checked_out ?? 0}</td></>}
              <td>{book.location}</td>
              <td><div className={styles.editorActions}>
                <button type="button" className={styles.secondaryAction} aria-label={`Editar ${book.title}`}
                  disabled={Boolean(draft)} onClick={() => edit(book)}>Editar</button>
                {category === "literature" && <button type="button" className={styles.secondaryAction}
                  aria-label={`Consultar empréstimos de ${book.title}`} onClick={() => {
                    setDetailsState("loading");
                    setOpenBook({...book});
                  }}>Consultar empréstimos</button>}
              </div></td>
            </tr>)}</tbody>
          </table>
        </div>}
    </section>
    {openBook && <section className={styles.panel} aria-label={`Empréstimos de ${openBook.title}`}>
      <div className={styles.tableHeading}>
        <h3>{openBook.title}</h3>
        <button type="button" className={styles.secondaryAction} onClick={() => setOpenBook(null)}>Fechar consulta</button>
      </div>
      {detailsState === "loading" ? <p role="status">Carregando empréstimos…</p>
        : detailsState === "error" ? <p role="alert">Não foi possível consultar os empréstimos deste livro.</p>
        : <>
          <h4>Alunos com exemplares emprestados</h4>
          {catalogLoans.length === 0 ? <p>Nenhum exemplar emprestado.</p> :
            <div className={styles.tableScroll}><table className={styles.dataTable}>
              <thead><tr><th scope="col">Aluno</th><th scope="col">Exemplares</th><th scope="col">Devolução prevista</th></tr></thead>
              <tbody>{catalogLoans.map(loan => <tr key={loan.id}>
                <td>{loan.students?.name ?? "Aluno"}</td><td>{loan.quantity}</td><td>{shortDate(loan.due_date)}</td>
              </tr>)}</tbody>
            </table></div>}
          <h4>Movimentações recentes</h4>
          {movements.length === 0 ? <p>Nenhuma movimentação registrada.</p> :
            <div className={styles.tableScroll}><table className={styles.dataTable}>
              <thead><tr><th scope="col">Ação</th><th scope="col">Variação no saldo disponível</th><th scope="col">Data</th></tr></thead>
              <tbody>{movements.map(item => <tr key={item.id}>
                <td>{movementLabels[item.action]}</td><td>{item.stock_delta > 0 ? "+" : ""}{item.stock_delta}</td>
                <td>{new Date(item.occurred_at).toLocaleString("pt-BR", {timeZone: "America/Sao_Paulo"})}</td>
              </tr>)}</tbody>
            </table></div>}
        </>}
    </section>}
    {category === "textbook" && <TextbookLoans books={books} access={access} request={request}/>}
  </>;
}

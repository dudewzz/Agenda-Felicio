import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styles from "./page.module.css";

type Teacher = {id: string; name: string};
type Book = {id: string; title: string; author: string; copies: number};
type Loan = {
  id: string; book_id: string; book_title: string; teacher_name: string;
  borrowed: number; returned: number; created_at: string;
};
type Request = (path: string, method: string, access: string, body?: object) => Promise<unknown>;
type Draft = {action: "borrow"; bookId: string; teacherId: string; quantity: string}
  | {action: "return"; loan: Loan; quantity: string};

async function loadLoans(request: Request, access: string) {
  const loans: Loan[] = [];
  const path = "/rest/v1/textbook_loans?select=id,book_id,book_title,teacher_name,borrowed,returned,created_at&order=id&limit=500";
  let cursor = "";
  while (true) {
    const batch = await request(path + cursor, "GET", access) as Loan[];
    loans.push(...batch);
    if (batch.length < 500) return loans.sort((a, b) => b.created_at.localeCompare(a.created_at));
    cursor = "&id=gt." + encodeURIComponent(batch[batch.length - 1].id);
  }
}

export function TextbookLoans({books, access, request}: {books: Book[]; access: string; request: Request}) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [reload, setReload] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadLoans(request, access),
      request("/rest/v1/rpc/textbook_teachers", "POST", access, {}),
    ]).then(([nextLoans, nextTeachers]) => {
      if (cancelled) return;
      setLoans(nextLoans);
      setTeachers(nextTeachers as Teacher[]);
      setState("ready");
    }).catch(() => {
      if (!cancelled) setState("error");
    });
    return () => { cancelled = true; };
  }, [access, reload, request]);

  const outstanding = new Map<string, number>();
  for (const loan of loans) {
    outstanding.set(loan.book_id, (outstanding.get(loan.book_id) ?? 0) + loan.borrowed - loan.returned);
  }
  const available = books.map(book => ({...book, available: Math.max(0, book.copies - (outstanding.get(book.id) ?? 0))}));
  const maximum = draft?.action === "return" ? draft.loan.borrowed - draft.loan.returned
    : available.find(book => book.id === draft?.bookId)?.available ?? 0;

  function refresh() {
    setState("loading");
    setReload(previous => previous + 1);
  }

  function open(next: Draft) {
    setError("");
    setMessage("");
    setDraft(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy.current) return;
    const quantity = Number(draft.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > maximum) {
      setError("Informe uma quantidade dentro do saldo disponível.");
      return;
    }
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      if (draft.action === "borrow") {
        await request("/rest/v1/rpc/borrow_textbooks", "POST", access, {
          p_book_id: draft.bookId, p_teacher_id: draft.teacherId, p_quantity: quantity,
        });
        setMessage("Empréstimo de didáticos registrado.");
      } else {
        await request("/rest/v1/rpc/return_textbooks", "POST", access, {
          p_loan_id: draft.loan.id, p_quantity: quantity,
        });
        setMessage("Devolução de didáticos registrada.");
      }
      setDraft(null);
      refresh();
    } catch (cause) {
      setError((cause as {status?: number})?.status === 409
        ? "Os dados ou o saldo mudaram. Cancele e atualize os empréstimos antes de tentar novamente."
        : "Não foi possível registrar. Tente novamente.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return <section className={styles.panel} aria-label="Empréstimos de livros didáticos">
    <div className={styles.tableHeading}><h3>Empréstimos de livros didáticos</h3></div>
    <div className={styles.editorActions}>
      <button type="button" className={styles.primaryAction}
        disabled={state !== "ready" || Boolean(draft) || !teachers.length || !available.some(book => book.available)}
        onClick={() => open({action: "borrow", bookId: "", teacherId: "", quantity: ""})}>Registrar empréstimo de didáticos</button>
      <button type="button" className={styles.secondaryAction} disabled={state === "loading" || Boolean(draft)}
        onClick={refresh}>Atualizar empréstimos</button>
    </div>
    {message && <p role="status">{message}</p>}
    {draft && <form className={styles.inlineEditor} aria-label={draft.action === "borrow" ? "Novo empréstimo de didáticos" : "Devolução de didáticos"} onSubmit={save}>
      <fieldset className={styles.catalogEditorFields} disabled={saving}>
        <div className={styles.formTwoColumns}>
          {draft.action === "borrow" ? <>
            <label>Livro didático<select required value={draft.bookId}
              onChange={event => setDraft({...draft, bookId: event.target.value, quantity: ""})}>
              <option value="">Selecione um livro</option>
              {available.filter(book => book.available).map(book =>
                <option key={book.id} value={book.id}>{book.title} · {book.author} · {book.available} disponíveis</option>)}
            </select></label>
            <label>Professor solicitante<select required value={draft.teacherId}
              onChange={event => setDraft({...draft, teacherId: event.target.value})}>
              <option value="">Selecione um professor</option>
              {teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
            </select></label>
          </> : <p>{draft.loan.book_title} · {draft.loan.teacher_name} · {maximum} pendentes</p>}
          <label>{draft.action === "borrow" ? "Quantidade emprestada" : "Quantidade devolvida nesta entrega"}
            <input type="number" inputMode="numeric" required min={1} max={maximum} step={1}
              disabled={maximum < 1} value={draft.quantity} onChange={event => setDraft({...draft, quantity: event.target.value})}/>
          </label>
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className={styles.editorActions}>
        <button type="submit" className={styles.primaryAction} disabled={saving || maximum < 1}>
          {draft.action === "borrow" ? "Salvar empréstimo" : "Salvar devolução"}
        </button>
        <button type="button" className={styles.secondaryAction} disabled={saving} onClick={() => setDraft(null)}>Cancelar</button>
      </div>
    </form>}
    {state === "loading" ? <p role="status">Carregando empréstimos…</p>
      : state === "error" ? <p role="alert">Não foi possível carregar os empréstimos de didáticos.</p>
      : !loans.length ? <p>Nenhum empréstimo de didáticos registrado.</p>
      : <div className={styles.tableScroll}><table className={styles.dataTable} aria-label="Histórico de empréstimos de didáticos">
        <thead><tr><th scope="col">Livro</th><th scope="col">Professor solicitante</th><th scope="col">Data</th>
          <th scope="col">Emprestados</th><th scope="col">Devolvidos</th><th scope="col">Pendentes</th><th scope="col">Ações</th></tr></thead>
        <tbody>{loans.map(loan => <tr key={loan.id}>
          <td>{loan.book_title}</td><td>{loan.teacher_name}</td>
          <td>{new Date(loan.created_at).toLocaleDateString("pt-BR", {timeZone: "America/Sao_Paulo"})}</td>
          <td>{loan.borrowed}</td><td>{loan.returned}</td><td>{loan.borrowed - loan.returned}</td>
          <td>{loan.returned < loan.borrowed && <button type="button" className={styles.secondaryAction}
            disabled={Boolean(draft)} onClick={() => open({action: "return", loan, quantity: ""})}>Registrar devolução</button>}</td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}

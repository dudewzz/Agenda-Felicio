import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styles from "./page.module.css";

const schedulePath = "/rest/v1/teacher_weekly_schedule";
const entryColumns = "id,teacher_id,weekday,slot_id,room,staff_profiles(name)";
const days = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const normalize = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");

type Slot = { id: number; starts: string; ends: string };
type Assignment = { teacher_id: string; weekday: number; slot_id: number; room: string };
type Entry = Assignment & { id: string; staff_profiles: {name: string} };
type Draft = Assignment & { id?: string };
type Request = (path: string, method: string, access: string, body?: object, prefer?: string) => Promise<unknown>;

async function loadEntries(request: Request, access: string) {
  const entries: Entry[] = [];
  let cursor = "";
  while (true) {
    const query = `?select=${entryColumns}&order=id&limit=500`;
    const batch = await request(schedulePath + query + cursor, "GET", access) as Entry[];
    entries.push(...batch);
    if (batch.length < 500) return entries;
    cursor = "&id=gt." + encodeURIComponent(batch[batch.length - 1].id);
  }
}

export function TeacherWeeklySchedule({ access, request, teachers, saturday }: {
  access: string;
  request: Request;
  teachers: {id?: string; name: string}[];
  saturday: boolean;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [period, setPeriod] = useState(0);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removing, setRemoving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const writing = useRef(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadEntries(request, access),
      request("/rest/v1/school_slots?select=id,starts,ends&order=starts", "GET", access),
    ]).then(([saved, schoolSlots]) => {
      if (cancelled) return;
      setEntries(saved);
      setSlots(schoolSlots as Slot[]);
      setLoadState("ready");
    }).catch(() => {
      if (!cancelled) setLoadState("error");
    });
    return () => { cancelled = true; };
  }, [access, request, attempt]);

  const morning = slots.filter(slot => slot.starts < "12:00");
  const afternoon = slots.filter(slot => slot.starts >= "12:00");
  const periods = [
    ...morning.map((slot, index) => ({ ...slot, number: index + 1, shift: "Manhã" })),
    ...afternoon.map((slot, index) => ({ ...slot, number: index + 1, shift: "Tarde" })),
  ];
  const visibleDays = days.slice(0, saturday || draft?.weekday === 6 || entries.some(entry => entry.weekday === 6) ? 6 : 5);
  const visibleSlots = periods.filter(slot => !period || slot.number === period);
  const matches = entries.filter(entry => normalize(entry.staff_profiles.name).includes(normalize(search.trim())));
  const week = visibleDays.map((day, index) => ({
    day,
    periods: visibleSlots.map(slot => ({
      slot,
      entries: matches.filter(entry => entry.weekday === index + 1 && entry.slot_id === slot.id)
        .sort((a, b) => a.staff_profiles.name.localeCompare(b.staff_profiles.name, "pt-BR")),
    })),
  }));
  const hasResults = week.some(day => day.periods.some(period => period.entries.length));
  const periodLabel = (slot: typeof periods[number]) => `${slot.number}º horário · ${slot.shift}`;
  const range = (slot: Slot) => `${slot.starts.slice(0, 5)}–${slot.ends.slice(0, 5)}`;

  function openEditor(assignment: Draft) {
    setDraft(assignment);
    setRemoving(false);
    setError("");
    setMessage("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || writing.current) return;
    const { id, teacher_id, weekday, slot_id, room } = draft;
    const assignment = { teacher_id, weekday, slot_id, room: room.trim() };
    if (!removing && (!teacher_id || !slot_id || !assignment.room)) {
      setError("Selecione o professor e o horário e informe a sala.");
      return;
    }
    if (!removing && entries.some(entry => entry.id !== id && entry.teacher_id === teacher_id
      && entry.weekday === weekday && entry.slot_id === slot_id)) {
      setError("Este professor já tem uma sala nesse dia e horário.");
      return;
    }
    writing.current = true;
    setSaving(true);
    setError("");
    try {
      const target = id ? `${schedulePath}?id=eq.${encodeURIComponent(id)}` : schedulePath;
      const method = removing ? "DELETE" : id ? "PATCH" : "POST";
      const query = "select=" + (removing ? "id" : entryColumns);
      const result = await request(target + (id ? "&" : "?") + query, method, access,
        removing ? undefined : assignment, "return=representation") as Entry[];
      if (result.length !== 1) throw new Error("Horário indisponível");
      setEntries(previous => removing ? previous.filter(entry => entry.id !== id)
        : [...previous.filter(entry => entry.id !== result[0].id), result[0]]);
      setDraft(null);
      setMessage(removing ? "Horário removido." : "Horário salvo na grade semanal.");
    } catch {
      setError(removing ? "Não foi possível remover o horário. Atualize a grade e tente novamente."
        : "Não foi possível salvar o horário. Confira se o professor já está na grade nesse dia e horário.");
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  if (loadState === "loading") return <p role="status">Carregando grade semanal…</p>;
  if (loadState === "error") return <div className={styles.panel}>
    <p role="alert">Não foi possível carregar a grade semanal.</p>
    <button type="button" className={styles.secondaryAction} onClick={() => {
      setLoadState("loading");
      setAttempt(value => value + 1);
    }}>Tentar novamente</button>
  </div>;

  function renderEntry(entry: Entry, day: string, slot: typeof periods[number]) {
    return <button key={entry.id} type="button" className={styles.weeklyScheduleEntry}
      disabled={saving} aria-label={`Editar horário de ${entry.staff_profiles.name}, ${day}, ${periodLabel(slot)}`}
      onClick={() => openEditor(entry)}>
      <strong>{entry.staff_profiles.name}</strong>
      <span>{entry.room}</span>
    </button>;
  }

  return <div className={styles.weeklySchedule}>
    <div className={styles.inlineEditor}>
      <div className={styles.formTwoColumns}>
        <label>Buscar professor<input type="search" value={search}
          onChange={event => setSearch(event.target.value)} placeholder="Digite o nome do professor"/></label>
        <label>Filtrar por horário<select value={period} onChange={event => setPeriod(Number(event.target.value))}>
          <option value={0}>Todos os horários</option>
          {Array.from({length: Math.max(morning.length, afternoon.length)}, (_, index) =>
            <option key={index} value={index + 1}>{index + 1}º horário</option>
          )}
        </select></label>
      </div>
      <div className={styles.editorActions}>
        <button type="button" className={styles.secondaryAction} onClick={() => {
          setSearch("");
          setPeriod(0);
        }}>Limpar filtros</button>
        <button type="button" className={styles.primaryAction} disabled={saving || !visibleSlots.length}
          onClick={() => openEditor({teacher_id: "", weekday: 1, slot_id: visibleSlots[0].id, room: ""})}>
          Adicionar horário
        </button>
      </div>
    </div>
    {message && <p role="status">{message}</p>}
    {draft && <form className={styles.inlineEditor} onSubmit={save} aria-label={draft.id ? "Editar horário" : "Novo horário"}>
      <h3>{removing ? "Remover horário da grade?" : draft.id ? "Editar horário" : "Novo horário"}</h3>
      {removing ? <p>{draft.room} · {days[draft.weekday - 1]}</p> :
        <fieldset className={styles.weeklyScheduleFields} disabled={saving}>
          <div className={styles.formTwoColumns}>
            <label>Professor<select autoFocus value={draft.teacher_id} required
              onChange={event => setDraft({...draft, teacher_id: event.target.value})}>
              <option value="">Selecione um professor</option>
              {draft.teacher_id && !teachers.some(teacher => teacher.id === draft.teacher_id) &&
                <option value={draft.teacher_id} disabled>{entries.find(entry => entry.id === draft.id)?.staff_profiles.name}</option>}
              {teachers.filter(teacher => teacher.id).map(teacher =>
                <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
              )}
            </select></label>
            <label>Dia da semana<select value={draft.weekday}
              onChange={event => setDraft({...draft, weekday: Number(event.target.value)})}>
              {visibleDays.map((day, index) => <option key={day} value={index + 1}>{day}</option>)}
            </select></label>
            <label>Horário da aula<select value={draft.slot_id} required
              onChange={event => setDraft({...draft, slot_id: Number(event.target.value)})}>
              {periods.map(slot => <option key={slot.id} value={slot.id}>{periodLabel(slot)} · {range(slot)}</option>)}
            </select></label>
            <label>Sala<input required maxLength={120} value={draft.room}
              onChange={event => setDraft({...draft, room: event.target.value})} placeholder="Ex.: Sala 12"/></label>
          </div>
        </fieldset>}
      {error && <p role="alert">{error}</p>}
      <div className={styles.editorActions}>
        <button type="submit" disabled={saving} className={removing ? styles.dangerAction : styles.primaryAction}>
          {removing ? "Confirmar remoção" : "Salvar horário"}
        </button>
        <button type="button" disabled={saving} className={styles.secondaryAction} onClick={() => setDraft(null)}>Cancelar</button>
        {draft.id && !removing && <button type="button" disabled={saving} className={styles.dangerAction}
          onClick={() => { setRemoving(true); setError(""); }}>Remover horário</button>}
      </div>
    </form>}
    <section className={styles.panel} aria-label="Grade semanal">
      {!hasResults &&
        <p role="status">{entries.length ? "Nenhum horário encontrado com esses filtros." : "Nenhum horário cadastrado."}</p>}
      <div className={`${styles.tableScroll} ${styles.weeklyScheduleDesktop}`}>
        <table className={`${styles.dataTable} ${styles.weeklyScheduleTable}`} aria-label="Horários por dia da semana">
          <thead><tr><th scope="col">Horário</th>{visibleDays.map(day => <th scope="col" key={day}>{day}</th>)}</tr></thead>
          <tbody>{visibleSlots.map((slot, index) => <tr key={slot.id}>
            <th scope="row">{periodLabel(slot)}<small>{range(slot)}</small></th>
            {week.map(({day, periods}) => <td key={day}>
              {periods[index].entries.map(entry => renderEntry(entry, day, slot))}
            </td>)}
          </tr>)}</tbody>
        </table>
      </div>
      {hasResults && <div className={styles.weeklyScheduleMobile}>
        {week.map(({day, periods}) => (
          <section key={day} className={styles.weeklyScheduleDay}>
            <h3>{day}</h3>
            {periods.some(period => period.entries.length) ? periods
              .filter(period => period.entries.length)
              .map(({slot, entries}) => (
                <div key={slot.id} className={styles.weeklySchedulePeriod}>
                  <h4>{periodLabel(slot)} <span>{range(slot)}</span></h4>
                  {entries.map(entry => renderEntry(entry, day, slot))}
                </div>
              )) : <p>Sem horários para exibir.</p>}
          </section>
        ))}
      </div>}
    </section>
  </div>;
}

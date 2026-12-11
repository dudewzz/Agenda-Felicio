"use client";

import { useState, useRef, useEffect } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import styles from "./page.module.css";
import { TeacherWeeklySchedule } from "./teacher-weekly-schedule";
import { LibraryCatalog } from "./library-catalog";
import { RealtimeClient } from "@supabase/realtime-js";

type AuthSession = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
};
type SavedSession = { access: string; refresh: string; expiresAt: number };
type VerifiedFactors = {
  id: string;
  status: string;
  factor_type: string;
  friendly_name?: string;
};
function sessionHasMfa(access: string) {
  try {
    const claims = JSON.parse(
      atob(access.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return claims.aal === "aal2";
  } catch {
    return false;
  }
}

function sessionIdentity(access: string) {
  try {
    const claims = JSON.parse(
      atob(access.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return typeof claims.session_id === "string" ? claims.session_id : access;
  } catch {
    return access;
  }
}

function storedSessionIdentity(value: string | null) {
  try {
    const saved = value ? (JSON.parse(value) as SavedSession) : null;
    return typeof saved?.access === "string" ? sessionIdentity(saved.access) : null;
  } catch {
    return null;
  }
}

type RoleKey = "admin" | "librarian" | "teacher";

type MenuItem = { label: string; icon: string; description: string };

const roles: Record<
  RoleKey,
  {
    name: string;
    shortName: string;
    eyebrow: string;
    icon: string;
    menu: MenuItem[];
    metrics: { label: string; value: string; detail: string; icon: string }[];
  }
> = {
  admin: {
    name: "Administrador",
    shortName: "Direção escolar",
    eyebrow: "GESTÃO DA DIREÇÃO",
    icon: "settings",
    menu: [
      {
        label: "Visão geral",
        icon: "grid",
        description: "Resumo da plataforma e seus principais módulos.",
      },
      {
        label: "Usuários",
        icon: "users",
        description: "Gerenciamento das contas e dos perfis da plataforma.",
      },
      {
        label: "Turmas",
        icon: "users",
        description: "Cadastro das turmas por ano escolar.",
      },
      {
        label: "Ano letivo",
        icon: "calendar",
        description: "Revisão de promoção e encerramento do ano.",
      },
      {
        label: "Espaços",
        icon: "building",
        description: "Cadastro, horários e situação dos espaços escolares.",
      },
      {
        label: "Horários dos professores",
        icon: "calendar",
        description: "Grade semanal de professores e salas.",
      },
      {
        label: "Reservas",
        icon: "calendar",
        description: "Consulta das reservas registradas na escola.",
      },
      {
        label: "Biblioteca",
        icon: "book",
        description: "Acompanhamento geral da biblioteca e dos empréstimos.",
      },
      {
        label: "Configurações",
        icon: "settings",
        description: "Preferências e configurações gerais do sistema.",
      },
      {
        label: "Histórico",
        icon: "clock",
        description: "Registros de cancelamentos e recusas.",
      },
    ],
    metrics: [
      {
        label: "Usuários cadastrados",
        value: "—",
        detail: "Aguardando conexão com dados",
        icon: "users",
      },
      {
        label: "Espaços cadastrados",
        value: "—",
        detail: "Aguardando conexão com dados",
        icon: "building",
      },
      {
        label: "Reservas registradas",
        value: "—",
        detail: "Aguardando conexão com dados",
        icon: "calendar",
      },
    ],
  },
  teacher: {
    name: "Professor",
    shortName: "Área do professor",
    eyebrow: "ROTINA ESCOLAR",
    icon: "notebook",
    menu: [
      {
        label: "Visão geral",
        icon: "grid",
        description:
          "Resumo da sua área e atalhos para as tarefas mais usadas.",
      },
      {
        label: "Nova reserva",
        icon: "plus",
        description: "Solicitação de reserva de um espaço escolar.",
      },
      {
        label: "Minhas reservas",
        icon: "calendar",
        description: "Consulta das reservas vinculadas ao seu perfil.",
      },
      {
        label: "Disponibilidade",
        icon: "clock",
        description: "Visualização dos horários disponíveis por espaço.",
      },
      {
        label: "Histórico",
        icon: "clock",
        description: "Registros de cancelamentos e recusas.",
      },
    ],
    metrics: [
      {
        label: "Minhas reservas",
        value: "—",
        detail: "Aguardando conexão com dados",
        icon: "calendar",
      },
      {
        label: "Próxima reserva",
        value: "—",
        detail: "Nenhuma reserva registrada",
        icon: "clock",
      },
      {
        label: "Espaços disponíveis",
        value: "—",
        detail: "Aguardando conexão com dados",
        icon: "building",
      },
    ],
  },
  librarian: {
    name: "Bibliotecário",
    shortName: "Gestão da biblioteca",
    eyebrow: "BIBLIOTECA ESCOLAR",
    icon: "book",
    menu: [
      {
        label: "Visão geral",
        icon: "grid",
        description: "Resumo dos empréstimos, devoluções e avisos.",
      },
      {
        label: "Alunos",
        icon: "users",
        description:
          "Alunos organizados por ano e turma, com ficha individual.",
      },
      {
        label: "Livros Didáticos",
        icon: "book",
        description: "Catálogo de livros por disciplina e ano ou série escolar.",
      },
      {
        label: "Livros Literários",
        icon: "book",
        description: "Catálogo de livros por gênero literário.",
      },
      {
        label: "Empréstimos",
        icon: "arrow",
        description: "Acompanhamento dos empréstimos registrados nas fichas.",
      },
      {
        label: "Devoluções",
        icon: "check",
        description: "Registro e consulta das devoluções pendentes.",
      },
      {
        label: "Avisos",
        icon: "bell",
        description: "Registro e histórico compartilhado dos avisos.",
      },
      {
        label: "Reservas",
        icon: "calendar",
        description: "Reservas de espaços em nome dos professores.",
      },
      {
        label: "Histórico",
        icon: "clock",
        description: "Registros de cancelamentos e recusas.",
      },
    ],
    metrics: [
      {
        label: "Alunos cadastrados",
        value: "—",
        detail: "Aguardando conexão com dados",
        icon: "users",
      },
      {
        label: "Empréstimos ativos",
        value: "—",
        detail: "Aguardando conexão com dados",
        icon: "arrow",
      },
      {
        label: "Devoluções pendentes",
        value: "—",
        detail: "Aguardando conexão com dados",
        icon: "clock",
      },
    ],
  },
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  const paths: Record<string, React.ReactNode> = {
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
        <path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20M8 7h7" />
      </>
    ),
    notebook: (
      <>
        <rect x="5" y="3" width="15" height="18" rx="2" />
        <path d="M9 3v18M3 7h4M3 12h4M3 17h4M12 8h4M12 12h4" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <rect x="13" y="3" width="8" height="5" rx="2" />
        <rect x="13" y="10" width="8" height="11" rx="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: (
      <>
        <path d="M7 7h11v11" />
        <path d="M18 7 6 19" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    arrowLeft: <path d="m15 18-6-6 6-6" />,
    lock: (
      <>
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 1 1 8 0v3" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
        <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
      </>
    ),
  };
  return <svg {...common}>{paths[name] ?? paths.grid}</svg>;
}

const demoBookings = [
  {
    date: "2026-12-04",
    time: "07:00–07:50",
    space: "Sala de informática",
    teacher: "João Pereira",
    purpose: "Aula de informática",
  },
  {
    date: "2026-12-04",
    time: "08:40–09:30",
    space: "Sala de vídeo",
    teacher: "Maria Oliveira",
    purpose: "Atividade pedagógica",
  },
  {
    date: "2026-12-05",
    time: "13:00–13:50",
    space: "Laboratório de ciências",
    teacher: "Ana Costa",
    purpose: "Pesquisa orientada",
  },
];
type BookingStatus =
  | "Pendente"
  | "Confirmada"
  | "Recusada"
  | "Cancelada"
  | "Utilizada"
  | "Não utilizada";
type AccessEvent = { day: string; hour: number; total: number };
type BookingActor = { role: RoleKey; name: string; title?: string };
type Booking = {
  calendarOnly?: boolean;
  createdBy?: BookingActor;
  actions?: {
    actor: BookingActor;
    status: BookingStatus;
    at: string;
    reason?: string;
  }[];
  id: string;
  date: string;
  time: string;
  space: string;
  teacher: string;
  purpose: string;
  status: BookingStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  cancelledBy?: BookingActor;
  closedAt?: string;
};
const initialBookings: Booking[] = demoBookings.map((item, index) => ({
  ...item,
  id: "demo-" + index,
  status: "Confirmada",
}));
const schoolSlots = [
  "07:00–07:50",
  "07:50–08:40",
  "08:40–09:30",
  "09:50–10:40",
  "10:40–11:30",
  "11:30–12:15",
  "13:00–13:50",
  "13:50–14:40",
  "14:40–15:30",
  "15:50–16:40",
  "16:40–17:30",
];
const blocksSlot = (b: Booking) =>
  b.status === "Pendente" ||
  b.status === "Confirmada" ||
  b.status === "Utilizada" ||
  b.status === "Não utilizada";
const todayKey = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const noticeDateFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const currentSchoolTime = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
const slotPassed = (date: string, time: string) =>
  date < todayKey() ||
  (date === todayKey() && time.slice(0, 5) <= currentSchoolTime());
const displayDate = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("pt-BR");
const sameTeacher = (a: string, b: string) =>
  a.trim().toLocaleLowerCase("pt-BR") === b.trim().toLocaleLowerCase("pt-BR");
type LibraryCancellation = {
  loanId?: string;
  reason?: string;
  id: string;
  name: string;
  book: string;
  loanDate: string;
  by: string;
  at: string;
};
type Staff = {
  id?: string;
  name: string;
  role: string;
  status: string;
  access: string;
};
type SchoolSpace = {
  id?: string;
  name: string;
  type: string;
  capacity: string;
};
type ClassMap = Record<string, string[]>;
const initialStaff: Staff[] = [
  {
    name: "Maria Oliveira",
    role: "Professor",
    status: "Ativo",
    access: "Conta individual",
  },
  {
    name: "João Santos",
    role: "Bibliotecário",
    status: "Ativo",
    access: "Conta individual",
  },
  {
    name: "Ana Costa",
    role: "Professor",
    status: "Troca de senha",
    access: "Primeiro acesso",
  },
];
const initialClasses: ClassMap = {
  "6º ano": ["6º A", "6º B"],
  "7º ano": ["7º A"],
  "8º ano": [],
  "9º ano": [],
  "1º ano": ["1º A", "1º B"],
  "2º ano": ["2º A"],
  "3º ano": ["3º A"],
};
const initialStudents: ClassMap = {
  "6º A": ["Lucas Almeida", "Julia Martins"],
  "6º B": ["Pedro Souza"],
  "7º A": ["Mariana Costa"],
  "1º A": ["Ana Oliveira"],
  "1º B": ["Pedro Lima"],
  "2º A": ["Ana Souza"],
  "3º A": ["Mariana Alves"],
};
const initialSpaces: SchoolSpace[] = [
  { name: "Sala de informática", type: "Tecnologia", capacity: "30 pessoas" },
  { name: "Sala de vídeo", type: "Multimídia", capacity: "35 pessoas" },
  { name: "Laboratório de ciências", type: "Ciências", capacity: "28 pessoas" },
  { name: "Biblioteca", type: "Leitura", capacity: "40 pessoas" },
];
type LibraryLoan = {
  bookId?: string;
  quantity?: number;
  revision?: number;
  createdBy?: string;
  createdAt?: string;
  id?: string;
  returnedAt?: string;
  returnedBy?: string;
  warnings?: { at: string; by: string }[];
  name: string;
  year: string;
  grade: string;
  className: string;
  book: string;
  loanDate: string;
  dueDate: string;
};
const initialLoans: LibraryLoan[] = [
  {
    name: "Lucas Almeida",
    year: "6º ano do Ensino Fundamental",
    grade: "6º ano",
    className: "6º A",
    book: "O Menino Maluquinho",
    loanDate: "26/11/2026",
    dueDate: "11/12/2026",
  },
  {
    name: "Ana Souza",
    year: "2º ano do Ensino Médio",
    grade: "2º ano",
    className: "2º A",
    book: "Dom Casmurro",
    loanDate: "25/11/2026",
    dueDate: "02/12/2026",
  },
  {
    name: "Pedro Lima",
    year: "1º ano do Ensino Médio",
    grade: "1º ano",
    className: "1º B",
    book: "A Bolsa Amarela",
    loanDate: "01/12/2026",
    dueDate: "09/12/2026",
  },
  {
    name: "Mariana Alves",
    year: "3º ano do Ensino Médio",
    grade: "3º ano",
    className: "3º A",
    book: "O Pequeno Príncipe",
    loanDate: "02/12/2026",
    dueDate: "10/12/2026",
  },
];
const loanKey = (l: LibraryLoan) =>
  l.id || JSON.stringify([l.name, l.book, l.loanDate]);
const loanCancelled = (l: LibraryLoan, cancellations: LibraryCancellation[]) =>
  cancellations.some((c) =>
    c.loanId
      ? c.loanId === loanKey(l)
      : c.name === l.name && c.book === l.book && c.loanDate === l.loanDate,
  );
const loanActive = (l: LibraryLoan, cancellations: LibraryCancellation[]) =>
  !l.returnedAt && !loanCancelled(l, cancellations);
const loanOverdue = (l: LibraryLoan) =>
  l.dueDate.split("/").reverse().join("-") < todayKey();
function studentDirectory(classes: ClassMap, students: ClassMap) {
  return Object.entries(classes).flatMap(([grade, rooms]) =>
    rooms.flatMap((className) =>
      (students[className] || []).map((name) => ({
        name,
        grade,
        className,
        year:
          grade +
          ("6789".includes(grade[0])
            ? " do Ensino Fundamental"
            : " do Ensino Médio"),
      })),
    ),
  );
}
type Setter<T> = React.Dispatch<React.SetStateAction<T>>;
type ManagementProps = {
  loans: LibraryLoan[];
  setLoans: Setter<LibraryLoan[]>;
  users: Staff[];
  setUsers: Setter<Staff[]>;
  classes: ClassMap;
  setClasses: Setter<ClassMap>;
  students: ClassMap;
  setStudents: Setter<ClassMap>;
  spaces: SchoolSpace[];
  setSpaces: Setter<SchoolSpace[]>;
};
type SchoolSettings = {
  slots: string[];
  opens: string;
  closes: string;
  saturday: boolean;
  loanDays: number;
};
const defaultSettings: SchoolSettings = {
  slots: [...schoolSlots],
  opens: "07:00",
  closes: "17:30",
  saturday: false,
  loanDays: 7,
};
function permitted(settings: SchoolSettings, date: string, slot: string) {
  const day = new Date(date + "T12:00:00").getDay();
  return (
    day >= 1 &&
    day <= (settings.saturday ? 6 : 5) &&
    settings.slots.includes(slot) &&
    slot.slice(0, 5) >= settings.opens &&
    slot.slice(-5) <= settings.closes
  );
}
function readSettings(value: unknown): SchoolSettings {
  if (!value || typeof value !== "object") return defaultSettings;
  const x = value as Partial<SchoolSettings>;
  return {
    slots: Array.isArray(x.slots)
      ? schoolSlots.filter((t) => x.slots!.includes(t))
      : defaultSettings.slots,
    opens:
      typeof x.opens === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.opens)
        ? x.opens
        : defaultSettings.opens,
    closes:
      typeof x.closes === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.closes)
        ? x.closes
        : defaultSettings.closes,
    saturday: x.saturday === true,
    loanDays:
      Number.isInteger(x.loanDays) && x.loanDays! >= 1 && x.loanDays! <= 365
        ? x.loanDays!
        : 7,
  };
}
type YearClosure = {
  year: number;
  at: string;
  by: string;
  promoted: number;
  retained: number;
  graduated: number;
};
type ReservationProps = ManagementProps & {
  stockVersion: number;
  request: (
    path: string,
    method: string,
    access?: string,
    body?: object,
    prefer?: string,
  ) => Promise<unknown>;
  saveSchoolSettings: (value: SchoolSettings) => Promise<boolean>;
  structureWrite: (action: string, args: object) => Promise<boolean>;
  libraryWrite: (operation: string, args: object) => Promise<boolean>;
  classIds: Map<string, string>;
  studentIds: Map<string, string>;
  authToken?: string;
  directorAccess?: boolean;
  schoolYear: number;
  yearHistory: YearClosure[];
  onYearClose: (
    year: number,
    destinations: Record<string, string>,
  ) => Promise<string | null>;
  settings: SchoolSettings;
  setSettings: Setter<SchoolSettings>;
  accessEvents: AccessEvent[];
  bookings: Booking[];
  username: string;
  libraryCancellations: LibraryCancellation[];
  onLibraryCancel: (item: LibraryCancellation) => void;
  onCreate: (items: Booking[]) => Promise<boolean>;
  onStatus: (id: string, status: BookingStatus, reason?: string) => void;
};
function BookingTable({
  items,
  onStatus,
  admin = false,
  history = false,
  delegate = false,
  canApprove = false,
}: {
  items: Booking[];
  onStatus: (id: string, status: BookingStatus, reason?: string) => void;
  admin?: boolean;
  history?: boolean;
  delegate?: boolean;
  canApprove?: boolean;
}) {
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (pendingCancel && dialogRef.current && !dialogRef.current.open)
      dialogRef.current.showModal();
  }, [pendingCancel]);
  function closeCancel() {
    dialogRef.current?.close();
    setPendingCancel(null);
  }
  return (
    <div className={styles.panel}>
      <div className={styles.tableHeading}>
        <strong>
          {history
            ? "Histórico de reservas"
            : admin
              ? "Solicitações e reservas"
              : "Minhas reservas"}
        </strong>
        <span className={styles.filterChip}>{items.length} registros</span>
      </div>
      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>Nenhuma reserva registrada</h3>
        </div>
      ) : (
        <div className={styles.tableScroll}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>ESPAÇO / FINALIDADE</th>
                {(admin || delegate) && <th>PROFESSOR</th>}
                <th>DATA</th>
                <th>HORÁRIO</th>
                <th>SITUAÇÃO</th>
                {history ? <th>RESPONSÁVEL PELA AÇÃO</th> : <th>AÇÕES</th>}
              </tr>
            </thead>
            <tbody>
              {[...items]
                .sort((a, b) =>
                  (a.date + a.time).localeCompare(b.date + b.time),
                )
                .map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.space}</strong>
                      <small>{b.purpose}</small>
                      {b.createdBy && (
                        <small>
                          Registrada por: {b.createdBy.name} ·{" "}
                          {b.createdBy.title ||
                            roles[b.createdBy.role].shortName}
                        </small>
                      )}
                      {b.actions
                        ?.filter(
                          (a, i) =>
                            !(
                              i === 0 &&
                              b.createdBy &&
                              a.actor.name === b.createdBy.name &&
                              a.actor.role === b.createdBy.role
                            ) &&
                            !(
                              history &&
                              b.cancelledBy &&
                              a.status === b.status &&
                              a.actor.name === b.cancelledBy.name &&
                              a.actor.role === b.cancelledBy.role
                            ),
                        )
                        .map((a, i) => (
                          <small key={i}>
                            {a.status} por {a.actor.name} ·{" "}
                            {a.actor.title || roles[a.actor.role].shortName} ·{" "}
                            {new Date(a.at).toLocaleString("pt-BR")}
                          </small>
                        ))}
                      {(b.status === "Recusada" ||
                        b.status === "Cancelada") && (
                        <div
                          style={{
                            whiteSpace: "normal",
                            maxWidth: 340,
                            marginTop: 8,
                            overflowWrap: "anywhere",
                          }}
                        >
                          <strong>
                            {b.status === "Recusada"
                              ? "Justificativa da recusa"
                              : "Justificativa do cancelamento"}
                          </strong>
                          <span>
                            {(b.status === "Recusada"
                              ? b.rejectionReason
                              : b.cancellationReason) ||
                              "Não registrada na versão anterior."}
                          </span>
                        </div>
                      )}
                    </td>
                    {(admin || delegate) && <td>{b.teacher}</td>}
                    <td>{displayDate(b.date)}</td>
                    <td>{b.time}</td>
                    <td>
                      <span
                        className={
                          b.status === "Confirmada" || b.status === "Utilizada"
                            ? styles.statusActive
                            : styles.statusPending
                        }
                      >
                        {b.status}
                      </span>
                    </td>
                    <td>
                      {history ? (
                        <div>
                          {b.cancelledBy
                            ? `${b.cancelledBy.name} · ${b.cancelledBy.title || (b.cancelledBy.role === "admin" ? "Direção" : b.cancelledBy.role === "teacher" ? "Professor" : "Biblioteca")}`
                            : "Responsável não registrado"}
                          {b.closedAt && (
                            <small>
                              {new Date(b.closedAt).toLocaleString("pt-BR")}
                            </small>
                          )}
                        </div>
                      ) : (
                        <div className={styles.editorActions}>
                          {canApprove && b.status === "Pendente" && (
                            <>
                              <button
                                className={styles.tableAction}
                                onClick={() => onStatus(b.id, "Confirmada")}
                              >
                                Aprovar
                              </button>
                              <button
                                className={styles.dangerAction}
                                onClick={() => {
                                  setRejecting(true);
                                  setReason("");
                                  setPendingCancel(b);
                                }}
                              >
                                Recusar
                              </button>
                            </>
                          )}
                          {(b.status === "Pendente" ||
                            b.status === "Confirmada") &&
                            b.date >= todayKey() && (
                              <button
                                className={styles.secondaryAction}
                                onClick={() => {
                                  setRejecting(false);
                                  setReason("");
                                  setPendingCancel(b);
                                }}
                              >
                                Cancelar
                              </button>
                            )}
                          {!delegate &&
                            b.status === "Confirmada" &&
                            b.date < todayKey() && (
                              <>
                                <button
                                  className={styles.tableAction}
                                  onClick={() => onStatus(b.id, "Utilizada")}
                                >
                                  Utilizada
                                </button>
                                <button
                                  className={styles.secondaryAction}
                                  onClick={() =>
                                    onStatus(b.id, "Não utilizada")
                                  }
                                >
                                  Não utilizada
                                </button>
                              </>
                            )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      <dialog
        ref={dialogRef}
        className={styles.cancelDialog}
        aria-labelledby="cancel-reservation-title"
        onClose={() => setPendingCancel(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeCancel();
        }}
      >
        {pendingCancel && (
          <div className={styles.cancelDialogBody}>
            <div className={styles.cancelDialogIcon}>
              <Icon name="calendar" size={22} />
            </div>
            <h2 id="cancel-reservation-title">
              {rejecting ? "Recusar solicitação?" : "Cancelar reserva?"}
            </h2>
            <p>
              {rejecting
                ? "A solicitação será recusada e o horário será liberado para outros professores."
                : "O horário será liberado para outros professores."}
            </p>
            <div className={styles.cancelDialogDetails}>
              <strong>{pendingCancel.space}</strong>
              <span>
                {displayDate(pendingCancel.date)} · {pendingCancel.time}
              </span>
              {(admin || delegate) && (
                <span>Professor: {pendingCancel.teacher}</span>
              )}
            </div>
            {
              <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
                <label
                  htmlFor="booking-rejection-reason"
                  style={{ fontSize: 14, fontWeight: 700 }}
                >
                  {rejecting
                    ? "Justificativa da recusa"
                    : "Justificativa do cancelamento"}{" "}
                  (obrigatória)
                </label>
                <textarea
                  id="booking-rejection-reason"
                  style={{
                    display: "block",
                    width: "100%",
                    minHeight: 96,
                    padding: 12,
                    border: "1px solid #a1a1aa",
                    borderRadius: 8,
                    background: "#fff",
                    color: "#171717",
                    font: "inherit",
                    resize: "vertical",
                  }}
                  rows={3}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    rejecting
                      ? "Informe por que a reserva foi recusada"
                      : "Informe por que a reserva será cancelada"
                  }
                  required
                />
                <small style={{ color: "#525252" }}>
                  {reason.length}/500 caracteres · Visível ao professor
                </small>
              </div>
            }
            <div className={styles.cancelDialogActions}>
              <button
                autoFocus
                type="button"
                className={styles.secondaryAction}
                onClick={closeCancel}
              >
                {rejecting ? "Manter pendente" : "Manter reserva"}
              </button>
              <button
                type="button"
                className={styles.primaryAction}
                disabled={!reason.trim()}
                onClick={() => {
                  onStatus(
                    pendingCancel.id,
                    rejecting ? "Recusada" : "Cancelada",
                    reason.trim(),
                  );
                  closeCancel();
                }}
              >
                {rejecting ? "Recusar solicitação" : "Cancelar reserva"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

function calendarDate(year: number, month: number, day: number) {
  return [
    year,
    String(month + 1).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

function CalendarPanel({
  space = "Todos os espaços",
  onDateChange,
  initialDate,
  allBookings = initialBookings,
}: {
  space?: string;
  onDateChange?: (date: string) => void;
  initialDate?: string;
  allBookings?: Booking[];
} = {}) {
  const [month, setMonth] = useState(() => {
    const d = initialDate ? new Date(initialDate + "T12:00:00") : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() =>
    initialDate
      ? new Date(initialDate + "T12:00:00").getDate()
      : new Date().getDate(),
  );
  const monthLabel = month.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  const firstWeekday = new Date(
    month.getFullYear(),
    month.getMonth(),
    1,
  ).getDay();
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const bookings = allBookings.filter(
    (item) =>
      blocksSlot(item) &&
      (space === "Todos os espaços" || item.space === space),
  );
  const occupiedDays = bookings
    .filter((item) =>
      item.date.startsWith(
        calendarDate(month.getFullYear(), month.getMonth(), 1).slice(0, 7) +
          "-",
      ),
    )
    .map((item) => Number(item.date.slice(-2)));
  const cells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const selectedDate = new Date(
    month.getFullYear(),
    month.getMonth(),
    selectedDay,
  );
  const formattedSelectedDate = selectedDate.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
  });
  const selectedBookings = bookings.filter(
    (item) =>
      item.date ===
      calendarDate(month.getFullYear(), month.getMonth(), selectedDay),
  );

  function changeMonth(direction: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + direction, 1);
    setMonth(next);
    setSelectedDay(1);
    onDateChange?.(calendarDate(next.getFullYear(), next.getMonth(), 1));
  }

  return (
    <section className={styles.calendarPanel}>
      <div className={styles.panelHeading}>
        <div>
          <span className={styles.eyebrow}>AGENDA DOS ESPAÇOS</span>
          <h2>Calendário</h2>
        </div>
        <div className={styles.calendarControls}>
          <button onClick={() => changeMonth(-1)} aria-label="Mês anterior">
            <Icon name="arrowLeft" size={16} />
          </button>
          <button onClick={() => changeMonth(1)} aria-label="Próximo mês">
            <Icon name="chevron" size={16} />
          </button>
        </div>
      </div>
      <div className={styles.calendarMonth}>{monthLabel}</div>
      <div className={styles.calendarGrid}>
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
          <span className={styles.calendarWeekday} key={day}>
            {day}
          </span>
        ))}
        {cells.map((day, index) =>
          day ? (
            <button
              key={day}
              className={`${styles.calendarDay} ${selectedDay === day ? styles.calendarDaySelected : ""}`}
              onClick={() => {
                setSelectedDay(day);
                onDateChange?.(
                  calendarDate(month.getFullYear(), month.getMonth(), day),
                );
              }}
              aria-pressed={selectedDay === day}
              aria-label={`Selecionar dia ${day}`}
            >
              {day}
              {occupiedDays.includes(day) && (
                <i className={styles.calendarDayDot} />
              )}
            </button>
          ) : (
            <span className={styles.calendarBlank} key={`blank-${index}`} />
          ),
        )}
      </div>
      <div className={styles.calendarLegend}>
        <span>
          <i className={styles.legendOccupied} /> Horários com reservas
        </span>
        <span>
          <i className={styles.legendSelected} /> Dia selecionado
        </span>
      </div>
      <div className={styles.selectedDateInfo}>
        <div>
          <span className={styles.eyebrow}>DATA SELECIONADA</span>
          <strong>{formattedSelectedDate}</strong>
        </div>
      </div>
      {selectedBookings.length > 0 && (
        <div className={styles.availabilityList}>
          {selectedBookings.map((item) => (
            <article
              className={styles.availabilityCard}
              key={item.date + item.time + item.space}
            >
              <div className={styles.availabilityTime}>
                <strong>{item.time}</strong>
              </div>
              <div className={styles.availabilityDetails}>
                <strong>{item.teacher}</strong>
                <span>{item.space}</span>
                <small>
                  {item.purpose} · {item.status}
                </small>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function SectionTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: string;
}) {
  return (
    <div className={styles.sectionTitle}>
      <div>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && (
        <button className={styles.primaryAction} type="button">
          <Icon name="plus" size={16} />
          {action}
        </button>
      )}
    </div>
  );
}

function AdminOverview({
  setActiveMenu,
  bookings,
  users,
  spaces,
  loans,
  libraryCancellations,
  accessEvents,
}: ReservationProps & { setActiveMenu: (menu: string) => void }) {
  const today = todayKey();
  const activeLoans = loans.filter((l) => loanActive(l, libraryCancellations));
  const monthBookings = bookings.filter((b) =>
    b.date.startsWith(today.slice(0, 7)),
  ).length;
  const pending = bookings.filter((b) => b.status === "Pendente").length;
  const overdue = activeLoans.filter(loanOverdue).length;
  const accessDay = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: String(hour).padStart(2, "0") + "h",
    count:
      accessEvents.find(
        (event) => event.day === accessDay && event.hour === hour,
      )?.total ?? 0,
  }));
  const max = Math.max(1, ...hours.map((d) => d.count));
  const movements = [
    ...bookings.flatMap((b) =>
      (b.actions || []).map((a, i) => ({
        id: b.id + "-" + i,
        title: "Reserva · " + a.status,
        detail:
          b.space +
          " · " +
          a.actor.name +
          " (" +
          (a.actor.title || roles[a.actor.role].name) +
          ")",
        at: a.at,
      })),
    ),
    ...loans.flatMap((l) => [
      ...(l.returnedAt
        ? [
            {
              id: loanKey(l) + "-returned",
              title: "Devolução registrada",
              detail:
                l.book + " · " + (l.returnedBy || "Responsável não registrado"),
              at: l.returnedAt,
            },
          ]
        : []),
      ...(l.warnings || []).map((w, i) => ({
        id: loanKey(l) + "-warning-" + i,
        title: "Aviso de cobrança",
        detail: l.book + " · " + w.by,
        at: w.at,
      })),
    ]),
    ...libraryCancellations.map((c) => ({
      id: c.id,
      title: "Empréstimo cancelado",
      detail: c.book + " · " + c.by,
      at: c.at,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);
  const distribution = ["Professor", "Bibliotecário", "Diretor", "Vice-diretor"]
    .map((role) => ({
      role,
      count: users.filter((u) => u.role === role).length,
    }))
    .filter((x) => x.count > 0);
  return (
    <div className={styles.roleContent}>
      <div className={styles.adminStats}>
        <article className={styles.statFeature}>
          <span className={styles.statIcon}>
            <Icon name="users" size={19} />
          </span>
          <small>USUÁRIOS CADASTRADOS</small>
          <strong>{users.length}</strong>
        </article>
        <article className={styles.statFeature}>
          <span className={styles.statIcon}>
            <Icon name="calendar" size={19} />
          </span>
          <small>RESERVAS NO MÊS</small>
          <strong>{monthBookings}</strong>
        </article>
        <article className={styles.statFeature}>
          <span className={styles.statIcon}>
            <Icon name="building" size={19} />
          </span>
          <small>ESPAÇOS ATIVOS</small>
          <strong>{spaces.length}</strong>
        </article>
        <article className={styles.statFeature}>
          <span className={styles.statIcon}>
            <Icon name="book" size={19} />
          </span>
          <small>EMPRÉSTIMOS ATIVOS</small>
          <strong>{activeLoans.length}</strong>
        </article>
      </div>
      <div className={styles.adminAnalytics}>
        <section className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.eyebrow}>ACESSOS</span>
              <h2>Acessos por hora</h2>
            </div>
            <span className={styles.chartBadge}>Hoje</span>
          </div>
          <div className={styles.chartSummary}>
            <strong>{hours.reduce((sum, h) => sum + h.count, 0)}</strong>
            <span>acessos contabilizados hoje</span>
          </div>
          <div
            className={styles.barChart}
            style={{ gridTemplateColumns: "repeat(24,minmax(0,1fr))", gap: 3 }}
            role="img"
            aria-label={hours
              .map((h) => h.label + ": " + h.count + " usuários")
              .join("; ")}
          >
            {hours.map((h) => (
              <div
                className={styles.barColumn}
                key={h.hour}
                title={h.label + " · " + h.count + " usuários"}
              >
                <div className={styles.barTrack}>
                  <i style={{ height: (h.count / max) * 100 + "%" }} />
                </div>
                <span>{h.hour % 4 === 0 ? h.label : "\u00a0"}</span>
              </div>
            ))}
          </div>
          <p className={styles.chartFootnote}>
            Cada conta vale um acesso por hora. A contagem recomeça à
            meia-noite, no horário de Brasília.
          </p>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.eyebrow}>ATIVIDADE RECENTE</span>
              <h2>Movimentações</h2>
            </div>
            <Icon name="clock" size={18} />
          </div>
          <ul className={styles.activityList}>
            {movements.map((m) => (
              <li key={m.id}>
                <span className={styles.activityDot} />
                <div>
                  <strong>{m.title}</strong>
                  <small>{m.detail}</small>
                </div>
                <time>
                  {new Date(m.at).toLocaleString("pt-BR", {
                    timeZone: "America/Sao_Paulo",
                  })}
                </time>
              </li>
            ))}
          </ul>
          {!movements.length && (
            <div className={styles.emptyState}>
              <h3>Nenhuma movimentação registrada</h3>
            </div>
          )}
        </section>
      </div>
      <div className={styles.adminBottomGrid}>
        <section className={styles.panel}>
          <span className={styles.eyebrow}>DISTRIBUIÇÃO</span>
          <h2>Usuários por perfil</h2>
          <div className={styles.distribution}>
            {distribution.map((d) => (
              <div key={d.role}>
                <span>{d.role}</span>
                <strong>{d.count}</strong>
                <i>
                  <b
                    style={{
                      width: (d.count / Math.max(1, users.length)) * 100 + "%",
                    }}
                  />
                </i>
              </div>
            ))}
          </div>
        </section>
        <section className={styles.panel}>
          <span className={styles.eyebrow}>ATENÇÃO</span>
          <h2>Acompanhar pendências</h2>
          <button
            type="button"
            className={styles.attentionItem}
            onClick={() => setActiveMenu("Reservas")}
          >
            <Icon name="calendar" size={18} />
            <span>
              <strong>Reservas</strong>
              <small>{pending} solicitações pendentes</small>
            </span>
            <Icon name="chevron" size={15} />
          </button>
          <button
            type="button"
            className={styles.attentionItem}
            onClick={() => setActiveMenu("Biblioteca")}
          >
            <Icon name="book" size={18} />
            <span>
              <strong>Biblioteca</strong>
              <small>{overdue} empréstimos em atraso</small>
            </span>
            <Icon name="chevron" size={15} />
          </button>
        </section>
      </div>
    </div>
  );
}

function AdminUsers({ authToken, directorAccess }: ReservationProps) {
  const [showForm, setShowForm] = useState(false),
    [name, setName] = useState(""),
    [role, setRole] = useState("teacher"),
    [search, setSearch] = useState("");
  type StaffAction = "reset_password" | "deactivate";
  const [created, setCreated] = useState<{
    name: string;
    key: string;
    reset?: boolean;
  } | null>(null);
  const [confirmation, setConfirmation] = useState<{
    id: string;
    name: string;
    action: StaffAction;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [accounts, setAccounts] = useState<
    {
      id: string;
      name: string;
      role: string;
      active: boolean;
      must_change_password: boolean;
    }[]
  >([]);
  const base = "https://edzngzgqpchvdltwwgaa.supabase.co",
    key = "sb_publishable_fRVr2drUir3mHUpB4VbFNw_t2T2wloj";
  const labels: Record<string, string> = {
    teacher: "Professor",
    librarian: "Bibliotecário",
    director: "Diretor",
    deputy: "Vice-diretor",
  };
  async function loadAccounts() {
    const response = await fetch(
      base +
        "/rest/v1/staff_profiles?select=id,name,role,active,must_change_password&order=name",
      {
        headers: { apikey: key, Authorization: "Bearer " + authToken },
        cache: "no-store",
      },
    );
    if (!response.ok) throw new Error("Não foi possível consultar as contas.");
    setAccounts(await response.json());
  }
  useEffect(() => {
    let cancelled = false;
    fetch(
      base +
        "/rest/v1/staff_profiles?select=id,name,role,active,must_change_password&order=name",
      {
        headers: { apikey: key, Authorization: "Bearer " + authToken },
        cache: "no-store",
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const rows = await response.json();
        if (!cancelled) setAccounts(rows);
      })
      .catch(() => {
        if (!cancelled) setError("Não foi possível consultar as contas.");
      });
    return () => {
      cancelled = true;
    };
  }, [authToken]);
  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !name.trim() || !authToken) return;
    setBusy(true);
    setError("");
    setCreated(null);
    try {
      const response = await fetch(base + "/functions/v1/staff-create", {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: "Bearer " + authToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, role }),
        cache: "no-store",
      });
      const result = await response.json();
      if (
        !response.ok ||
        typeof result.key !== "string" ||
        typeof result.name !== "string"
      )
        throw new Error(result.error || "Não foi possível criar a conta.");
      setCreated({ name: result.name, key: result.key });
      setName("");
      setShowForm(false);
      try {
        await loadAccounts();
      } catch {
        setError(
          "Conta criada. Não foi possível atualizar a lista; reabra esta página.",
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha no cadastro.");
    } finally {
      setBusy(false);
    }
  }
  async function manageUser() {
    if (busy || !confirmation || !authToken || !directorAccess) return;
    const target = confirmation;
    setBusy(true);
    setError("");
    setNotice("");
    setCreated(null);
    try {
      const response = await fetch(base + "/functions/v1/staff-manage", {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: "Bearer " + authToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: target.id, action: target.action }),
        cache: "no-store",
      });
      const result = await response.json();
      if (
        !response.ok ||
        typeof result.name !== "string" ||
        (target.action === "reset_password" && typeof result.key !== "string")
      )
        throw new Error(result.error || "Não foi possível alterar a conta.");
      setConfirmation(null);
      if (target.action === "reset_password")
        setCreated({ name: result.name, key: result.key, reset: true });
      else
        setNotice(
          "Conta desativada: " + result.name + ". O histórico foi mantido.",
        );
      setAccounts((rows) =>
        rows.map((row) =>
          row.id === target.id
            ? {
                ...row,
                ...(target.action === "reset_password"
                  ? { must_change_password: true }
                  : { active: false }),
              }
            : row,
        ),
      );
      try {
        await loadAccounts();
      } catch {
        setError(
          "Alteração salva. Se necessário, reabra esta página para atualizar a lista.",
        );
      }
    } catch (e) {
      setConfirmation(null);
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível confirmar a alteração.",
      );
    } finally {
      setBusy(false);
    }
  }
  const visible = accounts.filter((u) =>
    (u.name + " " + labels[u.role])
      .toLocaleLowerCase("pt-BR")
      .includes(search.toLocaleLowerCase("pt-BR")),
  );
  return (
    <div className={styles.roleContent}>
      <SectionTitle
        eyebrow="GESTÃO DE ACESSO"
        title="Usuários"
        description="Contas individuais autenticadas."
      />
      <div className={styles.sectionActionRow}>
        <button
          className={styles.primaryAction}
          type="button"
          disabled={busy}
          onClick={() => {
            setShowForm((v) => !v);
            setConfirmation(null);
            setCreated(null);
            setNotice("");
            setName("");
            setError("");
          }}
        >
          <Icon name="plus" size={16} /> Novo usuário
        </button>
      </div>
      {showForm && (
        <form className={styles.inlineEditor} onSubmit={createUser}>
          <h3>Criar conta individual</h3>
          <label>
            Nome completo
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={160}
              placeholder="Nome completo"
            />
          </label>
          <label>
            Perfil
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="teacher">Professor</option>
              <option value="librarian">Bibliotecário</option>
              {directorAccess && (
                <>
                  <option value="director">Diretor</option>
                  <option value="deputy">Vice-diretor</option>
                </>
              )}
            </select>
          </label>
          <p>
            Uma chave inicial será gerada. Entregue-a de forma privada ao
            funcionário.
          </p>
          <div className={styles.editorActions}>
            <button
              type="button"
              className={styles.secondaryAction}
              disabled={busy}
              onClick={() => setShowForm(false)}
            >
              Cancelar
            </button>
            <button disabled={busy} className={styles.primaryAction}>
              {busy ? "Criando..." : "Criar usuário e chave"}
            </button>
          </div>
        </form>
      )}
      {created && (
        <div className={styles.generatedKey}>
          <div>
            <strong>
              {created.reset ? "Senha temporária para " : "Chave inicial para "}
              {created.name}
            </strong>
            <small>
              Copie e entregue em particular. A senha deverá ser alterada no
              primeiro acesso.
            </small>
          </div>
          <code style={{ overflowWrap: "anywhere" }}>{created.key}</code>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={() => navigator.clipboard?.writeText(created.key)}
          >
            Copiar
          </button>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={() => setCreated(null)}
          >
            Ocultar chave
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className={styles.infoStrip}>
          {notice}
        </div>
      )}
      {confirmation && (
        <section
          className={styles.inlineEditor}
          aria-labelledby="staff-confirmation-title"
        >
          <h3 id="staff-confirmation-title">
            {confirmation.action === "reset_password"
              ? "Redefinir senha"
              : "Desativar conta"}
            : {confirmation.name}
          </h3>
          <p>
            {confirmation.action === "reset_password"
              ? "A senha anterior deixará de funcionar e as sessões serão encerradas. Entregue a nova senha temporária em particular."
              : "A pessoa perderá o acesso e as sessões serão encerradas. O histórico não será apagado."}
          </p>
          <div className={styles.editorActions}>
            <button
              type="button"
              className={styles.secondaryAction}
              disabled={busy}
              onClick={() => setConfirmation(null)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={styles.primaryAction}
              disabled={busy}
              onClick={manageUser}
            >
              {busy
                ? "Salvando…"
                : confirmation.action === "reset_password"
                  ? "Gerar senha temporária"
                  : "Confirmar desativação"}
            </button>
          </div>
        </section>
      )}
      {error && (
        <div role="alert" className={styles.infoStrip}>
          {error}
        </div>
      )}
      <div className={styles.filterRow}>
        <div className={styles.searchBox}>
          <Icon name="users" size={17} />
          <input
            placeholder="Buscar por nome ou perfil"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className={styles.filterChip}>{visible.length} usuários</span>
      </div>
      <div className={styles.panel}>
        <div className={styles.tableHeading}>
          <strong>Contas da plataforma</strong>
          <span className={styles.chartBadge}>Autenticação real</span>
        </div>
        <div className={styles.tableScroll}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>USUÁRIO</th>
                <th>PERFIL</th>
                <th>SITUAÇÃO</th>
                <th>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.name}</strong>
                  </td>
                  <td>{labels[user.role]}</td>
                  <td>
                    <span
                      className={
                        user.active && !user.must_change_password
                          ? styles.statusActive
                          : styles.statusPending
                      }
                    >
                      {!user.active
                        ? "Desativado"
                        : user.must_change_password
                          ? "Aguardando primeiro acesso"
                          : "Ativo"}
                    </span>
                  </td>
                  <td>
                    {directorAccess &&
                    user.active &&
                    ["deputy", "teacher", "librarian"].includes(user.role) ? (
                      <div className={styles.editorActions}>
                        {(["reset_password", "deactivate"] as const).map(
                          (action) => (
                            <button
                              key={action}
                              type="button"
                              disabled={busy}
                              className={styles.secondaryAction}
                              onClick={() => {
                                setConfirmation({
                                  id: user.id,
                                  name: user.name,
                                  action,
                                });
                                setShowForm(false);
                                setCreated(null);
                                setError("");
                                setNotice("");
                              }}
                            >
                              {action === "reset_password"
                                ? "Redefinir senha"
                                : "Desativar conta"}
                            </button>
                          ),
                        )}
                      </div>
                    ) : (
                      <span>Sem ações</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

type Confirmation = {
  title: string;
  target: string;
  description: string;
  action: string;
  keep: string;
};

function useConfirmation() {
  const [request, setRequest] = useState<Confirmation | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const resolveRequest = useRef<((confirmed: boolean) => void) | null>(null);
  useEffect(() => {
    if (request && dialog.current && !dialog.current.open) {
      dialog.current.returnValue = "";
      dialog.current.showModal();
    }
  }, [request]);
  useEffect(
    () => () => {
      resolveRequest.current?.(false);
      resolveRequest.current = null;
    },
    [],
  );
  function ask(options: Confirmation) {
    if (resolveRequest.current) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      resolveRequest.current = resolve;
      setRequest(options);
    });
  }
  function finish() {
    const confirmed = dialog.current?.returnValue === "confirm";
    resolveRequest.current?.(confirmed);
    resolveRequest.current = null;
    setRequest(null);
  }
  const confirmation = (
    <dialog
      ref={dialog}
      className={styles.cancelDialog}
      aria-label={request?.title}
      onClose={finish}
    >
      {request && (
        <div className={styles.cancelDialogBody}>
          <div className={styles.cancelDialogIcon}>
            <Icon name="info" size={22} />
          </div>
          <h2>{request.title}</h2>
          <p>{request.description}</p>
          <div className={styles.cancelDialogDetails}>
            <strong>{request.target}</strong>
          </div>
          <form method="dialog" className={styles.cancelDialogActions}>
            <button autoFocus className={styles.secondaryAction} value="keep">
              {request.keep}
            </button>
            <button className={styles.primaryAction} value="confirm">
              {request.action}
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
  return { ask, confirmation };
}

function studentDeletion(name: string, className: string): Confirmation {
  return {
    title: "Excluir aluno?",
    target: name + " · " + className,
    description:
      "A ficha do aluno e seu histórico de empréstimos e avisos serão apagados permanentemente.",
    action: "Excluir aluno",
    keep: "Manter aluno",
  };
}

function AdminClasses({
  classes,
  students,
  loans,
  libraryCancellations,
  structureWrite,
  libraryWrite,
  classIds,
  studentIds,
}: ReservationProps) {
  const { ask, confirmation } = useConfirmation();
  const [selectedYear, setSelectedYear] = useState("6º ano"),
    [selectedClass, setSelectedClass] = useState<string | null>(null),
    [showClass, setShowClass] = useState(false),
    [showStudent, setShowStudent] = useState(false),
    [className, setClassName] = useState(""),
    [studentName, setStudentName] = useState("");
  const [classError, setClassError] = useState("");
  const [renameClass, setRenameClass] = useState("");
  const [editStudent, setEditStudent] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [transfer, setTransfer] = useState<Record<string, string>>({});
  const groups = [
    {
      title: "Ensino Fundamental",
      years: ["6º ano", "7º ano", "8º ano", "9º ano"],
    },
    { title: "Ensino Médio", years: ["1º ano", "2º ano", "3º ano"] },
  ];
  async function addClass(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = className.trim().toUpperCase();
    if (!value) return;
    if (
      !(await structureWrite("create_class", {
        p_name: value,
        p_grade: gradeOrder.indexOf(selectedYear) + 6,
      }))
    ) {
      setClassError(
        "Não foi possível criar a turma. Confira se a identificação já existe.",
      );
      return;
    }
    setClassError("");
    setClassName("");
    setShowClass(false);
  }
  async function addStudent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = studentName.trim(),
      id = selectedClass && classIds.get(selectedClass);
    if (!name || !id) return;
    if ((students[selectedClass!] || []).includes(name)) {
      setClassError("Aluno já cadastrado nesta turma.");
      return;
    }
    if (
      !(await libraryWrite("create_student", { p_class: id, p_name: name }))
    ) {
      setClassError("Não foi possível cadastrar o aluno.");
      return;
    }
    setClassError("");
    setStudentName("");
    setShowStudent(false);
  }
  async function renameSelectedClass() {
    const id = selectedClass && classIds.get(selectedClass),
      value = renameClass.trim().toUpperCase();
    if (!id || !value) return;
    if (!(await structureWrite("rename_class", { p_id: id, p_name: value }))) {
      setClassError("Não foi possível renomear a turma.");
      return;
    }
    setSelectedClass(null);
    setRenameClass("");
    setClassError("");
  }
  async function removeSelectedClass() {
    const id = selectedClass && classIds.get(selectedClass);
    if (!id || !selectedClass) return;
    if ((students[selectedClass] || []).length) {
      setClassError("Transfira os alunos antes de excluir a turma.");
      return;
    }
    if (
      !(await ask({
        title: "Excluir turma?",
        target: selectedClass,
        description:
          "A turma vazia será removida da lista de turmas da escola.",
        action: "Excluir turma",
        keep: "Manter turma",
      }))
    )
      return;
    if (!(await structureWrite("delete_class", { p_id: id }))) {
      setClassError("Não foi possível excluir a turma.");
      return;
    }
    setSelectedClass(null);
    setClassError("");
  }
  async function updateStudent(action: string, name: string, details: object) {
    const id = studentIds.get(JSON.stringify([selectedClass, name]));
    if (!id) {
      setClassError("Não foi possível identificar o aluno nesta turma.");
      return false;
    }
    if (
      !(await libraryWrite("manage_student_record", {
        p_action: action,
        p_id: id,
        ...details,
      }))
    ) {
      setClassError(
        "Não foi possível salvar. Confira a turma e os registros vinculados ao aluno.",
      );
      return false;
    }
    setClassError("");
    return true;
  }
  async function renameStudent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      editStudent &&
      editName.trim() &&
      (await updateStudent("rename_student", editStudent, {
        p_name: editName.trim(),
      }))
    )
      setEditStudent(null);
  }
  async function transferStudent(name: string) {
    const id = classIds.get(transfer[name]);
    if (id && (await updateStudent("transfer_student", name, { p_class: id })))
      setTransfer((old) => ({ ...old, [name]: "" }));
  }
  async function removeStudent(name: string) {
    if (
      loans.some(
        (l) =>
          l.name === name &&
          l.className === selectedClass &&
          loanActive(l, libraryCancellations),
      )
    ) {
      setClassError(
        "Resolva os empréstimos em aberto antes de excluir o aluno.",
      );
      return;
    }
    if (
      (await ask(studentDeletion(name, selectedClass || ""))) &&
      (await updateStudent("delete_student", name, {}))
    )
      setEditStudent(null);
  }
  return (
    <div className={styles.roleContent}>
      {confirmation}
      <SectionTitle
        eyebrow="ORGANIZAÇÃO ESCOLAR"
        title="Turmas"
        description="Turmas e alunos por ano escolar."
      />
      {classError && (
        <div className={styles.infoStrip} role="alert">
          {classError}
        </div>
      )}
      {!selectedClass ? (
        <>
          <div className={styles.gradeManagement}>
            {groups.map((group) => (
              <section className={styles.panel} key={group.title}>
                <span className={styles.eyebrow}>ANOS ESCOLARES</span>
                <h2>{group.title}</h2>
                <div className={styles.gradeManagementList}>
                  {group.years.map((year) => (
                    <button
                      type="button"
                      className={styles.gradeYearButton}
                      key={year}
                      onClick={() => setSelectedYear(year)}
                    >
                      <strong>{year}</strong>
                      <span>
                        {(classes[year] || []).length} turmas cadastradas
                      </span>
                      <Icon name="chevron" size={15} />
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <section className={styles.panel}>
            <div className={styles.panelHeading}>
              <div>
                <span className={styles.eyebrow}>TURMAS CADASTRADAS</span>
                <h2>{selectedYear}</h2>
              </div>
              <button
                className={styles.primaryAction}
                type="button"
                onClick={() => setShowClass(true)}
              >
                <Icon name="plus" size={15} /> Adicionar turma
              </button>
            </div>
            {showClass && (
              <form className={styles.inlineEditor} onSubmit={addClass}>
                <label>
                  Identificação da turma
                  <input
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="Ex.: A, B ou C"
                    required
                  />
                </label>
                <div className={styles.editorActions}>
                  <button
                    type="button"
                    className={styles.secondaryAction}
                    onClick={() => setShowClass(false)}
                  >
                    Cancelar
                  </button>
                  <button className={styles.primaryAction}>Criar turma</button>
                </div>
              </form>
            )}
            {(classes[selectedYear] || []).length === 0 ? (
              <div className={styles.emptyState}>
                <h3>Nenhuma turma cadastrada</h3>
                <p>Adicione a primeira turma deste ano.</p>
              </div>
            ) : (
              <div className={styles.classChipGrid}>
                {(classes[selectedYear] || []).map((item) => (
                  <button
                    type="button"
                    className={styles.classChipButton}
                    key={item}
                    onClick={() => setSelectedClass(item)}
                  >
                    <strong>{item}</strong>
                    <small>{(students[item] || []).length} alunos</small>
                    <Icon name="chevron" size={15} />
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.eyebrow}>
                {selectedYear.toUpperCase()}
              </span>
              <h2>{selectedClass}</h2>
            </div>
            <button
              className={styles.secondaryAction}
              type="button"
              onClick={() => setSelectedClass(null)}
            >
              <Icon name="arrowLeft" size={15} /> Voltar às turmas
            </button>
          </div>
          <div className={styles.inlineEditor}>
            <label>
              Alterar identificação da turma
              <input
                value={renameClass}
                onChange={(e) => setRenameClass(e.target.value)}
                placeholder="Ex.: B"
              />
            </label>
            <button
              type="button"
              className={styles.secondaryAction}
              disabled={!renameClass.trim()}
              onClick={renameSelectedClass}
            >
              Salvar identificação
            </button>
          </div>
          <div className={styles.sectionActionRow}>
            <button
              type="button"
              className={styles.dangerAction}
              onClick={removeSelectedClass}
            >
              Excluir turma
            </button>
          </div>
          <div className={styles.tableHeading}>
            <div>
              <strong>Alunos cadastrados</strong>
              <small>Nome completo do aluno</small>
            </div>
            <button
              className={styles.primaryAction}
              type="button"
              onClick={() => setShowStudent(true)}
            >
              <Icon name="plus" size={15} /> Adicionar aluno
            </button>
          </div>
          {showStudent && (
            <form className={styles.inlineEditor} onSubmit={addStudent}>
              <label>
                Nome completo
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  required
                />
              </label>
              <div className={styles.editorActions}>
                <button
                  type="button"
                  className={styles.secondaryAction}
                  onClick={() => setShowStudent(false)}
                >
                  Cancelar
                </button>
                <button className={styles.primaryAction}>Salvar aluno</button>
              </div>
            </form>
          )}
          {editStudent && (
            <form className={styles.inlineEditor} onSubmit={renameStudent}>
              <label>
                Nome completo
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </label>
              <div className={styles.editorActions}>
                <button
                  type="button"
                  className={styles.secondaryAction}
                  onClick={() => setEditStudent(null)}
                >
                  Cancelar
                </button>
                <button className={styles.primaryAction}>Salvar nome</button>
              </div>
            </form>
          )}
          <div className={styles.studentList}>
            {(students[selectedClass] || []).map((name, index) => (
              <div key={name}>
                <span>{index + 1}</span>
                <strong>{name}</strong>
                <button
                  type="button"
                  className={styles.tableAction}
                  onClick={() => {
                    setEditStudent(name);
                    setEditName(name);
                  }}
                >
                  Editar
                </button>
                <select
                  aria-label={`Transferir ${name} para`}
                  className={styles.inlineSelect}
                  value={transfer[name] || ""}
                  onChange={(e) =>
                    setTransfer((old) => ({ ...old, [name]: e.target.value }))
                  }
                >
                  <option value="">Transferir para...</option>
                  {Object.values(classes)
                    .flat()
                    .filter((c) => c !== selectedClass)
                    .map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                </select>
                <button
                  className={styles.tableAction}
                  disabled={!transfer[name]}
                  onClick={() => void transferStudent(name)}
                >
                  Transferir
                </button>
                <button
                  className={styles.dangerAction}
                  onClick={() => void removeStudent(name)}
                >
                  Excluir
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function AdminSpaces({ spaces, structureWrite }: ReservationProps) {
  const { ask, confirmation } = useConfirmation();
  const [spaceError, setSpaceError] = useState("");
  const [adding, setAdding] = useState(false),
    [removing, setRemoving] = useState(false),
    [name, setName] = useState(""),
    [type, setType] = useState("Sala de aula"),
    [capacity, setCapacity] = useState("");
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    if (
      !(await structureWrite("create_space", {
        p_name: name,
        p_type: type,
        p_capacity: capacity,
      }))
    ) {
      setSpaceError(
        "Não foi possível cadastrar o espaço. Confira se o nome já existe.",
      );
      return;
    }
    setSpaceError("");
    setName("");
    setCapacity("");
    setAdding(false);
  }
  async function remove(id?: string) {
    if (
      !id ||
      !(await ask({
        title: "Desativar espaço?",
        target:
          spaces.find((space) => space.id === id)?.name || "Espaço selecionado",
        description:
          "O espaço deixará de aparecer entre os locais disponíveis para novas reservas.",
        action: "Desativar espaço",
        keep: "Manter espaço",
      }))
    )
      return;
    if (!(await structureWrite("deactivate_space", { p_id: id }))) {
      setSpaceError(
        "Não foi possível desativar o espaço. Confira se há reservas ativas.",
      );
      return;
    }
    setSpaceError("");
  }
  return (
    <div className={styles.roleContent}>
      {confirmation}
      <SectionTitle
        eyebrow="ESTRUTURA ESCOLAR"
        title="Espaços"
        description="Ambientes disponíveis para reserva."
      />
      {spaceError && (
        <div role="alert" className={styles.infoStrip}>
          {spaceError}
        </div>
      )}
      <div className={styles.sectionActionRow}>
        <button
          className={styles.primaryAction}
          type="button"
          onClick={() => {
            setAdding((v) => !v);
            setRemoving(false);
          }}
        >
          <Icon name="plus" size={15} /> Adicionar espaço
        </button>
        <button
          className={styles.dangerAction}
          type="button"
          onClick={() => {
            setRemoving((v) => !v);
            setAdding(false);
          }}
        >
          <Icon name="minus" size={15} /> Remover espaço
        </button>
      </div>
      {adding && (
        <form className={styles.inlineEditor} onSubmit={add}>
          <h3>Adicionar espaço</h3>
          <label>
            Nome
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Ex.: Sala de leitura"
            />
          </label>
          <div className={styles.formTwoColumns}>
            <label>
              Tipo
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option>Sala de aula</option>
                <option>Tecnologia</option>
                <option>Multimídia</option>
                <option>Ciências</option>
                <option>Leitura</option>
                <option>Outro</option>
              </select>
            </label>
            <label>
              Capacidade
              <input
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="Ex.: 30 pessoas"
              />
            </label>
          </div>
          <div className={styles.editorActions}>
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={() => setAdding(false)}
            >
              Cancelar
            </button>
            <button className={styles.primaryAction}>Salvar espaço</button>
          </div>
        </form>
      )}
      {removing && (
        <div className={styles.inlineEditor}>
          <h3>Remover espaço</h3>
          <p>Selecione o ambiente que não existe mais na escola.</p>
          {spaces.map((space) => (
            <div className={styles.removeSpaceRow} key={space.name}>
              <strong>{space.name}</strong>
              <button
                type="button"
                className={styles.dangerAction}
                onClick={() => void remove(space.id)}
              >
                Remover
              </button>
            </div>
          ))}
        </div>
      )}
      <div className={styles.spaceGrid}>
        {spaces.map((space) => (
          <article className={styles.spaceCard} key={space.name}>
            <span className={styles.spaceIcon}>
              <Icon name="building" size={22} />
            </span>
            <span className={styles.statusActive}>Ativo</span>
            <h3>{space.name}</h3>
            <p>
              {space.type} · {space.capacity}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

function AdminReservations(props: ReservationProps & { delegate?: boolean }) {
  const { bookings, onStatus } = props;
  const [creating, setCreating] = useState(false);
  const [teacherFilter, setTeacherFilter] = useState("");
  const [spaceFilter, setSpaceFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const today = todayKey();
  const [filter, setFilter] = useState("Todas");
  const active = bookings.filter(blocksSlot);
  const next = new Date(today + "T12:00:00");
  next.setDate(next.getDate() + 7);
  const until = calendarDate(
    next.getFullYear(),
    next.getMonth(),
    next.getDate(),
  );
  return (
    <div className={styles.roleContent}>
      <SectionTitle
        eyebrow="AGENDA ESCOLAR"
        title="Reservas"
        description="Gerencie as solicitações de professores."
      />
      <div className={styles.reservationSummary}>
        <div>
          <small>PENDENTES</small>
          <strong>
            {bookings.filter((b) => b.status === "Pendente").length}
          </strong>
        </div>
        <div>
          <small>PRÓXIMOS 7 DIAS</small>
          <strong>
            {active.filter((b) => b.date >= today && b.date < until).length}
          </strong>
        </div>
        <div>
          <small>ESPAÇOS RESERVADOS HOJE</small>
          <strong>
            {
              new Set(
                active.filter((b) => b.date === today).map((b) => b.space),
              ).size
            }
          </strong>
        </div>
      </div>
      <div className={styles.sectionActionRow}>
        <button
          type="button"
          className={styles.primaryAction}
          onClick={() => setCreating((v) => !v)}
        >
          {creating ? "Fechar formulário" : "Nova reserva em nome de professor"}
        </button>
      </div>
      {creating && (
        <TeacherReservations
          {...props}
          title="Nova reserva"
          admin
          setActiveMenu={() => setCreating(false)}
        />
      )}
      <div className={styles.inlineEditor}>
        <div className={styles.formTwoColumns}>
          <label>
            Professor
            <input
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              placeholder="Pesquisar professor"
            />
          </label>
          <label>
            Espaço
            <select
              value={spaceFilter}
              onChange={(e) => setSpaceFilter(e.target.value)}
            >
              <option value="">Todos</option>
              {props.spaces.map((x) => (
                <option key={x.name}>{x.name}</option>
              ))}
            </select>
          </label>
          <label>
            Data
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </label>
          <label>
            Situação
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {[
                "Todas",
                "Pendente",
                "Confirmada",
                "Utilizada",
                "Não utilizada",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          className={styles.secondaryAction}
          onClick={() => {
            setTeacherFilter("");
            setSpaceFilter("");
            setDateFilter("");
            setFilter("Todas");
          }}
        >
          Limpar filtros
        </button>
      </div>
      <BookingTable
        items={bookings.filter(
          (b) =>
            b.status !== "Cancelada" &&
            b.status !== "Recusada" &&
            (filter === "Todas" || b.status === filter) &&
            (!spaceFilter || b.space === spaceFilter) &&
            (!dateFilter || b.date === dateFilter) &&
            b.teacher
              .toLocaleLowerCase("pt-BR")
              .includes(teacherFilter.trim().toLocaleLowerCase("pt-BR")),
        )}
        onStatus={onStatus}
        admin={!props.delegate}
        delegate={props.delegate}
      />
    </div>
  );
}

function AdminLibrary({
  classes,
  students,
  loans,
  libraryCancellations,
}: ReservationProps) {
  const active = loans.filter((l) => loanActive(l, libraryCancellations));
  return (
    <div className={styles.roleContent}>
      <SectionTitle
        eyebrow="ACOMPANHAMENTO DA BIBLIOTECA"
        title="Biblioteca"
        description="Empréstimos, devoluções e atrasos."
      />
      <div className={styles.adminStats}>
        <article className={styles.statFeature}>
          <span className={styles.statIcon}>
            <Icon name="users" size={19} />
          </span>
          <small>ALUNOS CADASTRADOS</small>
          <strong>{studentDirectory(classes, students).length}</strong>
        </article>
        <article className={styles.statFeature}>
          <span className={styles.statIcon}>
            <Icon name="arrow" size={19} />
          </span>
          <small>EMPRÉSTIMOS ATIVOS</small>
          <strong>{active.length}</strong>
        </article>
        <article className={styles.statFeature}>
          <span className={styles.statIcon}>
            <Icon name="clock" size={19} />
          </span>
          <small>DEVOLUÇÕES PENDENTES</small>
          <strong>{active.length}</strong>
          <span>Conforme prazo definido</span>
        </article>
        <article className={styles.statFeature}>
          <span className={styles.statIcon}>
            <Icon name="bell" size={19} />
          </span>
          <small>AVISOS DE ATRASO</small>
          <strong>{active.filter(loanOverdue).length}</strong>
          <span>Gerados após vencimento</span>
        </article>
      </div>
      <div className={styles.infoStrip}>
        <Icon name="info" size={18} />
        <span>Os livros são registrados na ficha do aluno.</span>
      </div>
    </div>
  );
}

function AdminSettings({
  settings,
  saveSchoolSettings,
  bookings,
}: ReservationProps) {
  const [active, setActive] = useState<string | null>(null),
    [draft, setDraft] = useState(settings),
    [message, setMessage] = useState("");
  const groups = [
    {
      icon: "calendar",
      title: "Regras de agendamento",
      text: "Períodos disponíveis para novas reservas.",
    },
    {
      icon: "clock",
      title: "Funcionamento dos espaços",
      text: "Dias e horários de abertura.",
    },
    {
      icon: "book",
      title: "Parâmetros da biblioteca",
      text: "Prazo sugerido de devolução.",
    },
  ];
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      draft.opens >= draft.closes ||
      !Number.isInteger(draft.loanDays) ||
      draft.loanDays < 1 ||
      draft.loanDays > 365 ||
      !draft.slots.some(
        (t) => t.slice(0, 5) >= draft.opens && t.slice(-5) <= draft.closes,
      )
    ) {
      setMessage("Confira os horários, períodos e prazo de devolução.");
      return;
    }
    if (
      bookings.some(
        (b) =>
          (b.status === "Pendente" || b.status === "Confirmada") &&
          !slotPassed(b.date, b.time) &&
          permitted(settings, b.date, b.time) &&
          !permitted(draft, b.date, b.time),
      )
    ) {
      setMessage(
        "A alteração afetaria reservas futuras. Resolva essas reservas antes de salvar.",
      );
      return;
    }
    setMessage(
      (await saveSchoolSettings(draft))
        ? "Configurações salvas."
        : "Não foi possível salvar. Confira os horários e as reservas futuras.",
    );
  }
  return (
    <div className={styles.roleContent}>
      <SectionTitle
        eyebrow="CONTROLE DA PLATAFORMA"
        title="Configurações"
        description="Preferências da escola."
      />
      {!active ? (
        <div className={styles.settingsGrid}>
          {groups.map((item) => (
            <button
              type="button"
              className={styles.settingCard}
              key={item.title}
              onClick={() => {
                setActive(item.title);
                setDraft(settings);
                setMessage("");
              }}
            >
              <span>
                <Icon name={item.icon} size={20} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
              <Icon name="chevron" size={17} />
            </button>
          ))}
        </div>
      ) : (
        <section className={styles.panel}>
          <div className={styles.panelHeading}>
            <h2>{active}</h2>
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={() => setActive(null)}
            >
              Voltar
            </button>
          </div>
          <form onSubmit={save} className={styles.settingsForm}>
            {active === "Regras de agendamento" && (
              <>
                {schoolSlots.map((t) => (
                  <label key={t} className={styles.checkSetting}>
                    <input
                      type="checkbox"
                      checked={draft.slots.includes(t)}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          slots: e.target.checked
                            ? [...d.slots, t]
                            : d.slots.filter((x) => x !== t),
                        }))
                      }
                    />{" "}
                    Permitir {t}
                  </label>
                ))}
              </>
            )}
            {active === "Funcionamento dos espaços" && (
              <>
                <label>
                  Abre às
                  <input
                    type="time"
                    required
                    value={draft.opens}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, opens: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Encerra às
                  <input
                    type="time"
                    required
                    value={draft.closes}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, closes: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Dias
                  <select
                    value={draft.saturday ? "sábado" : "sexta"}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        saturday: e.target.value === "sábado",
                      }))
                    }
                  >
                    <option value="sexta">Segunda a sexta</option>
                    <option value="sábado">Segunda a sábado</option>
                  </select>
                </label>
              </>
            )}
            {active === "Parâmetros da biblioteca" && (
              <>
                <label>
                  Prazo padrão em dias
                  <input
                    type="number"
                    min={1}
                    max={365}
                    required
                    value={draft.loanDays}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        loanDays: Number(e.target.value),
                      }))
                    }
                  />
                </label>
                <p>
                  O bibliotecário pode alterar o prazo em cada empréstimo.
                  Avisos de atraso permanecem ativos.
                </p>
              </>
            )}
            <div className={styles.editorActions}>
              <button className={styles.primaryAction} type="submit">
                Salvar configurações
              </button>
              {message && <span role="status">{message}</span>}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

function TeacherOverview({
  setActiveMenu,
  bookings,
  username,
  spaces,
  settings,
}: ReservationProps & { setActiveMenu: (menu: string) => void }) {
  const [date, setDate] = useState(todayKey);
  const mine = bookings
    .filter(
      (b) =>
        sameTeacher(b.teacher, username) &&
        blocksSlot(b) &&
        b.date >= todayKey(),
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const schoolSpaces = spaces.map((x) => x.name);
  const free = schoolSpaces.filter((space) =>
    schoolSlots.some(
      (time) =>
        permitted(settings, date, time) &&
        !slotPassed(date, time) &&
        !bookings.some(
          (b) =>
            blocksSlot(b) &&
            b.date === date &&
            b.space === space &&
            b.time === time,
        ),
    ),
  ).length;
  return (
    <div className={styles.roleContent}>
      <div className={styles.teacherWelcome}>
        <div>
          <span className={styles.eyebrow}>SUA ROTINA ESCOLAR</span>
          <h2>Agenda de aulas</h2>
        </div>
        <span className={styles.teacherIllustration}>
          <Icon name="calendar" size={38} />
        </span>
      </div>
      <div className={styles.teacherQuickGrid}>
        <article>
          <span>
            <Icon name="calendar" size={19} />
          </span>
          <small>RESERVAS FUTURAS</small>
          <strong>{mine.length}</strong>
        </article>
        <article>
          <span>
            <Icon name="clock" size={19} />
          </span>
          <small>PRÓXIMO HORÁRIO</small>
          <strong>{mine[0]?.time || "—"}</strong>
          {mine[0] && (
            <p>
              {displayDate(mine[0].date)} · {mine[0].space}
            </p>
          )}
        </article>
        <article>
          <span>
            <Icon name="building" size={19} />
          </span>
          <small>ESPAÇOS DISPONÍVEIS</small>
          <strong>
            {free}/{schoolSpaces.length}
          </strong>
          <p>Com horário livre em {displayDate(date)}</p>
          <button
            type="button"
            className={styles.tableAction}
            onClick={() => setActiveMenu("Disponibilidade")}
          >
            Ver agenda
          </button>
        </article>
      </div>
      <div className={styles.teacherBottomGrid}>
        <CalendarPanel
          allBookings={bookings}
          initialDate={date}
          onDateChange={setDate}
        />
        <section className={styles.panel}>
          <span className={styles.eyebrow}>SUA AGENDA</span>
          <h2>Atalhos</h2>
          <button
            type="button"
            className={styles.teacherTaskButton}
            onClick={() => setActiveMenu("Nova reserva")}
          >
            <span className={styles.taskNumber}>01</span>
            <span>
              <strong>Nova reserva</strong>
            </span>
            <Icon name="chevron" size={16} />
          </button>
          <button
            type="button"
            className={styles.teacherTaskButton}
            onClick={() => setActiveMenu("Minhas reservas")}
          >
            <span className={styles.taskNumber}>02</span>
            <span>
              <strong>Minhas reservas</strong>
            </span>
            <Icon name="chevron" size={16} />
          </button>
          <button
            type="button"
            className={styles.teacherTaskButton}
            onClick={() => setActiveMenu("Disponibilidade")}
          >
            <span className={styles.taskNumber}>03</span>
            <span>
              <strong>Consultar disponibilidade</strong>
            </span>
            <Icon name="chevron" size={16} />
          </button>
        </section>
      </div>
    </div>
  );
}

function TeacherReservations({
  title,
  bookings,
  username,
  onCreate,
  onStatus,
  setActiveMenu,
  spaces,
  users,
  settings,
  admin = false,
}: ReservationProps & {
  title: string;
  setActiveMenu: (menu: string) => void;
  admin?: boolean;
}) {
  const schoolSpaces = spaces.map((x) => x.name);
  const [teacher, setTeacher] = useState("");
  const responsible = admin ? teacher.trim() : username.trim();
  const [space, setSpace] = useState(""),
    [date, setDate] = useState(""),
    [turn, setTurn] = useState("Matutino"),
    [times, setTimes] = useState<string[]>([]),
    [purpose, setPurpose] = useState(""),
    [error, setError] = useState("");
  const occupied = (slot: string) =>
    bookings.some(
      (b) =>
        blocksSlot(b) &&
        b.date === date &&
        b.time === slot &&
        (b.space === space || sameTeacher(b.teacher, responsible)),
    );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      !responsible ||
      !space ||
      !date ||
      date < todayKey() ||
      !times.length ||
      !purpose.trim()
    ) {
      setError("Preencha todos os campos e selecione horários válidos.");
      return;
    }
    if (
      times.some(
        (slot) =>
          occupied(slot) ||
          slotPassed(date, slot) ||
          !permitted(settings, date, slot),
      )
    ) {
      setError("Um dos horários já está reservado.");
      return;
    }
    const id = crypto.randomUUID();
    const items: Booking[] = times.map((time, index) => ({
      id: id + "-" + index,
      date,
      time,
      space,
      teacher: responsible,
      purpose: purpose.trim(),
      status: admin ? "Confirmada" : "Pendente",
    }));
    if (!(await onCreate(items))) {
      setError("Horário indisponível. Confira a agenda.");
      return;
    }
    setError("");
    setTimes([]);
    setPurpose("");
    setActiveMenu("Minhas reservas");
  }
  return (
    <div className={styles.roleContent}>
      <SectionTitle
        eyebrow="ORGANIZAÇÃO DE ESPAÇOS"
        title={title}
        description={
          title === "Nova reserva"
            ? "Informe espaço, data, períodos e finalidade."
            : "Acompanhe a situação das suas solicitações."
        }
      />
      {title === "Nova reserva" ? (
        <div className={styles.bookingForm}>
          <form onSubmit={submit}>
            {admin && (
              <label>
                Professor
                <select
                  value={teacher}
                  onChange={(e) => {
                    setTeacher(e.target.value);
                    setTimes([]);
                  }}
                  required
                >
                  <option value="">Selecione um professor</option>
                  {users
                    .filter((u) => u.role === "Professor")
                    .map((u) => (
                      <option key={u.name}>{u.name}</option>
                    ))}
                </select>
              </label>
            )}
            <label>
              Espaço escolar
              <select
                value={space}
                onChange={(e) => {
                  setSpace(e.target.value);
                  setTimes([]);
                }}
                required
              >
                <option value="">Selecione um espaço</option>
                {schoolSpaces.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <div className={styles.formTwoColumns}>
              <label>
                Data
                <input
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setTimes([]);
                  }}
                  min={todayKey()}
                  required
                />
              </label>
              <label>
                Turno
                <select
                  value={turn}
                  onChange={(e) => {
                    setTurn(e.target.value);
                    setTimes([]);
                  }}
                >
                  <option>Matutino</option>
                  <option>Vespertino</option>
                </select>
              </label>
            </div>
            <fieldset className={styles.slotPicker}>
              <legend>Horários</legend>
              <div className={styles.slotGrid}>
                {schoolSlots
                  .filter((_, index) =>
                    turn === "Matutino" ? index < 6 : index >= 6,
                  )
                  .map((slot) => (
                    <label
                      className={
                        times.includes(slot) ? styles.slotSelected : ""
                      }
                      key={slot}
                    >
                      <input
                        type="checkbox"
                        disabled={
                          !responsible ||
                          !space ||
                          !date ||
                          occupied(slot) ||
                          slotPassed(date, slot) ||
                          !permitted(settings, date, slot)
                        }
                        checked={times.includes(slot)}
                        onChange={(e) =>
                          setTimes((old) =>
                            e.target.checked
                              ? [...old, slot]
                              : old.filter((x) => x !== slot),
                          )
                        }
                      />
                      {slot}
                      {slotPassed(date, slot) && date
                        ? " · Encerrado"
                        : occupied(slot)
                          ? " · Ocupado"
                          : date && !permitted(settings, date, slot)
                            ? " · Indisponível"
                            : ""}
                    </label>
                  ))}
              </div>
              <small>
                Recreios: 09:30–09:50 e 15:30–15:50. Almoço: 12:15–13:00.
              </small>
            </fieldset>
            <label>
              Finalidade
              <textarea
                rows={3}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Informe atividade, disciplina e turma."
                maxLength={500}
                required
              />
            </label>
            {error && (
              <p role="alert" className={styles.infoStrip}>
                {error}
              </p>
            )}
            <button
              className={styles.primaryAction}
              type="submit"
              disabled={
                !responsible ||
                !space ||
                !date ||
                !times.length ||
                !purpose.trim()
              }
            >
              <Icon name="calendar" size={16} />{" "}
              {admin ? "Confirmar reserva" : "Enviar solicitação"}
            </button>
          </form>
        </div>
      ) : (
        <BookingTable
          canApprove
          items={bookings.filter(
            (b) =>
              !b.calendarOnly &&
              sameTeacher(b.teacher, username) &&
              b.status !== "Cancelada" &&
              b.status !== "Recusada",
          )}
          onStatus={onStatus}
        />
      )}
    </div>
  );
}

function TeacherAvailability({ bookings, spaces }: ReservationProps) {
  const [space, setSpace] = useState("Todos os espaços");
  return (
    <div className={styles.roleContent}>
      <SectionTitle
        eyebrow="CONSULTA DE HORÁRIOS"
        title="Disponibilidade"
        description="Filtre por espaço e data."
      />
      <div className={styles.inlineEditor}>
        <label>
          Espaço escolar
          <select value={space} onChange={(e) => setSpace(e.target.value)}>
            <option>Todos os espaços</option>
            {spaces.map((x) => (
              <option key={x.name}>{x.name}</option>
            ))}
          </select>
        </label>
      </div>
      <CalendarPanel space={space} allBookings={bookings} />
    </div>
  );
}

function LibrarianOverview({
  setActiveMenu,
  classes,
  students,
  loans,
  libraryCancellations,
}: { setActiveMenu: (menu: string) => void } & ReservationProps) {
  const [year, setYear] = useState("6º ano"),
    [className, setClassName] = useState("6º A"),
    [searched, setSearched] = useState(false);
  const classOptions = classes;
  const active = loans.filter((l) => loanActive(l, libraryCancellations));
  return (
    <div className={styles.roleContent}>
      <div className={styles.libraryWelcome}>
        <div>
          <span className={styles.eyebrow}>BIBLIOTECA ESCOLAR</span>
          <h2>Controle de empréstimos</h2>
        </div>
        <span>
          <Icon name="book" size={39} />
        </span>
      </div>
      <div className={styles.libraryStats}>
        <article>
          <span>
            <Icon name="users" size={19} />
          </span>
          <small>ALUNOS CADASTRADOS</small>
          <strong>{studentDirectory(classes, students).length}</strong>
        </article>
        <article>
          <span>
            <Icon name="arrow" size={19} />
          </span>
          <small>EMPRÉSTIMOS ATIVOS</small>
          <strong>{active.length}</strong>
        </article>
        <article>
          <span>
            <Icon name="clock" size={19} />
          </span>
          <small>DEVOLUÇÕES PENDENTES</small>
          <strong>{active.length}</strong>
        </article>
        <article>
          <span>
            <Icon name="bell" size={19} />
          </span>
          <small>AVISOS</small>
          <strong>
            {
              active.filter(
                (l) => l.dueDate.split("/").reverse().join("-") < todayKey(),
              ).length
            }
          </strong>
        </article>
      </div>
      <div className={styles.libraryOverviewGrid}>
        <section className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.eyebrow}>LOCALIZAR FICHA</span>
              <h2>Buscar aluno</h2>
            </div>
          </div>
          <div className={styles.settingsForm}>
            <label>
              Etapa e ano
              <select
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  setClassName(classOptions[e.target.value]?.[0] || "");
                  setSearched(false);
                }}
              >
                {[
                  "6º ano",
                  "7º ano",
                  "8º ano",
                  "9º ano",
                  "1º ano",
                  "2º ano",
                  "3º ano",
                ].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            <label>
              Turma
              <select
                value={className}
                onChange={(e) => {
                  setClassName(e.target.value);
                  setSearched(false);
                }}
              >
                {(classOptions[year] || []).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <button
            type="button"
            className={styles.primaryAction}
            disabled={!className}
            onClick={() => setSearched(true)}
          >
            Localizar alunos
          </button>
          {searched && (
            <div className={styles.infoStrip}>
              <Icon name="users" size={17} />
              <span>
                Turma {className} selecionada. Abra a área Alunos para pesquisar
                e acessar as fichas.
              </span>
              <button
                type="button"
                className={styles.tableAction}
                onClick={() => setActiveMenu("Alunos")}
              >
                Abrir alunos
              </button>
            </div>
          )}
        </section>
        <section className={styles.panel}>
          <span className={styles.eyebrow}>PENDÊNCIAS</span>
          <h2>Acompanhamento</h2>
          <button
            type="button"
            className={styles.teacherTaskButton}
            onClick={() => setActiveMenu("Devoluções")}
          >
            <span>
              <strong>Devoluções previstas</strong>
              <small>Prazos de entrega</small>
            </span>
            <Icon name="chevron" size={16} />
          </button>
          <button
            type="button"
            className={styles.teacherTaskButton}
            onClick={() => setActiveMenu("Avisos")}
          >
            <span>
              <strong>Alunos em atraso</strong>
              <small>Livros com prazo vencido</small>
            </span>
            <Icon name="chevron" size={16} />
          </button>
        </section>
      </div>
      <div className={styles.infoStrip}>
        <Icon name="info" size={18} />
        <span>Os empréstimos são registrados na ficha do aluno.</span>
      </div>
    </div>
  );
}

function LibrarianSection({
  title,
  username,
  libraryCancellations,
  classes: schoolClasses,
  students,
  loans,
  settings,
  libraryWrite,
  classIds,
  studentIds,
  request,
  stockVersion,
  authToken,
}: ReservationProps & { title: string }) {
  const { ask, confirmation } = useConfirmation();
  const directory = studentDirectory(schoolClasses, students);
  const [search, setSearch] = useState(""),
    [grade, setGrade] = useState("Todos os anos"),
    [className, setClassName] = useState("Todas as turmas"),
    [selected, setSelected] = useState<string | null>(null);
  const [newStudent, setNewStudent] = useState(false),
    [newName, setNewName] = useState(""),
    [newClass, setNewClass] = useState("");
  const [book, setBook] = useState(""),
    [due, setDue] = useState(""),
    [showLoan, setShowLoan] = useState(false),
    [message, setMessage] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [catalogId, setCatalogId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [editingLoan, setEditingLoan] = useState<LibraryLoan | null>(null);
  const [catalogOptions, setCatalogOptions] = useState<
    {id: string; title: string; author: string; publisher: string; copies: number; literary_checked_out: number}[]
  >([]);
  const [catalogUnavailable, setCatalogUnavailable] = useState(false);
  const [action, setAction] = useState<{
    kind: "return" | "cancel" | "warn";
    items: LibraryLoan[];
  } | null>(null);
  const [reason, setReason] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (action && dialog.current && !dialog.current.open)
      dialog.current.showModal();
  }, [action]);
  useEffect(() => {
    if (!authToken || (!showLoan && !editingLoan)) return;
    const access = authToken;
    let stopped = false;
    async function loadOptions() {
      const path = "/rest/v1/library_books?category=eq.literature&select=id,title,author,publisher,copies,literary_checked_out&order=id&limit=500";
      const options: typeof catalogOptions = [];
      let cursor = "";
      while (!stopped) {
        const rows = await request(path + cursor, "GET", access) as typeof catalogOptions;
        options.push(...rows);
        if (rows.length < 500) break;
        cursor = "&id=gt." + encodeURIComponent(rows[rows.length - 1].id);
      }
      if (stopped) return;
      setCatalogOptions(options.sort((a, b) => a.title.localeCompare(b.title, "pt-BR")));
      setCatalogUnavailable(false);
    }
    void loadOptions().catch(() => { if (!stopped) setCatalogUnavailable(true); });
    return () => { stopped = true; };
  }, [authToken, editingLoan, request, showLoan, stockVersion]);
  const active = loans.filter((l) => loanActive(l, libraryCancellations));
  const overdue = active.filter(loanOverdue);
  const current = directory.find(
    (r) => JSON.stringify([r.className, r.name]) === selected,
  );
  const matches = (r: {
    name: string;
    grade: string;
    className: string;
    book?: string;
  }) =>
    (r.name + " " + (r.book || "") + " " + r.className)
      .toLocaleLowerCase("pt-BR")
      .includes(search.trim().toLocaleLowerCase("pt-BR")) &&
    (grade === "Todos os anos" || r.grade === grade) &&
    (className === "Todas as turmas" || r.className === className);
  const studentLoans = current
    ? loans.filter(
        (l) => l.name === current.name && l.className === current.className,
      )
    : [];
  const rows = (
    title === "Empréstimos" ? active : title === "Devoluções" ? active : overdue
  ).filter(matches);
  const eligible =
    title === "Alunos" && current
      ? studentLoans.filter((l) => loanActive(l, libraryCancellations))
      : rows;
  const selectedLoans = eligible.filter((l) => checked.includes(loanKey(l)));
  function openAction(
    kind: "return" | "cancel" | "warn",
    items: LibraryLoan[],
  ) {
    if (!items.length) return;
    setReason("");
    setAction({ kind, items });
  }
  function closeAction() {
    dialog.current?.close();
    setAction(null);
  }
  async function applyAction() {
    if (!action) return;
    const ids = action.items
      .filter((l) => active.some((x) => loanKey(x) === loanKey(l)))
      .map((l) => l.id);
    if (
      !ids.length ||
      ids.some((id) => !id) ||
      (action.kind === "cancel" && !reason.trim())
    )
      return;
    if (
      !(await libraryWrite("change_loan", {
        p_ids: ids,
        p_action: action.kind,
        p_reason: reason.trim() || null,
      }))
    ) {
      setMessage("Não foi possível registrar a operação.");
      return;
    }
    setMessage(
      action.kind === "return"
        ? "Devolução registrada."
        : action.kind === "warn"
          ? "Aviso de cobrança registrado."
          : "Registro cancelado.",
    );
    setChecked([]);
    closeAction();
  }
  async function addStudent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = newName.trim(),
      id = classIds.get(newClass);
    if (!name || name.length > 160 || !id) {
      setMessage("Informe nome e turma válidos.");
      return;
    }
    if ((students[newClass] || []).some((n) => sameTeacher(n, name))) {
      setMessage("Aluno já cadastrado nesta turma.");
      return;
    }
    if (
      !(await libraryWrite("create_student", { p_name: name, p_class: id }))
    ) {
      setMessage("Não foi possível cadastrar o aluno.");
      return;
    }
    setSelected(JSON.stringify([newClass, name]));
    setNewStudent(false);
    setNewName("");
    setMessage("Aluno cadastrado.");
  }
  async function removeStudent() {
    const id = selected && studentIds.get(selected);
    if (!current || !id) return;
    if (studentLoans.some((l) => loanActive(l, libraryCancellations))) {
      setMessage("Resolva os empréstimos em aberto antes de excluir o aluno.");
      return;
    }
    if (!(await ask(studentDeletion(current.name, current.className)))) return;
    if (
      !(await libraryWrite("manage_student_record", {
        p_action: "delete_student",
        p_id: id,
      }))
    ) {
      setMessage(
        "Não foi possível excluir o aluno. Confira se há empréstimos em aberto.",
      );
      return;
    }
    setSelected(null);
    setChecked([]);
    setShowLoan(false);
    setBook("");
    setMessage("Aluno excluído.");
  }
  async function addLoan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const id = selected && studentIds.get(selected);
    if (!current || !id || (!catalogId && !book.trim()) || !due || due < todayKey()) {
      setMessage("Informe o título e uma data de devolução válida.");
      return;
    }
    if (
      !(await libraryWrite(catalogId ? "create_literary_loan" : "create_loan", {
        p_student: id,
        ...(catalogId ? { p_book_id: catalogId, p_quantity: Number(quantity) } : { p_book: book.trim() }),
        p_due: due,
      }))
    ) {
      setMessage(catalogId
        ? "Não foi possível registrar o empréstimo. Confira os exemplares disponíveis."
        : "Não foi possível registrar o empréstimo. Se o título estiver no catálogo, selecione a edição cadastrada.");
      return;
    }
    setBook("");
    setCatalogId("");
    setQuantity("1");
    setDue("");
    setShowLoan(false);
    setMessage("Empréstimo registrado.");
  }
  function openLiteraryEdit(loan: LibraryLoan) {
    setMessage("");
    setShowLoan(false);
    setEditingLoan(loan);
    setCatalogId(loan.bookId ?? "");
    setQuantity(String(loan.quantity ?? 1));
    setDue(loan.dueDate.split("/").reverse().join("-"));
  }
  async function saveLiteraryEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingLoan?.id || !editingLoan.revision || !catalogId || !due) return;
    if (!await libraryWrite("edit_literary_loan", {
      p_id: editingLoan.id, p_revision: editingLoan.revision,
      p_book_id: catalogId, p_quantity: Number(quantity), p_due: due,
    })) {
      setMessage("Não foi possível editar. Confira a disponibilidade ou se outro acesso alterou o empréstimo.");
      return;
    }
    setEditingLoan(null);
    setCatalogId("");
    setQuantity("1");
    setDue("");
    setMessage("Empréstimo atualizado.");
  }
  function catalogFields() {
    return <>
      <label>Livro literário do acervo
        <select value={catalogId} required={Boolean(editingLoan)}
          onChange={event => { setCatalogId(event.target.value); setQuantity("1"); }}>
          <option value="">{editingLoan ? "Selecione o livro" : "Livro fora do acervo cadastrado"}</option>
          {catalogId && !catalogOptions.some(item => item.id === catalogId) && editingLoan &&
            <option value={catalogId}>{editingLoan.book}</option>}
          {catalogOptions.map(item => {
            const available = item.copies - (item.literary_checked_out ?? 0) +
              (editingLoan?.bookId === item.id ? editingLoan.quantity ?? 1 : 0);
            return <option key={item.id} value={item.id} disabled={available < 1}>
              {item.title} · {item.author} · {item.publisher} · {available} disponíveis
            </option>;
          })}
        </select>
      </label>
      {catalogUnavailable && <p role="alert">Não foi possível consultar o estoque do acervo.</p>}
      {catalogId && <label>Quantidade de exemplares
        <input type="number" inputMode="numeric" min={1} max={1000000} step={1} required
          value={quantity} onChange={event => setQuantity(event.target.value)}/>
      </label>}
    </>;
  }
  function loanState(l: LibraryLoan) {
    return loanCancelled(l, libraryCancellations)
      ? "Cancelado"
      : l.returnedAt
        ? "Devolvido"
        : loanOverdue(l)
          ? "Em atraso"
          : "Em aberto";
  }
  function toggle(l: LibraryLoan) {
    const key = loanKey(l);
    setChecked((old) =>
      old.includes(key) ? old.filter((x) => x !== key) : [...old, key],
    );
  }
  const loanTable = (items: LibraryLoan[], mode: string) => (
    <div className={styles.tableScroll}>
      <table className={styles.dataTable}>
        <thead>
          <tr>
            {mode !== "Empréstimos" && mode !== "Avisos" && <th>SELEÇÃO</th>}
            {mode !== "Ficha" && (
              <>
                <th>ALUNO</th>
                <th>ANO / SÉRIE</th>
                <th>TURMA</th>
              </>
            )}
            <th>LIVRO</th>
            {mode !== "Devoluções" && mode !== "Avisos" && <th>EMPRÉSTIMO</th>}
            {mode !== "Empréstimos" && <th>DEVOLUÇÃO PREVISTA</th>}
            <th>SITUAÇÃO</th>
            <th>AÇÕES</th>
          </tr>
        </thead>
        <tbody>
          {items.map((l) => (
            <tr key={loanKey(l)}>
              {mode !== "Empréstimos" && mode !== "Avisos" && (
                <td>
                  <input
                    type="checkbox"
                    aria-label={"Selecionar " + l.book}
                    disabled={!loanActive(l, libraryCancellations)}
                    checked={checked.includes(loanKey(l))}
                    onChange={() => toggle(l)}
                  />
                </td>
              )}
              {mode !== "Ficha" && (
                <>
                  <td>
                    <strong>{l.name}</strong>
                  </td>
                  <td>{l.year}</td>
                  <td>{l.className}</td>
                </>
              )}
              <td>
                <strong>{l.book}</strong>
                {l.bookId && <small>{l.quantity ?? 1} exemplar(es) do acervo literário</small>}
                {l.createdBy && <small>Registrado por: {l.createdBy}</small>}
                {(l.warnings || []).map((w, i) => (
                  <small key={i}>
                    Aviso: {new Date(w.at).toLocaleString("pt-BR")} · {w.by}
                  </small>
                ))}
              </td>
              {mode !== "Devoluções" && mode !== "Avisos" && (
                <td>{l.loanDate}</td>
              )}
              {mode !== "Empréstimos" && <td>{l.dueDate}</td>}
              <td>
                <span
                  className={
                    l.returnedAt ? styles.statusActive : styles.statusPending
                  }
                >
                  {loanState(l)}
                </span>
                {l.returnedAt && (
                  <small>
                    {new Date(l.returnedAt).toLocaleDateString("pt-BR")} ·{" "}
                    {l.returnedBy}
                  </small>
                )}
              </td>
              <td>
                {loanActive(l, libraryCancellations) && (
                  <div className={styles.editorActions}>
                    {l.bookId && (mode === "Empréstimos" || mode === "Ficha") &&
                      <button type="button" className={styles.secondaryAction} onClick={() => openLiteraryEdit(l)}>
                        Editar empréstimo
                      </button>}
                    {mode !== "Avisos" && (
                      <button
                        className={styles.tableAction}
                        onClick={() => openAction("return", [l])}
                      >
                        Registrar devolução
                      </button>
                    )}
                    {loanOverdue(l) && (
                      <button
                        className={styles.secondaryAction}
                        onClick={() => openAction("warn", [l])}
                      >
                        {l.warnings?.length
                          ? "Registrar novo aviso"
                          : "Registrar aviso"}
                      </button>
                    )}
                    {(mode === "Empréstimos" || mode === "Ficha") && (
                      <button
                        className={styles.dangerAction}
                        onClick={() => openAction("cancel", [l])}
                      >
                        Cancelar registro
                      </button>
                    )}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!items.length && (
        <div className={styles.emptyState}>
          <h3>Nenhum registro encontrado</h3>
        </div>
      )}
    </div>
  );
  return (
    <div className={styles.roleContent}>
      {editingLoan && <form className={styles.inlineEditor} aria-label="Editar empréstimo literário" onSubmit={saveLiteraryEdit}>
        <h3>Editar empréstimo literário</h3>
        <p>{editingLoan.name}</p>
        {catalogFields()}
        <label>Data prevista de devolução
          <input type="date" min={todayKey()} value={due} onChange={event => setDue(event.target.value)} required/>
        </label>
        <div className={styles.editorActions}>
          <button className={styles.primaryAction}>Salvar alterações do empréstimo</button>
          <button type="button" className={styles.secondaryAction} onClick={() => {
            setEditingLoan(null); setCatalogId(""); setQuantity("1"); setDue("");
          }}>Cancelar edição</button>
        </div>
      </form>}
      {confirmation}
      {message && (
        <div role="status" className={styles.infoStrip}>
          <span>{message}</span>
          <button className={styles.tableAction} onClick={() => setMessage("")}>
            Fechar
          </button>
        </div>
      )}
      {title === "Alunos" && current ? (
        <>
          <SectionTitle
            eyebrow="FICHA DO ALUNO"
            title={current.name}
            description={current.year + " · " + current.className}
          />
          <div className={styles.sectionActionRow}>
            <button
              className={styles.secondaryAction}
              onClick={() => {
                setSelected(null);
                setChecked([]);
                setShowLoan(false);
                setMessage("");
              }}
            >
              Voltar aos alunos
            </button>
            <button
              className={styles.primaryAction}
              onClick={() => {
                if (!showLoan) {
                  setEditingLoan(null);
                  setCatalogId("");
                  setQuantity("1");
                  const d = new Date(todayKey() + "T12:00:00");
                  d.setDate(d.getDate() + settings.loanDays);
                  setDue(
                    calendarDate(d.getFullYear(), d.getMonth(), d.getDate()),
                  );
                }
                setShowLoan((v) => !v);
              }}
            >
              Novo empréstimo
            </button>
            <button
              type="button"
              className={styles.dangerAction}
              onClick={() => void removeStudent()}
            >
              Excluir aluno
            </button>
          </div>
          {showLoan && (
            <form className={styles.inlineEditor} onSubmit={addLoan}>
              {catalogFields()}
              {!catalogId && <label>
                Título do livro
                <input
                  value={book}
                  onChange={(e) => setBook(e.target.value)}
                  required
                  maxLength={200}
                />
              </label>}
              <label>
                Data prevista de devolução
                <input
                  type="date"
                  min={todayKey()}
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                  required
                />
              </label>
              <button className={styles.primaryAction}>
                Registrar empréstimo
              </button>
            </form>
          )}
          <section className={styles.panel}>
            <div className={styles.tableHeading}>
              <strong>Histórico de empréstimos</strong>
              <button
                className={styles.primaryAction}
                disabled={!selectedLoans.length}
                onClick={() => openAction("return", selectedLoans)}
              >
                Devolver selecionados ({selectedLoans.length})
              </button>
            </div>
            {loanTable(studentLoans, "Ficha")}
          </section>
        </>
      ) : (
        <>
          <SectionTitle
            eyebrow="GESTÃO DA BIBLIOTECA"
            title={title}
            description={
              title === "Alunos"
                ? "Consulte a ficha individual."
                : title === "Avisos"
                  ? "Registre os avisos de cobrança de livros atrasados."
                  : "Acompanhe os empréstimos em aberto."
            }
          />
          {title === "Alunos" && (
            <>
              <div className={styles.sectionActionRow}>
                <button
                  className={styles.primaryAction}
                  onClick={() => setNewStudent((v) => !v)}
                >
                  {newStudent ? "Fechar cadastro" : "Cadastrar aluno"}
                </button>
              </div>
              {newStudent && (
                <form className={styles.inlineEditor} onSubmit={addStudent}>
                  <label>
                    Nome completo
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                      maxLength={160}
                    />
                  </label>
                  <label>
                    Turma
                    <select
                      value={newClass}
                      onChange={(e) => setNewClass(e.target.value)}
                      required
                    >
                      <option value="">Selecione a turma</option>
                      {Object.entries(schoolClasses).flatMap(([g, cs]) =>
                        cs.map((c) => (
                          <option key={c} value={c}>
                            {g} · {c}
                          </option>
                        )),
                      )}
                    </select>
                  </label>
                  <button className={styles.primaryAction}>Salvar aluno</button>
                </form>
              )}
            </>
          )}
          <div className={styles.filterRow}>
            <div className={styles.searchBox}>
              <Icon name="users" size={16} />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setChecked([]);
                }}
                placeholder="Pesquisar aluno ou livro"
              />
            </div>
            <select
              className={styles.inlineSelect}
              value={grade}
              onChange={(e) => {
                setGrade(e.target.value);
                setClassName("Todas as turmas");
                setChecked([]);
              }}
            >
              <option>Todos os anos</option>
              {Object.keys(schoolClasses).map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <select
              className={styles.inlineSelect}
              value={className}
              onChange={(e) => {
                setClassName(e.target.value);
                setChecked([]);
              }}
            >
              <option>Todas as turmas</option>
              {(grade === "Todos os anos"
                ? Object.values(schoolClasses).flat()
                : schoolClasses[grade] || []
              ).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <section className={styles.panel}>
            {title === "Alunos" ? (
              <div className={styles.tableScroll}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>ALUNO</th>
                      <th>ANO / SÉRIE</th>
                      <th>TURMA</th>
                      <th>FICHA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {directory.filter(matches).map((r) => (
                      <tr key={JSON.stringify([r.className, r.name])}>
                        <td>{r.name}</td>
                        <td>{r.year}</td>
                        <td>{r.className}</td>
                        <td>
                          <button
                            className={styles.tableAction}
                            onClick={() => {
                              setSelected(
                                JSON.stringify([r.className, r.name]),
                              );
                              setChecked([]);
                              setMessage("");
                            }}
                          >
                            Abrir ficha
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!directory.filter(matches).length && (
                  <div className={styles.emptyState}>
                    <h3>Nenhum aluno encontrado</h3>
                  </div>
                )}
              </div>
            ) : (
              <>
                {title === "Devoluções" && (
                  <div className={styles.tableHeading}>
                    <strong>Devoluções pendentes</strong>
                    <button
                      className={styles.primaryAction}
                      disabled={!selectedLoans.length}
                      onClick={() => openAction("return", selectedLoans)}
                    >
                      Devolver selecionados ({selectedLoans.length})
                    </button>
                  </div>
                )}
                {loanTable(rows, title)}
              </>
            )}
          </section>
        </>
      )}
      <dialog
        ref={dialog}
        className={styles.cancelDialog}
        onClose={() => setAction(null)}
        aria-labelledby="library-action-title"
      >
        {action && (
          <div className={styles.cancelDialogBody}>
            <h2 id="library-action-title">
              {action.kind === "return"
                ? "Confirmar devolução?"
                : action.kind === "warn"
                  ? "Registrar aviso de cobrança?"
                  : "Cancelar registro?"}
            </h2>
            <p>
              {action.kind === "warn"
                ? "Confirme somente se o aluno já foi avisado. Nenhuma mensagem será enviada automaticamente."
                : action.kind === "cancel"
                  ? "O cancelamento corrige um registro indevido e não equivale à devolução."
                  : "Confirme o recebimento dos livros selecionados."}
            </p>
            <div className={styles.cancelDialogDetails}>
              {action.items.map((l) => (
                <div key={loanKey(l)}>
                  <strong>{l.book}</strong>
                  <small>
                    {l.name} · {l.className}
                  </small>
                </div>
              ))}
            </div>
            {action.kind === "cancel" && (
              <label>
                Justificativa obrigatória
                <textarea
                  style={{
                    display: "block",
                    width: "100%",
                    minHeight: 90,
                    padding: 10,
                    border: "1px solid #a1a1aa",
                    borderRadius: 8,
                  }}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                />
              </label>
            )}
            <div className={styles.cancelDialogActions}>
              <button
                autoFocus
                className={styles.secondaryAction}
                onClick={closeAction}
              >
                Voltar
              </button>
              <button
                className={styles.primaryAction}
                disabled={action.kind === "cancel" && !reason.trim()}
                onClick={applyAction}
              >
                {action.kind === "return"
                  ? "Registrar devolução"
                  : action.kind === "warn"
                    ? "Registrar aviso"
                    : "Cancelar lançamento"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

function LibrarianHistory(reservation: ReservationProps) {
  const [tab, setTab] = useState<"reservations" | "loans" | "returned">(
    "reservations",
  );
  const returned = reservation.loans
    .filter(
      (l) =>
        l.returnedAt && !loanCancelled(l, reservation.libraryCancellations),
    )
    .sort((a, b) => (b.returnedAt || "").localeCompare(a.returnedAt || ""));
  const items = reservation.libraryCancellations.filter((c) =>
    sameTeacher(c.by, reservation.username),
  );
  const bookings = reservation.bookings.filter(
    (b) =>
      b.status === "Cancelada" &&
      b.cancelledBy?.role === "librarian" &&
      sameTeacher(b.cancelledBy.name, reservation.username),
  );
  return (
    <div className={styles.roleContent}>
      <SectionTitle
        eyebrow="HISTÓRICO"
        title="Histórico"
        description="Consulte seus cancelamentos e as devoluções registradas pela biblioteca."
      />
      <div
        className={styles.historyTabs}
        role="group"
        aria-label="Tipo de histórico"
      >
        <button
          type="button"
          aria-pressed={tab === "reservations"}
          onClick={() => setTab("reservations")}
        >
          Reservas canceladas ({bookings.length})
        </button>
        <button
          type="button"
          aria-pressed={tab === "loans"}
          onClick={() => setTab("loans")}
        >
          Empréstimos cancelados ({items.length})
        </button>
        <button
          type="button"
          aria-pressed={tab === "returned"}
          onClick={() => setTab("returned")}
        >
          Empréstimos registrados ({returned.length})
        </button>
      </div>
      {tab === "reservations" ? (
        <BookingTable
          items={bookings}
          onStatus={reservation.onStatus}
          delegate
          history
        />
      ) : tab === "returned" ? (
        <div className={styles.panel}>
          <div className={styles.tableHeading}>
            <strong>Livros devolvidos</strong>
          </div>
          {returned.length === 0 ? (
            <div className={styles.emptyState}>
              <h3>Nenhum livro devolvido</h3>
            </div>
          ) : (
            <div className={styles.tableScroll}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>ALUNO</th>
                    <th>TURMA</th>
                    <th>LIVRO</th>
                    <th>EMPRÉSTIMO</th>
                    <th>DEVOLUÇÃO</th>
                    <th>RESPONSÁVEL</th>
                  </tr>
                </thead>
                <tbody>
                  {returned.map((l) => (
                    <tr key={loanKey(l)}>
                      <td>
                        <strong>{l.name}</strong>
                      </td>
                      <td>{l.className}</td>
                      <td>{l.book}</td>
                      <td>{l.loanDate}</td>
                      <td>
                        {new Date(l.returnedAt!).toLocaleString("pt-BR", {
                          timeZone: "America/Sao_Paulo",
                        })}
                        <small>Devolvido</small>
                      </td>
                      <td>{l.returnedBy || "Não registrado"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className={styles.panel}>
          {items.length === 0 ? (
            <div className={styles.emptyState}>
              <h3>Nenhum empréstimo cancelado</h3>
            </div>
          ) : (
            <div className={styles.tableScroll}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>ALUNO</th>
                    <th>LIVRO</th>
                    <th>EMPRÉSTIMO</th>
                    <th>CANCELADO EM</th>
                    <th>RESPONSÁVEL</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{c.book}</td>
                      <td>{c.loanDate}</td>
                      <td>{new Date(c.at).toLocaleString("pt-BR")}</td>
                      <td>
                        {c.by}
                        {c.reason && <small>Justificativa: {c.reason}</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const gradeOrder = [
  "6º ano",
  "7º ano",
  "8º ano",
  "9º ano",
  "1º ano",
  "2º ano",
  "3º ano",
];
const studentKey = (className: string, name: string) =>
  JSON.stringify([className, name]);
function nextClass(grade: string, className: string) {
  const next = gradeOrder[gradeOrder.indexOf(grade) + 1];
  return next
    ? next.replace(" ano", "") + className.slice(className.indexOf(" "))
    : "__graduate";
}
function YearReview({
  classes,
  students,
  loans,
  libraryCancellations,
  schoolYear,
  yearHistory,
  onYearClose,
}: ReservationProps) {
  const directory = studentDirectory(classes, students);
  const [choices, setChoices] = useState<Record<string, string>>({}),
    [reviewed, setReviewed] = useState(false),
    [confirmation, setConfirmation] = useState(""),
    [message, setMessage] = useState("");
  const destinations = Object.fromEntries(
    directory.map((d) => [
      studentKey(d.className, d.name),
      choices[studentKey(d.className, d.name)] ??
        nextClass(d.grade, d.className),
    ]),
  );
  const count = (kind: string) =>
    directory.filter((d) =>
      kind === "graduated"
        ? destinations[studentKey(d.className, d.name)] === "__graduate"
        : kind === "retained"
          ? destinations[studentKey(d.className, d.name)] === d.className
          : destinations[studentKey(d.className, d.name)] !== "__graduate" &&
            destinations[studentKey(d.className, d.name)] !== d.className,
    ).length;
  const pending = directory.filter(
    (d) =>
      destinations[studentKey(d.className, d.name)] === "__graduate" &&
      loans.some(
        (l) =>
          l.name === d.name &&
          l.className === d.className &&
          loanActive(l, libraryCancellations),
      ),
  );
  return (
    <div className={styles.roleContent}>
      <SectionTitle
        eyebrow="ORGANIZAÇÃO ESCOLAR"
        title={"Ano letivo " + schoolYear}
        description="Revise a promoção de cada aluno antes de iniciar o próximo ano."
      />
      <div className={styles.reservationSummary}>
        <div>
          <small>AVANÇAM</small>
          <strong>{count("promoted")}</strong>
        </div>
        <div>
          <small>PERMANECEM</small>
          <strong>{count("retained")}</strong>
        </div>
        <div>
          <small>FORMANDOS</small>
          <strong>{count("graduated")}</strong>
        </div>
      </div>
      <section className={styles.panel}>
        <div className={styles.tableHeading}>
          <strong>Revisão individual</strong>
        </div>
        <div className={styles.tableScroll}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>ALUNO</th>
                <th>TURMA ATUAL</th>
                <th>DESTINO</th>
                <th>PENDÊNCIA</th>
              </tr>
            </thead>
            <tbody>
              {directory.map((d) => {
                const key = studentKey(d.className, d.name),
                  next = nextClass(d.grade, d.className),
                  nextGrade = gradeOrder[gradeOrder.indexOf(d.grade) + 1];
                return (
                  <tr key={key}>
                    <td>{d.name}</td>
                    <td>{d.className}</td>
                    <td>
                      <select
                        className={styles.inlineSelect}
                        aria-label={"Destino de " + d.name}
                        value={destinations[key]}
                        onChange={(e) => {
                          setChoices((old) => ({
                            ...old,
                            [key]: e.target.value,
                          }));
                          setReviewed(false);
                          setConfirmation("");
                        }}
                      >
                        <option value={d.className}>
                          Permanece · {d.className}
                        </option>
                        {next === "__graduate" ? (
                          <option value={next}>
                            Formado · excluir cadastro
                          </option>
                        ) : (
                          [
                            ...new Set([next, ...(classes[nextGrade] || [])]),
                          ].map((c) => (
                            <option key={c} value={c}>
                              Avança · {c}
                            </option>
                          ))
                        )}
                      </select>
                    </td>
                    <td>
                      {pending.some(
                        (p) => studentKey(p.className, p.name) === key,
                      )
                        ? "Livro pendente"
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className={styles.panel}>
        <h2>Confirmar encerramento</h2>
        <p>
          Os formandos terão cadastro e registros vinculados excluídos. Os
          demais manterão seu histórico. Turmas de destino ausentes serão
          criadas.
        </p>
        <form
          className={styles.inlineEditor}
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              !reviewed ||
              confirmation !== String(schoolYear) ||
              pending.length
            )
              return;
            const error = await onYearClose(schoolYear, destinations);
            setMessage(error || "Ano letivo encerrado com sucesso.");
            if (!error) {
              setReviewed(false);
              setConfirmation("");
              setChoices({});
            }
          }}
        >
          <label className={styles.checkSetting}>
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
            />{" "}
            Revisei todos os alunos, inclusive reprovados.
          </label>
          <label>
            Digite o ano {schoolYear} para confirmar
            <input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </label>
          {pending.length > 0 && (
            <p role="alert">
              Resolva os empréstimos pendentes dos formandos antes de encerrar.
            </p>
          )}
          <button
            className={styles.primaryAction}
            disabled={
              !reviewed ||
              confirmation !== String(schoolYear) ||
              pending.length > 0 ||
              !directory.length
            }
          >
            Encerrar ano letivo
          </button>
          {message && <p role="status">{message}</p>}
        </form>
      </section>
      <section className={styles.panel}>
        <h2>Encerramentos anteriores</h2>
        {yearHistory.length ? (
          yearHistory.map((h) => (
            <p key={h.year}>
              {h.year} · {h.promoted} promovidos · {h.retained} permaneceram ·{" "}
              {h.graduated} formandos · {h.by} ·{" "}
              {new Date(h.at).toLocaleString("pt-BR")}
            </p>
          ))
        ) : (
          <p>Nenhum encerramento registrado.</p>
        )}
      </section>
    </div>
  );
}

function ActiveRoleContent({
  role,
  menu,
  setActiveMenu,
  ...reservation
}: ReservationProps & {
  role: RoleKey;
  menu: string;
  setActiveMenu: (menu: string) => void;
}) {
  if (menu === "Histórico") {
    if (role === "librarian") return <LibrarianHistory {...reservation} />;
    const items = reservation.bookings.filter(
      (b) =>
        (b.status === "Cancelada" || b.status === "Recusada") &&
        (role === "admin"
          ? b.cancelledBy?.role === "admin" || !b.cancelledBy
          : sameTeacher(b.teacher, reservation.username)),
    );
    return (
      <div className={styles.roleContent}>
        <SectionTitle
          eyebrow="AGENDA ESCOLAR"
          title="Histórico"
          description={
            role === "admin"
              ? "Cancelamentos e recusas da direção."
              : "Suas reservas canceladas ou recusadas."
          }
        />
        <BookingTable
          items={items}
          onStatus={reservation.onStatus}
          admin={role === "admin"}
          history
        />
      </div>
    );
  }
  if (role === "admin") {
    if (menu === "Horários dos professores" && reservation.authToken) {
      return (
        <div className={styles.roleContent}>
          <SectionTitle
            eyebrow="AGENDA"
            title="Horários dos professores"
            description="Consulte e edite a grade que se repete toda semana."
          />
          <TeacherWeeklySchedule
            access={reservation.authToken}
            request={reservation.request}
            teachers={reservation.users.filter(
              (user) => user.role === "Professor" && user.status === "Ativo",
            )}
            saturday={reservation.settings.saturday}
          />
        </div>
      );
    }
    if (menu === "Visão geral")
      return <AdminOverview {...reservation} setActiveMenu={setActiveMenu} />;
    if (menu === "Usuários") return <AdminUsers {...reservation} />;
    if (menu === "Turmas") return <AdminClasses {...reservation} />;
    if (menu === "Ano letivo") return <YearReview {...reservation} />;
    if (menu === "Espaços") return <AdminSpaces {...reservation} />;
    if (menu === "Reservas") return <AdminReservations {...reservation} />;
    if (menu === "Biblioteca") return <AdminLibrary {...reservation} />;
    return <AdminSettings {...reservation} />;
  }
  if (role === "teacher") {
    if (menu === "Visão geral")
      return <TeacherOverview {...reservation} setActiveMenu={setActiveMenu} />;
    if (menu === "Disponibilidade")
      return <TeacherAvailability {...reservation} />;
    return (
      <TeacherReservations
        {...reservation}
        title={menu}
        setActiveMenu={setActiveMenu}
      />
    );
  }
  if (menu === "Reservas")
    return <AdminReservations {...reservation} delegate />;
  if (menu === "Visão geral")
    return <LibrarianOverview {...reservation} setActiveMenu={setActiveMenu} />;
  if (reservation.authToken && (menu === "Livros Didáticos" || menu === "Livros Literários")) {
    return (
      <div className={styles.roleContent}>
        <LibraryCatalog
          key={menu}
          category={menu === "Livros Didáticos" ? "textbook" : "literature"}
          access={reservation.authToken}
          request={reservation.request}
          stockVersion={menu === "Livros Literários" ? reservation.stockVersion : 0}
        />
      </div>
    );
  }
  return <LibrarianSection key={menu} {...reservation} title={menu} />;
}

export default function Home() {
  const [selectedRole, setSelectedRole] = useState<RoleKey | null>(null);
  const [directionTitle, setDirectionTitle] = useState("Diretor");
  const [mfaFactors, setMfaFactors] = useState<VerifiedFactors[]>([]);
  const [mfaLogin, setMfaLogin] = useState<{
    menu: string;
    recordAccess: boolean;
  } | null>(null);
  const [mfaEnrollment, setMfaEnrollment] = useState<{
    id: string;
    qr: string;
    secret: string;
  } | null>(null);
  const [mfaFactorId, setMfaFactorId] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [rememberDevice, setRememberDevice] = useState(false);
  const rememberedSession = useRef(false);
  const [mfaError, setMfaError] = useState("");

  const [activeMenu, setActiveMenu] = useState("Visão geral");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const mobileNavButton = useRef<HTMLButtonElement>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(""),
    [expires, setExpires] = useState(0),
    [changeRequired, setChangeRequired] = useState(false),
    [newPassword, setNewPassword] = useState(""),
    [confirmPassword, setConfirmPassword] = useState(""),
    [authError, setAuthError] = useState(""),
    [busy, setBusy] = useState(false);
  const authUrl = "https://edzngzgqpchvdltwwgaa.supabase.co";
  const apiKey = "sb_publishable_fRVr2drUir3mHUpB4VbFNw_t2T2wloj";
  const [isDemoLoggedIn, setIsDemoLoggedIn] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [accessEvents, setAccessEvents] = useState<AccessEvent[]>([]);
  const [settings, setSettings] = useState(defaultSettings);
  const [schoolYear, setSchoolYear] = useState(2026),
    [yearHistory, setYearHistory] = useState<YearClosure[]>([]);
  const [loans, setLoans] = useState(initialLoans);
  const [users, setUsers] = useState(initialStaff),
    [classes, setClasses] = useState(initialClasses),
    [students, setStudents] = useState(initialStudents),
    [spaces, setSpaces] = useState(initialSpaces);
  type Notice = { id: string; text: string; read: boolean; createdAt: string };
  const [notices, setNotices] = useState<Notice[]>([]);
  const [libraryCancellations, setLibraryCancellations] = useState<
    LibraryCancellation[]
  >([]);
  function cancelLibraryLoan(item: LibraryCancellation) {
    if (selectedRole !== "librarian") return;
    setLibraryCancellations((old) =>
      old.some((c) =>
        item.loanId
          ? c.loanId === item.loanId
          : c.name === item.name &&
            c.book === item.book &&
            c.loanDate === item.loanDate,
      )
        ? old
        : [item, ...old],
    );
    setFeedback("Registro de empréstimo cancelado.");
  }
  const [showNotices, setShowNotices] = useState(false);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);
  const myNotices = notices;
  const unread = myNotices.filter((n) => !n.read).length;
  const closingYear = useRef(false);
  async function closeSchoolYear(
    year: number,
    destinations: Record<string, string>,
  ): Promise<string | null> {
    if (
      !token ||
      selectedRole !== "admin" ||
      year !== schoolYear ||
      closingYear.current
    )
      return "Encerramento indisponível.";
    const review: Record<string, object> = {};
    for (const item of studentDirectory(classes, students)) {
      const key = studentKey(item.className, item.name);
      const id = studentIds.current.get(key),
        from = classIds.current.get(item.className),
        target = destinations[key];
      if (!id || !from || !target)
        return "Revise os cadastros e os destinos de todos os alunos.";
      if (target === "__graduate") review[id] = { action: "graduate", from };
      else if (target === item.className)
        review[id] = { action: "retain", from };
      else
        review[id] = {
          action: "promote",
          from,
          target: classIds.current.get(target),
          label: target.slice(target.indexOf(" ") + 1),
        };
    }
    closingYear.current = true;
    try {
      await rpc(token, "close_school_year", { p_year: year, p_review: review });
      await Promise.all([
        refreshSchedule(token),
        loadLibrary(token),
        loadAdminHistory(token),
      ]).catch(() => {
        if (activeSession.current === token)
          setFeedback(
            "Ano encerrado. Entre novamente para atualizar o painel.",
          );
      });
      return null;
    } catch {
      return "Não foi possível encerrar o ano letivo. Atualize os dados e revise as pendências.";
    } finally {
      closingYear.current = false;
    }
  }
  const [profileId, setProfileId] = useState("");
  const reservationWrite = useRef(false);
  const activeSession = useRef("");
  const restoreStarted = useRef(false);
  const [restoringSession, setRestoringSession] = useState(true);
  const [restoreError, setRestoreError] = useState(false);
  const [scheduleError, setScheduleError] = useState("");
  const reservationStatuses = {
    pending: "Pendente",
    confirmed: "Confirmada",
    refused: "Recusada",
    cancelled: "Cancelada",
    used: "Utilizada",
    unused: "Não utilizada",
  } as const;
  async function rpc(access: string, name: string, args: object) {
    return authRequest("/rest/v1/rpc/" + name, "POST", access, args);
  }
  const scheduleLoadVersion = useRef(0);
  async function loadSchedule(
    access: string,
    profile: { id: string; name: string },
  ) {
    const version = ++scheduleLoadVersion.current;
    type Slot = { id: number; starts: string; ends: string; enabled: boolean };
    type Space = {
      id: string;
      name: string;
      active: boolean;
      space_type: string;
      capacity: string;
    };
    type Row = {
      id: string;
      space_id: string;
      teacher_id: string;
      day: string;
      slot_id: number;
      status: keyof typeof reservationStatuses;
      purpose: string;
      reason: string | null;
      closed_at: string | null;
    };
    type Calendar = Pick<
      Row,
      "id" | "space_id" | "day" | "slot_id" | "status"
    > & { teacher_name: string };
    const from = new Date(todayKey() + "T12:00:00");
    from.setDate(from.getDate() - 7);
    const until = new Date(from);
    until.setDate(until.getDate() + 62);
    const [rooms, slots, rows, calendar, config, people, closingActors]: [
      Space[],
      Slot[],
      Row[],
      Calendar[],
      {
        opens: string;
        closes: string;
        saturday: boolean;
        loan_days: number;
        school_year: number;
      }[],
      { id: string; name: string; role: string; active: boolean }[],
      { reservation_id: string; actor_name: string; actor_role: string }[],
    ] = await Promise.all([
      authRequest(
        "/rest/v1/spaces?select=id,name,active,space_type,capacity&order=name",
        "GET",
        access,
      ),
      authRequest(
        "/rest/v1/school_slots?select=id,starts,ends,enabled&order=id",
        "GET",
        access,
      ),
      authRequest(
        "/rest/v1/reservations?select=id,space_id,teacher_id,day,slot_id,status,purpose,reason,closed_at",
        "GET",
        access,
      ),
      rpc(access, "reservation_calendar", {
        p_start: from.toISOString().slice(0, 10),
        p_end: until.toISOString().slice(0, 10),
      }),
      authRequest(
        "/rest/v1/school_settings?select=opens,closes,saturday,loan_days,school_year",
        "GET",
        access,
      ),
      authRequest(
        "/rest/v1/staff_profiles?select=id,name,role,active",
        "GET",
        access,
      ),
      rpc(access, "reservation_closing_actors", {}),
    ]);
    if (
      activeSession.current !== access ||
      version !== scheduleLoadVersion.current
    )
      return;
    const times = new Map(
      slots.map((slot) => [
        slot.id,
        slot.starts.slice(0, 5) + "–" + slot.ends.slice(0, 5),
      ]),
    );
    const occupied = new Map(calendar.map((r) => [r.id, r]));
    const own = new Set(rows.map((r) => r.id));
    const actors = new Map(
      closingActors.map(({ reservation_id, actor_name, actor_role }) => {
        const role: RoleKey =
          actor_role === "teacher"
            ? "teacher"
            : actor_role === "librarian"
              ? "librarian"
              : "admin";
        const title = actor_role === "deputy" ? "Vice-direção" : undefined;
        return [reservation_id, { name: actor_name, role, title }] as const;
      }),
    );
    const format = (r: Calendar, purpose: string): Booking => ({
      id: r.id,
      date: r.day,
      time: times.get(r.slot_id) || "",
      space: rooms.find((x) => x.id === r.space_id)?.name || "Espaço",
      teacher: r.teacher_name,
      purpose,
      status: reservationStatuses[r.status],
    });
    setBookings([
      ...rows.map((r) => ({
        ...format(
          {
            ...r,
            teacher_name:
              occupied.get(r.id)?.teacher_name ||
              people.find((p) => p.id === r.teacher_id)?.name ||
              (r.teacher_id === profile.id ? profile.name : "Professor"),
          },
          r.purpose,
        ),
        cancellationReason: r.reason ?? undefined,
        rejectionReason: r.reason ?? undefined,
        cancelledBy: actors.get(r.id),
        closedAt: r.closed_at ?? undefined,
      })),
      ...calendar
        .filter((r) => !own.has(r.id))
        .map((r) => ({ ...format(r, ""), calendarOnly: true })),
    ]);
    setSpaces(
      rooms
        .filter((r) => r.active)
        .map((r) => ({
          id: r.id,
          name: r.name,
          type: r.space_type,
          capacity: r.capacity,
        })),
    );
    setUsers(
      people
        .filter((p) => p.active)
        .map((p) => ({
          id: p.id,
          name: p.name,
          role:
            p.role === "teacher"
              ? "Professor"
              : p.role === "librarian"
                ? "Bibliotecário"
                : "Direção",
          status: "Ativo",
          access: "Conta individual",
        })),
    );
    const school = config[0];
    if (school?.school_year) setSchoolYear(school.school_year);
    if (school)
      setSettings({
        slots: slots.filter((x) => x.enabled).map((x) => times.get(x.id)!),
        opens: school.opens.slice(0, 5),
        closes: school.closes.slice(0, 5),
        saturday: school.saturday,
        loanDays: school.loan_days,
      });
    slotIds.current = new Map(slots.map((x) => [times.get(x.id)!, x.id]));
    setScheduleError("");
  }
  const slotIds = useRef(new Map<string, number>());
  const classIds = useRef(new Map<string, string>());
  const studentIds = useRef(new Map<string, string>());
  const libraryBusy = useRef(false);
  const [stockVersion, setStockVersion] = useState(0);
  const libraryLoadVersion = useRef(0);
  async function loadLibrary(access: string) {
    const version = ++libraryLoadVersion.current;
    type ClassRow = { id: string; grade: number; label: string };
    type StudentRow = { id: string; class_id: string; name: string };
    type LoanRow = {
      id: string;
      student_id: string;
      book: string;
      book_id?: string | null;
      quantity?: number;
      revision?: number;
      borrowed_at: string;
      due_date: string;
      created_by: string;
      returned_at: string | null;
      returned_by: string | null;
      cancelled_at: string | null;
      cancelled_by: string | null;
      reason: string | null;
    };
    type WarningRow = { loan_id: string; actor_id: string; created_at: string };
    const [rooms, pupils, records, warnings, profiles]: [
      ClassRow[],
      StudentRow[],
      LoanRow[],
      WarningRow[],
      { id: string; name: string }[],
    ] = await Promise.all([
      authRequest(
        "/rest/v1/classes?select=id,grade,label&order=grade,label",
        "GET",
        access,
      ),
      authRequest(
        "/rest/v1/students?select=id,class_id,name&order=name",
        "GET",
        access,
      ),
      authRequest("/rest/v1/loans?select=*&order=borrowed_at", "GET", access),
      authRequest(
        "/rest/v1/loan_warnings?select=loan_id,actor_id,created_at",
        "GET",
        access,
      ),
      authRequest("/rest/v1/staff_profiles?select=id,name", "GET", access),
    ]);
    if (
      activeSession.current !== access ||
      version !== libraryLoadVersion.current
    )
      return;
    const roomById = new Map(rooms.map((r) => [r.id, r]));
    const classLabel = (r: ClassRow) =>
      r.label.startsWith(gradeOrder[r.grade - 6].split(" ")[0])
        ? r.label
        : gradeOrder[r.grade - 6].split(" ")[0] + " " + r.label;
    const groups: ClassMap = {},
      names: ClassMap = {};
    classIds.current = new Map(rooms.map((r) => [classLabel(r), r.id]));
    for (const room of rooms)
      (groups[gradeOrder[room.grade - 6]] ??= []).push(classLabel(room));
    studentIds.current = new Map();
    const studentById = new Map<
      string,
      { name: string; className: string; grade: string; year: string }
    >();
    for (const pupil of pupils) {
      const room = roomById.get(pupil.class_id);
      if (!room) continue;
      const className = classLabel(room),
        grade = gradeOrder[room.grade - 6];
      (names[className] ??= []).push(pupil.name);
      const key = JSON.stringify([className, pupil.name]);
      studentIds.current.set(key, studentIds.current.has(key) ? "" : pupil.id);
      studentById.set(pupil.id, {
        name: pupil.name,
        className,
        grade,
        year:
          grade +
          (room.grade < 10 ? " do Ensino Fundamental" : " do Ensino Médio"),
      });
    }
    const staff = new Map(profiles.map((p) => [p.id, p.name]));
    const actorName = (id: string | null) =>
      id ? staff.get(id) || "Equipe escolar" : undefined;
    const cancellations: LibraryCancellation[] = [];
    const loadedLoans = records.flatMap((r) => {
      const pupil = studentById.get(r.student_id);
      if (!pupil) return [];
      const loanDate = new Date(r.borrowed_at).toLocaleDateString("pt-BR", {
        timeZone: "America/Sao_Paulo",
      });
      if (r.cancelled_at)
        cancellations.push({
          id: r.id,
          loanId: r.id,
          name: pupil.name,
          book: r.book,
          loanDate,
          at: r.cancelled_at,
          by: actorName(r.cancelled_by) || "Equipe escolar",
          reason: r.reason ?? undefined,
        });
      return [
        {
          ...pupil,
          id: r.id,
          book: r.book,
          bookId: r.book_id ?? undefined,
          quantity: r.quantity ?? 1,
          revision: r.revision,
          loanDate,
          dueDate: displayDate(r.due_date),
          createdBy: actorName(r.created_by),
          createdAt: r.borrowed_at,
          returnedAt: r.returned_at ?? undefined,
          returnedBy: actorName(r.returned_by),
          warnings: warnings
            .filter((w) => w.loan_id === r.id)
            .map((w) => ({
              at: w.created_at,
              by: actorName(w.actor_id) || "Equipe escolar",
            })),
        },
      ];
    });
    setClasses(groups);
    setStudents(names);
    setLoans(loadedLoans);
    setLibraryCancellations(cancellations);
  }
  async function libraryWrite(operation: string, args: object) {
    if (!token || libraryBusy.current) return false;
    libraryBusy.current = true;
    try {
      await rpc(token, operation, args);
      if (operation === "create_loan" || operation === "create_literary_loan" ||
          operation === "edit_literary_loan" || operation === "change_loan")
        setStockVersion(value => value + 1);
      try {
        await loadLibrary(token);
      } catch {
        if (activeSession.current === token)
          setFeedback(
            "Operação registrada. Recarregue a página para atualizar a biblioteca.",
          );
      }
      return activeSession.current === token;
    } catch {
      return false;
    } finally {
      libraryBusy.current = false;
    }
  }
  useEffect(() => {
    if (!token || selectedRole !== "librarian" || !isDemoLoggedIn) return;
    let connected = false;
    let stopped = false;
    let queued: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      if (stopped || activeSession.current !== token) return;
      setStockVersion(value => value + 1);
      if (!libraryBusy.current) void loadLibrary(token).catch(() => {});
    };
    const scheduleSync = () => {
      if (queued) clearTimeout(queued);
      queued = setTimeout(sync, 120);
    };
    const fallback = setInterval(() => {
      if (!connected && document.visibilityState === "visible") sync();
    }, 5000);
    window.addEventListener("focus", sync);
    const client = token.split(".").length === 3
      ? new RealtimeClient(authUrl.replace(/^http/, "ws") + "/realtime/v1", {params: {apikey: apiKey}})
      : null;
    if (client) {
      void client.setAuth(token).then(() => {
        if (stopped) return;
        client.channel("library-catalog-stock")
          .on("postgres_changes", {event: "*", schema: "public", table: "library_books", filter: "category=eq.literature"}, scheduleSync)
          .on("postgres_changes", {event: "*", schema: "public", table: "loans"}, scheduleSync)
          .subscribe(status => {
            connected = status === "SUBSCRIBED";
            if (connected) scheduleSync();
          });
      }).catch(() => {});
    }
    return () => {
      stopped = true;
      clearInterval(fallback);
      if (queued) clearTimeout(queued);
      window.removeEventListener("focus", sync);
      if (client) {
        void client.removeAllChannels();
        client.disconnect();
      }
    };
  }, [token, selectedRole, isDemoLoggedIn]);

  const structureBusy = useRef(false);
  async function structureWrite(action: string, args: object) {
    if (!token || selectedRole !== "admin" || structureBusy.current)
      return false;
    structureBusy.current = true;
    try {
      await rpc(token, "manage_school_structure", {
        p_action: action,
        ...args,
      });
      if (action.endsWith("_space")) await refreshSchedule(token);
      else
        try {
          await loadLibrary(token);
        } catch {
          if (activeSession.current === token)
            setFeedback(
              "Alteração salva. Entre novamente para atualizar as turmas.",
            );
        }
      return activeSession.current === token;
    } catch {
      return false;
    } finally {
      structureBusy.current = false;
    }
  }
  const savingSettings = useRef(false);
  async function saveSchoolSettings(value: SchoolSettings) {
    if (!token || savingSettings.current) return false;
    const slots = value.slots.map((time) => slotIds.current.get(time));
    if (slots.some((id) => id === undefined)) return false;
    savingSettings.current = true;
    try {
      await rpc(token, "save_school_settings", {
        p_opens: value.opens,
        p_closes: value.closes,
        p_saturday: value.saturday,
        p_loan_days: value.loanDays,
        p_slots: slots,
      });
      await refreshSchedule(token);
      return activeSession.current === token;
    } catch {
      return false;
    } finally {
      savingSettings.current = false;
    }
  }
  const noticeLoadVersion = useRef(0);
  async function loadNotices(access: string, id: string) {
    const version = ++noticeLoadVersion.current;
    const rows: {
      id: string;
      message: string;
      read_at: string | null;
      created_at: string;
    }[] = await authRequest(
      "/rest/v1/notifications?select=id,message,read_at,created_at&recipient_id=eq." +
        encodeURIComponent(id) +
        "&order=created_at.desc&limit=100",
      "GET",
      access,
    );
    if (
      activeSession.current === access &&
      version === noticeLoadVersion.current
    )
      setNotices(
        rows.map((row) => ({
          id: row.id,
          text: row.message,
          read: row.read_at !== null,
          createdAt: row.created_at,
        })),
      );
  }
  async function markNoticesRead() {
    if (!token || !unread) return;
    try {
      await rpc(token, "mark_school_notices_read", {
        p_ids: myNotices.filter((n) => !n.read).map((n) => n.id),
      });
      await loadNotices(token, profileId);
    } catch {
      if (activeSession.current === token)
        setFeedback("Não foi possível atualizar as notificações.");
    }
  }
  const historyLoadVersion = useRef(0);
  async function loadAdminHistory(access: string) {
    const version = ++historyLoadVersion.current;
    const [counts, closures]: [
      AccessEvent[],
      {
        school_year: number;
        created_at: string;
        promoted: number;
        retained: number;
        graduated: number;
        actor: { name: string } | null;
      }[],
    ] = await Promise.all([
      rpc(access, "school_hourly_access_counts", {}),
      authRequest(
        "/rest/v1/year_closures?select=school_year,created_at,promoted,retained,graduated,actor:staff_profiles(name)&order=school_year.desc",
        "GET",
        access,
      ),
    ]);
    if (
      activeSession.current !== access ||
      version !== historyLoadVersion.current
    )
      return;
    setAccessEvents(counts);
    setYearHistory(
      closures.map((row) => ({
        year: row.school_year,
        at: row.created_at,
        by: row.actor?.name || "Direção",
        promoted: row.promoted,
        retained: row.retained,
        graduated: row.graduated,
      })),
    );
  }
  async function refreshSchedule(access: string) {
    try {
      await loadSchedule(access, { id: profileId, name: username });
    } catch {
      if (activeSession.current === access)
        setScheduleError(
          "Não foi possível atualizar a agenda. Recarregue a página para consultar os registros atuais.",
        );
    }
  }
  async function createBookings(items: Booking[]) {
    if (!items.length || !token || reservationWrite.current) return false;
    const first = items[0];
    const room = spaces.find((x) => x.name === first.space)?.id;
    const teacher =
      selectedRole === "teacher"
        ? profileId
        : users.find((u) => u.name === first.teacher && u.role === "Professor")
            ?.id;
    const slots = items.map((x) => slotIds.current.get(x.time));
    if (!room || !teacher || slots.some((x) => x === undefined)) return false;
    reservationWrite.current = true;
    try {
      await rpc(token, "create_reservation", {
        p_space: room,
        p_teacher: teacher,
        p_day: first.date,
        p_slots: slots,
        p_purpose: first.purpose,
      });
      await refreshSchedule(token);
      return activeSession.current === token;
    } catch {
      await refreshSchedule(token);
      return false;
    } finally {
      reservationWrite.current = false;
    }
  }
  async function changeBookingStatus(
    id: string,
    status: BookingStatus,
    reason?: string,
  ) {
    if (!token || reservationWrite.current) return;
    reservationWrite.current = true;
    try {
      const next = Object.entries(reservationStatuses).find(
        ([, label]) => label === status,
      )?.[0];
      await rpc(token, "change_reservation", {
        p_id: id,
        p_status: next,
        p_reason: reason ?? null,
      });
      await refreshSchedule(token);
      if (activeSession.current === token) setFeedback("Reserva atualizada.");
    } catch {
      if (activeSession.current === token)
        setFeedback("Não foi possível atualizar a reserva.");
    } finally {
      reservationWrite.current = false;
    }
  }
  const currentRole = selectedRole ? roles[selectedRole] : null;
  const activeItem =
    currentRole?.menu.find((item) => item.label === activeMenu) ??
    currentRole?.menu[0];

  const sessionKey = "agenda-felicio:session";
  const menuKey = "agenda-felicio:menu";

  function saveSession(session: AuthSession, remember = false): SavedSession {
    const saved = {
      access: session.access_token,
      refresh: session.refresh_token,
      expiresAt:
        Date.now() + Math.min(Number(session.expires_in) || 0, 3600) * 1000,
    };
    if (remember) {
      try {
        localStorage.setItem(sessionKey, JSON.stringify(saved));
        sessionStorage.removeItem(sessionKey);
        rememberedSession.current = true;
        return saved;
      } catch {
        setFeedback("Não foi possível manter a sessão neste dispositivo.");
      }
    }
    sessionStorage.setItem(sessionKey, JSON.stringify(saved));
    rememberedSession.current = false;
    return saved;
  }

  async function refreshSavedSession(storage: Storage): Promise<SavedSession> {
    const refresh = async () => {
      const stored = storage.getItem(sessionKey);
      if (!stored)
        throw Object.assign(new Error("Sessão encerrada"), { status: 401 });
      const saved = JSON.parse(stored) as SavedSession;
      if (Date.now() + 60000 < saved.expiresAt) return saved;
      const session: AuthSession = await authRequest(
        "/auth/v1/token?grant_type=refresh_token",
        "POST",
        "",
        { refresh_token: saved.refresh },
      );
      if (storage.getItem(sessionKey) !== stored)
        throw Object.assign(new Error("Sessão alterada"), { status: 401 });
      if (sessionHasMfa(saved.access) && !sessionHasMfa(session.access_token))
        throw Object.assign(new Error("Segundo fator necessário"), {
          status: 403,
        });
      const next = {
        access: session.access_token,
        refresh: session.refresh_token,
        expiresAt:
          Date.now() + Math.min(Number(session.expires_in) || 0, 3600) * 1000,
      };
      storage.setItem(sessionKey, JSON.stringify(next));
      return next;
    };
    return storage !== sessionStorage && navigator.locks
      ? navigator.locks.request(sessionKey, refresh)
      : refresh();
  }

  const authRequest = useRef(async function (
    path: string,
    method: string,
    access: string = "",
    body?: object,
    prefer?: string,
  ) {
    const response = await fetch(authUrl + path, {
      method,
      headers: {
        apikey: apiKey,
        "Content-Type": "application/json",
        ...(access ? { Authorization: "Bearer " + access } : {}),
        ...(prefer ? { Prefer: prefer } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    });
    if (!response.ok)
      throw Object.assign(new Error("Falha na requisição"), {
        status: response.status,
      });
    return response.status === 204 ? null : response.json();
  }).current;
  async function readProfile(access: string) {
    const user = await authRequest("/auth/v1/user", "GET", access);
    const rows = await authRequest(
      "/rest/v1/staff_profiles?select=id,name,role,active,must_change_password&id=eq." +
        encodeURIComponent(user.id),
      "GET",
      access,
    );
    if (
      !Array.isArray(rows) ||
      rows.length !== 1 ||
      !rows[0].active ||
      !["director", "deputy", "teacher", "librarian"].includes(rows[0].role)
    )
      throw Object.assign(new Error("Acesso negado"), { status: 403 });
    const factors = Array.isArray(user.factors)
      ? (user.factors as VerifiedFactors[]).filter(
          (f) =>
            f.status === "verified" &&
            f.factor_type === "totp" &&
            typeof f.id === "string",
        )
      : [];
    const profile = rows[0] as {
      id: string;
      name: string;
      role: string;
      active: boolean;
      must_change_password: boolean;
    };
    return { ...profile, factors };
  }
  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !username.trim() || !password) return;
    setBusy(true);
    setAuthError("");
    try {
      const login = username.normalize("NFKC").trim().replace(/\s+/g, " ");
      const hash = login.includes("@")
        ? ""
        : Array.from(
            new Uint8Array(
              await crypto.subtle.digest(
                "SHA-256",
                new TextEncoder().encode(login.toLocaleLowerCase("pt-BR")),
              ),
            ),
          )
            .map((n) => n.toString(16).padStart(2, "0"))
            .join("");
      const email = login.includes("@")
        ? login
        : hash.slice(0, 48) + "@accounts.agenda-felicio.invalid";
      const session = await authRequest(
        "/auth/v1/token?grant_type=password",
        "POST",
        "",
        { email, password },
      );
      const profile = await readProfile(session.access_token);
      const saved = saveSession(session);
      setPassword("");
      await openSession(saved, profile, "Visão geral", true);
    } catch {
      setToken("");
      setPassword("");
      setAuthError(
        "Não foi possível entrar. Confira suas credenciais ou procure a administração.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function openSession(
    saved: { access: string; expiresAt: number },
    profile: Awaited<ReturnType<typeof readProfile>>,
    menu: string,
    recordAccess = false,
  ) {
    const access = saved.access;
    activeSession.current = access;
    setProfileId(profile.id);
    setToken(access);
    setExpires(saved.expiresAt);
    setMfaFactors(profile.factors);
    if (profile.factors.length && !sessionHasMfa(access)) {
      setMfaFactorId(profile.factors[0].id);
      setMfaLogin({ menu, recordAccess: true });
      return;
    }
    setMfaLogin(null);
    setChangeRequired(profile.must_change_password);
    if (profile.must_change_password) return;
    const role: RoleKey =
      profile.role === "director" || profile.role === "deputy"
        ? "admin"
        : profile.role === "teacher"
          ? "teacher"
          : "librarian";
    setBookings([]);
    setSpaces([]);
    setUsers([]);
    setClasses({});
    setStudents({});
    setLoans([]);
    setLibraryCancellations([]);
    const data = [
      loadSchedule(access, profile).catch(() =>
        setScheduleError("Não foi possível carregar a agenda."),
      ),
    ];
    setNotices([]);
    data.push(
      loadNotices(access, profile.id).catch(() =>
        setFeedback("Não foi possível carregar as notificações."),
      ),
    );
    if (role !== "teacher")
      data.push(
        loadLibrary(access).catch(() =>
          setFeedback("Não foi possível carregar a biblioteca."),
        ),
      );
    setAccessEvents([]);
    setYearHistory([]);
    data.push(
      (async () => {
        if (recordAccess)
          await rpc(access, "record_school_access", {}).catch(() =>
            setFeedback("Não foi possível registrar este acesso."),
          );
        if (role === "admin")
          await loadAdminHistory(access).catch(() =>
            setFeedback(
              "Não foi possível carregar o histórico administrativo.",
            ),
          );
      })(),
    );
    await Promise.all(data);
    if (activeSession.current !== access) return;
    setUsername(profile.name);
    setSelectedRole(role);
    setDirectionTitle(profile.role === "deputy" ? "Vice-diretor" : "Diretor");
    setActiveMenu(
      roles[role].menu.some((item) => item.label === menu)
        ? menu
        : "Visão geral",
    );
    setIsDemoLoggedIn(true);
  }

  useEffect(() => {
    if (restoreStarted.current) return;
    restoreStarted.current = true;
    async function restore() {
      let localAtStart: string | null = null;
      try {
        let storage: Storage = sessionStorage;
        if (!storage.getItem(sessionKey)) {
          try {
            localAtStart = localStorage.getItem(sessionKey);
            if (localAtStart) storage = localStorage;
          } catch {
            /* persistent storage unavailable */
          }
        }
        if (!storage.getItem(sessionKey)) return;
        rememberedSession.current = storage !== sessionStorage;
        const saved = await refreshSavedSession(storage);
        const profile = await readProfile(saved.access);
        await openSession(
          saved,
          profile,
          sessionStorage.getItem(menuKey) || "Visão geral",
        );
      } catch (error) {
        const status = (error as { status?: number }).status;
        if (
          error instanceof SyntaxError ||
          status === 400 ||
          status === 401 ||
          status === 403
        ) {
          if (rememberedSession.current &&
              storedSessionIdentity(localStorage.getItem(sessionKey)) === storedSessionIdentity(localAtStart))
            localStorage.removeItem(sessionKey);
          sessionStorage.removeItem(sessionKey);
          sessionStorage.removeItem(menuKey);
          rememberedSession.current = false;
        } else setRestoreError(true);
      } finally {
        setRestoringSession(false);
      }
    }
    void restore();
  }, []);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (
        rememberedSession.current &&
        event.storageArea === localStorage &&
        (event.key === sessionKey || event.key === null)
      ) {
        if (storedSessionIdentity(event.newValue) === sessionIdentity(activeSession.current)) return;
        activeSession.current = "";
        window.location.reload();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (isDemoLoggedIn) sessionStorage.setItem(menuKey, activeMenu);
  }, [isDemoLoggedIn, activeMenu]);

  async function startMfa() {
    if (busy || !token || selectedRole !== "admin" || mfaFactors.length) return;
    setBusy(true);
    setMfaError("");
    setMfaCode("");
    try {
      const issued = await authRequest("/auth/v1/factors", "POST", token, {
        factor_type: "totp",
        issuer: "Agenda Felício",
        friendly_name: "Agenda " + crypto.randomUUID().slice(0, 8),
      });
      if (
        typeof issued.id !== "string" ||
        typeof issued.totp?.secret !== "string"
      )
        throw new Error("Resposta inválida");
      const raw = String(issued.totp.qr_code || "");
      const svg = raw
        .replace(/^data:image\/svg\+xml;utf-8,/, "")
        .trim()
        .replace(/^<\?xml[^?]*\?>\s*/, "");
      const qr = svg.startsWith("<svg")
        ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
        : "";
      setMfaEnrollment({ id: issued.id, qr, secret: issued.totp.secret });
    } catch {
      setMfaError("Não foi possível preparar o autenticador. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelMfaEnrollment() {
    if (busy || !mfaEnrollment) return;
    setBusy(true);
    try {
      await authRequest(
        "/auth/v1/factors/" + encodeURIComponent(mfaEnrollment.id),
        "DELETE",
        token,
      );
    } catch {
      setFeedback(
        "A configuração não foi concluída. Confira o status antes de tentar novamente.",
      );
    } finally {
      setMfaEnrollment(null);
      setRememberDevice(false);
      setMfaCode("");
      setMfaError("");
      setBusy(false);
    }
  }

  async function verifyMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const factor = mfaLogin ? mfaFactorId : mfaEnrollment?.id;
    if (busy || !token || !factor || !/^\d{6}$/.test(mfaCode)) return;
    setBusy(true);
    setMfaError("");
    let upgraded = false;
    try {
      const path = "/auth/v1/factors/" + encodeURIComponent(factor);
      const challenge = await authRequest(
        path + "/challenge",
        "POST",
        token,
        {},
      );
      if (typeof challenge.id !== "string") throw new Error("Desafio inválido");
      const session: AuthSession = await authRequest(
        path + "/verify",
        "POST",
        token,
        { challenge_id: challenge.id, code: mfaCode },
      );
      if (!sessionHasMfa(session.access_token) || !session.refresh_token)
        throw new Error("Sessão não confirmada");
      upgraded = true;
      const profile = await readProfile(session.access_token);
      if (!profile.factors.some((f) => f.id === factor))
        throw new Error("Fator não confirmado");
      const saved = saveSession(
        session,
        rememberDevice && !profile.must_change_password,
      );
      setRememberDevice(false);
      const nextMenu = mfaLogin?.menu ?? activeMenu;
      const recordAccess = mfaLogin?.recordAccess ?? false;
      setMfaEnrollment(null);
      await openSession(saved, profile, nextMenu, recordAccess);
      if (!mfaLogin) setFeedback("Verificação em duas etapas ativada.");
    } catch (error) {
      if (upgraded) {
        await logout();
        setAuthError(
          "O código foi aceito, mas a sessão não abriu. Entre novamente para confirmar o acesso.",
        );
      } else if ((error as { status?: number }).status === 429)
        setMfaError(
          "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
        );
      else
        setMfaError(
          "Não foi possível confirmar o código. Use o código atual do autenticador e tente novamente.",
        );
    } finally {
      setMfaCode("");
      setBusy(false);
    }
  }

  async function changeInitialPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !token) return;
    if (
      newPassword.length < 12 ||
      newPassword.length > 72 ||
      newPassword !== confirmPassword
    ) {
      setAuthError(
        "Use uma senha de 12 a 72 caracteres e confirme corretamente.",
      );
      return;
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      setAuthError("A senha deve ter no máximo 72 bytes.");
      return;
    }
    setBusy(true);
    setAuthError("");
    try {
      // Pwned Passwords range API: never send the password or the full hash.
      const hash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-1",
            new TextEncoder().encode(newPassword),
          ),
        ),
      )
        .map((n) => n.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
      let compromised: boolean;
      try {
        const response = await fetch(
          "https://api.pwnedpasswords.com/range/" + hash.slice(0, 5),
          {
            headers: { "Add-Padding": "true" },
            cache: "no-store",
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(10000),
          },
        );
        if (!response.ok) throw new Error("Consulta indisponível");
        const entries = (await response.text()).trim().split(/\r?\n/);
        if (
          !entries.length ||
          entries.some((line) => !/^([A-F0-9]{35}):\d+$/.test(line))
        )
          throw new Error("Resposta inválida");
        compromised = entries.some((line) => {
          const [suffix, count] = line.split(":");
          return suffix === hash.slice(5) && Number(count) > 0;
        });
      } catch {
        setAuthError(
          "Não foi possível verificar vazamentos de senha. Tente novamente.",
        );
        return;
      }
      if (compromised) {
        setAuthError(
          "Esta senha apareceu em vazamentos conhecidos. Escolha outra senha.",
        );
        return;
      }
      if (activeSession.current !== token) return;
      await authRequest("/auth/v1/user", "PUT", token, {
        password: newPassword,
      });
      const profile = await readProfile(token);
      if (profile.must_change_password) throw new Error("Troca não confirmada");
      await logout();
      setAuthError("Senha alterada. Entre novamente com a nova senha.");
    } catch {
      setAuthError(
        "Não foi possível confirmar a troca. Saia e entre novamente ou procure a administração.",
      );
    } finally {
      setNewPassword("");
      setConfirmPassword("");
      setBusy(false);
    }
  }
  async function logout() {
    let access = activeSession.current || token;
    if (rememberedSession.current) {
      try {
        const stored = localStorage.getItem(sessionKey);
        if (stored) {
          const saved = JSON.parse(stored) as SavedSession;
          if (sessionIdentity(saved.access) === sessionIdentity(access)) {
            localStorage.removeItem(sessionKey);
            access = saved.access;
          }
        }
      } catch {
        /* use the active access token */
      }
    }
    rememberedSession.current = false;
    setRememberDevice(false);
    sessionStorage.removeItem(sessionKey);
    sessionStorage.removeItem(menuKey);
    setMobileNavOpen(false);
    activeSession.current = "";
    setMfaFactors([]);
    setMfaLogin(null);
    setMfaEnrollment(null);
    setMfaFactorId("");
    setMfaCode("");
    setMfaError("");
    setToken("");
    setExpires(0);
    setChangeRequired(false);
    setIsDemoLoggedIn(false);
    setShowNotices(false);
    setFeedback("");
    setSelectedRole(null);
    setUsername("");
    setPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setAuthError("");
    if (access) {
      try {
        await fetch(authUrl + "/auth/v1/logout?scope=local", {
          method: "POST",
          headers: { apikey: apiKey, Authorization: "Bearer " + access },
          cache: "no-store",
        });
      } catch {
        /* local session discarded */
      }
    }
  }
  useEffect(() => {
    if (!token) return;
    let stopped = false,
      running = false;
    async function verify() {
      if (stopped || running || activeSession.current !== token) return;
      running = true;
      try {
        if (Date.now() + 60000 >= expires) {
          if (
            reservationWrite.current ||
            libraryBusy.current ||
            structureBusy.current ||
            savingSettings.current ||
            closingYear.current
          )
            return;
          const next = await refreshSavedSession(
            rememberedSession.current ? localStorage : sessionStorage,
          );
          if (stopped || activeSession.current !== token) return;
          if (
            isDemoLoggedIn &&
            mfaFactors.length &&
            !sessionHasMfa(next.access)
          )
            throw Object.assign(new Error("Segundo fator necessário"), {
              status: 403,
            });
          activeSession.current = next.access;
          setToken(next.access);
          setExpires(next.expiresAt);
          return;
        }
        const profile = await readProfile(token);
        if (stopped || activeSession.current !== token) return;
        if (isDemoLoggedIn && profile.factors.length && !sessionHasMfa(token))
          throw Object.assign(new Error("Segundo fator necessário"), {
            status: 403,
          });
        if (
          isDemoLoggedIn &&
          (profile.must_change_password ||
            (profile.role === "director" || profile.role === "deputy"
              ? "admin"
              : profile.role) !== selectedRole)
        )
          throw Object.assign(new Error("Perfil alterado"), { status: 403 });
        if (
          isDemoLoggedIn &&
          document.visibilityState === "visible" &&
          !reservationWrite.current &&
          !libraryBusy.current &&
          !structureBusy.current &&
          !savingSettings.current &&
          !closingYear.current
        ) {
          const tasks: Promise<unknown>[] = [
            loadSchedule(token, profile).catch(() => {
              if (activeSession.current === token)
                setScheduleError(
                  "Não foi possível sincronizar a agenda. Tentaremos novamente.",
                );
            }),
          ];
          if (selectedRole !== "teacher") tasks.push(loadLibrary(token));
          tasks.push(loadNotices(token, profile.id));
          if (selectedRole === "admin") tasks.push(loadAdminHistory(token));
          const results = await Promise.allSettled(tasks);
          if (
            !stopped &&
            activeSession.current === token &&
            results.some((r) => r.status === "rejected")
          )
            setFeedback(
              "Alguns dados não foram sincronizados. Tentaremos novamente.",
            );
        }
      } catch (error) {
        if (stopped || activeSession.current !== token) return;
        const status = (error as { status?: number }).status;
        if (status === 400 || status === 401 || status === 403) {
          void logout().then(() =>
            setAuthError("Sessão encerrada. Entre novamente."),
          );
        } else
          setFeedback(
            "Não foi possível verificar a sessão. Tentaremos novamente.",
          );
      } finally {
        running = false;
      }
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") void verify();
    };
    const timer = setInterval(verify, 30000);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [token, expires, isDemoLoggedIn, selectedRole, mfaFactors.length]);

  if (restoringSession || restoreError) {
    return (
      <main className={styles.workspace}>
        <section className={styles.panel} role="status">
          <h1>
            {restoringSession
              ? "Carregando sua sessão…"
              : "Não foi possível carregar sua sessão."}
          </h1>
          {restoreError && (
            <button
              type="button"
              className={styles.primaryAction}
              onClick={() => window.location.reload()}
            >
              Tentar novamente
            </button>
          )}
        </section>
      </main>
    );
  }

  if (currentRole && activeItem && isDemoLoggedIn) {
    return (
      <main className={styles.workspace}>
        <aside className={styles.sidebar}>
          <div className={styles.brandButton}>
            <span
              className={styles.brandMark}
              role="img"
              aria-label="Agenda Felício"
            >
              <Icon name="calendar" size={28} />
            </span>
            <span className={styles.brandText}>
              <strong>Agenda Felício</strong>
            </span>
          </div>
          <div className={styles.sidebarLabel}>ÁREA DE TRABALHO</div>
          <button
            ref={mobileNavButton}
            type="button"
            className={`${styles.secondaryAction} ${styles.mobileNavToggle}`}
            aria-controls="workspace-navigation"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            Menu <Icon name="chevron" size={16} />
          </button>
          <nav
            id="workspace-navigation"
            className={`${styles.navigation} ${mobileNavOpen ? styles.mobileNavOpen : ""}`}
            aria-label="Navegação principal"
          >
            {currentRole.menu.map((item) => (
              <button
                key={item.label}
                className={`${styles.navItem} ${activeMenu === item.label ? styles.navActive : ""}`}
                aria-current={activeMenu === item.label ? "page" : undefined}
                onClick={() => {
                  setActiveMenu(item.label);
                  if (mobileNavOpen) {
                    setMobileNavOpen(false);
                    mobileNavButton.current?.focus();
                  }
                }}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
                <Icon name="chevron" size={15} />
              </button>
            ))}
          </nav>
          <div className={styles.sidebarBottom}>
            <button className={styles.backButton} onClick={logout}>
              <Icon name="arrowLeft" size={17} /> Sair
            </button>
          </div>
        </aside>

        <section className={styles.dashboard}>
          <header className={styles.topbar}>
            <div className={styles.breadcrumb}>
              Agenda Felício <Icon name="chevron" size={14} />{" "}
              <strong>{currentRole.shortName}</strong>
            </div>
            <div className={styles.topbarRight}>
              {
                <button
                  type="button"
                  className={styles.secondaryAction}
                  aria-expanded={showNotices}
                  onClick={() => {
                    setShowNotices((v) => !v);
                    void loadNotices(token, profileId).catch(() =>
                      setFeedback("Não foi possível carregar as notificações."),
                    );
                  }}
                >
                  <Icon name="bell" size={17} /> Notificações
                  {unread > 0 ? " (" + unread + ")" : ""}
                </button>
              }
              <details className={styles.accountMenu}>
                <summary className={styles.avatar} aria-label="Opções da conta">
                  {username.trim().charAt(0).toUpperCase()}
                </summary>
                <div className={styles.accountPanel}>
                  <strong>{username}</strong>
                  <span>
                    {selectedRole === "admin"
                      ? directionTitle
                      : currentRole.name}
                  </span>
                  <button
                    type="button"
                    className={styles.secondaryAction}
                    onClick={() => void logout()}
                  >
                    Sair da conta
                  </button>
                </div>
              </details>
            </div>
          </header>

          <div className={styles.dashboardContent}>
            {scheduleError && (
              <div role="alert" className={styles.infoStrip}>
                {scheduleError}
              </div>
            )}
            {feedback && (
              <div role="status" className={styles.infoStrip}>
                <Icon name="check" size={18} />
                <span>{feedback}</span>
                <button
                  type="button"
                  className={styles.tableAction}
                  onClick={() => setFeedback("")}
                >
                  Fechar
                </button>
              </div>
            )}
            {showNotices && (
              <section className={styles.panel}>
                <div className={styles.tableHeading}>
                  <strong>Notificações</strong>
                  <button
                    className={styles.tableAction}
                    type="button"
                    onClick={() => void markNoticesRead()}
                  >
                    Marcar como lidas
                  </button>
                </div>
                {myNotices.length === 0 ? (
                  <p>Nenhuma notificação.</p>
                ) : (
                  myNotices.map((n) => (
                    <div className={styles.infoStrip} key={n.id}>
                      <span>
                        <time dateTime={n.createdAt}>
                          {noticeDateFormat.format(new Date(n.createdAt))}
                        </time>{" "}
                        · {n.read ? "Lida" : "Nova"} · {n.text}
                      </span>
                    </div>
                  ))
                )}
              </section>
            )}
            <div className={styles.dashboardHeading}>
              <div>
                <span className={styles.eyebrow}>{currentRole.eyebrow}</span>
                <h1>
                  {activeMenu === "Visão geral"
                    ? `Olá, ${username.trim()}`
                    : activeMenu}
                </h1>
              </div>
              <span className={styles.roleTag}>
                <Icon name={currentRole.icon} size={16} /> {currentRole.name}
              </span>
            </div>

            {selectedRole === "admin" && activeMenu === "Configurações" && (
              <section className={styles.panel} aria-labelledby="mfa-settings">
                <h2 id="mfa-settings">Verificação em duas etapas</h2>
                {mfaFactors.length > 0 ? (
                  <>
                    <p>Ativada nesta conta.</p>
                    <p>
                      Se perder o autenticador, procure o responsável pelo
                      sistema. Não compartilhe a chave nem os códigos.
                    </p>
                  </>
                ) : (
                  <>
                    {!mfaEnrollment ? (
                      <>
                        <p>
                          Adicione um aplicativo autenticador gratuito para
                          proteger seu acesso.
                        </p>
                        <button
                          type="button"
                          className={styles.primaryAction}
                          disabled={busy}
                          onClick={() => void startMfa()}
                        >
                          Ativar verificação em duas etapas
                        </button>
                      </>
                    ) : (
                      <>
                        <p>
                          Leia o QR no autenticador ou digite a chave
                          manualmente no aplicativo. Não compartilhe a chave.
                        </p>
                        {mfaEnrollment.qr && (
                          <Image
                            src={mfaEnrollment.qr}
                            alt="QR de configuração do autenticador"
                            width={176}
                            height={176}
                            unoptimized
                          />
                        )}
                        <p>
                          <code style={{ overflowWrap: "anywhere" }}>
                            {mfaEnrollment.secret}
                          </code>
                        </p>
                        <form
                          className={styles.inlineEditor}
                          onSubmit={verifyMfa}
                        >
                          <label>
                            Código de 6 dígitos
                            <input
                              type="text"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              pattern="[0-9]{6}"
                              maxLength={6}
                              required
                              value={mfaCode}
                              onChange={(e) => setMfaCode(e.target.value)}
                            />
                          </label>
                          <label className={styles.checkSetting}>
                            <input
                              type="checkbox"
                              checked={rememberDevice}
                              disabled={busy}
                              onChange={(event) =>
                                setRememberDevice(event.target.checked)
                              }
                            />
                            Manter sessão neste dispositivo
                          </label>
                          <div className={styles.editorActions}>
                            <button
                              className={styles.primaryAction}
                              type="submit"
                              disabled={busy || mfaCode.length !== 6}
                            >
                              Confirmar ativação
                            </button>
                            <button
                              type="button"
                              className={styles.secondaryAction}
                              disabled={busy}
                              onClick={() => void cancelMfaEnrollment()}
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      </>
                    )}
                    {mfaError && <p role="alert">{mfaError}</p>}
                  </>
                )}
              </section>
            )}
            <ActiveRoleContent
              stockVersion={stockVersion}
              request={authRequest}
              saveSchoolSettings={saveSchoolSettings}
              structureWrite={structureWrite}
              libraryWrite={libraryWrite}
              classIds={classIds.current}
              studentIds={studentIds.current}
              authToken={token}
              directorAccess={directionTitle === "Diretor"}
              role={selectedRole!}
              menu={activeMenu}
              setActiveMenu={setActiveMenu}
              bookings={bookings}
              schoolYear={schoolYear}
              yearHistory={yearHistory}
              onYearClose={closeSchoolYear}
              settings={settings}
              setSettings={setSettings}
              accessEvents={accessEvents}
              loans={loans}
              setLoans={setLoans}
              users={users}
              setUsers={setUsers}
              classes={classes}
              setClasses={setClasses}
              students={students}
              setStudents={setStudents}
              spaces={spaces}
              setSpaces={setSpaces}
              username={username}
              libraryCancellations={libraryCancellations}
              onLibraryCancel={cancelLibraryLoan}
              onCreate={createBookings}
              onStatus={changeBookingStatus}
            />
            <footer className={styles.dashboardFooter}>
              Agenda Felício · Desenvolvido por Kaavora
            </footer>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.loginPage}>
      <section className={styles.loginBrandPanel}>
        <div className={styles.loginBrand}>
          <span
            className={styles.brandMark}
            role="img"
            aria-label="Agenda Felício"
          >
            <Icon name="calendar" size={28} />
          </span>
          <span>
            <strong>Agenda Felício</strong>
          </span>
        </div>
        <div className={styles.loginIntro}>
          <span className={styles.loginEyebrow}>GESTÃO ESCOLAR</span>
          <h1>Reservas e biblioteca escolar</h1>
        </div>
        <div className={styles.profileChooser}>
          <span className={styles.profileLabel}>PERFIS DE ACESSO</span>
          <div className={styles.profileOption} style={{ cursor: "default" }}>
            <span className={styles.profileIcon}>
              <Icon name="settings" size={21} />
            </span>
            <span>
              <strong>Administrador</strong>
              <small>Direção escolar</small>
            </span>
          </div>
          <div className={styles.profileOption} style={{ cursor: "default" }}>
            <span className={styles.profileIcon}>
              <Icon name="book" size={21} />
            </span>
            <span>
              <strong>Bibliotecário</strong>
              <small>Gestão da biblioteca</small>
            </span>
          </div>
          <div className={styles.profileOption} style={{ cursor: "default" }}>
            <span className={styles.profileIcon}>
              <Icon name="notebook" size={21} />
            </span>
            <span>
              <strong>Professor</strong>
              <small>Agendamento de espaços</small>
            </span>
          </div>
        </div>
      </section>

      <section className={styles.loginFormPanel}>
        <div className={styles.loginFormWrap}>
          <span className={styles.loginFormIcon}>
            <Icon name="lock" size={22} />
          </span>
          <span className={styles.eyebrow}>ACESSO</span>
          <h2>
            {mfaLogin
              ? "Verificação em duas etapas"
              : changeRequired
                ? "Alterar senha inicial"
                : "Entrar"}
          </h2>
          <p className={styles.loginFormDescription}>
            {mfaLogin
              ? "Abra o aplicativo autenticador e informe o código atual."
              : changeRequired
                ? "Crie sua senha pessoal para continuar."
                : "Entre com sua conta individual."}
          </p>
          {authError && (
            <p role="alert" className={styles.infoStrip}>
              {authError}
            </p>
          )}
          {mfaLogin ? (
            <form className={styles.loginForm} onSubmit={verifyMfa}>
              {mfaFactors.length > 1 && (
                <label>
                  Autenticador
                  <select
                    value={mfaFactorId}
                    onChange={(e) => setMfaFactorId(e.target.value)}
                  >
                    {mfaFactors.map((factor, index) => (
                      <option key={factor.id} value={factor.id}>
                        {factor.friendly_name || "Autenticador " + (index + 1)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label htmlFor="mfa-login-code">Código de 6 dígitos</label>
              <input
                id="mfa-login-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
              />
              <label className={styles.checkSetting}>
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  disabled={busy}
                  onChange={(event) => setRememberDevice(event.target.checked)}
                />
                Manter sessão neste dispositivo
              </label>
              <p>Use esta opção somente em um dispositivo pessoal.</p>
              {mfaError && (
                <p role="alert" className={styles.infoStrip}>
                  {mfaError}
                </p>
              )}
              <button
                className={styles.loginSubmit}
                type="submit"
                disabled={busy || mfaCode.length !== 6}
              >
                {busy ? "Conferindo…" : "Verificar código"}
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                disabled={busy}
              >
                Voltar ao login
              </button>
              <p>Perdeu o autenticador? Procure o responsável pelo sistema.</p>
            </form>
          ) : changeRequired ? (
            <form className={styles.loginForm} onSubmit={changeInitialPassword}>
              <label htmlFor="new-password">Nova senha</label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <label htmlFor="confirm-password">Confirme a senha</label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button
                className={styles.loginSubmit}
                disabled={busy}
                type="submit"
              >
                {busy ? "Salvando..." : "Alterar senha"}
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                disabled={busy}
              >
                Sair
              </button>
            </form>
          ) : (
            <form className={styles.loginForm} onSubmit={handleLogin}>
              <label htmlFor="username">Nome cadastrado</label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <label htmlFor="password">Chave de acesso ou senha pessoal</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                className={styles.loginSubmit}
                type="submit"
                disabled={busy || !username.trim() || !password}
              >
                {busy ? "Entrando..." : "Entrar"}{" "}
                <Icon name="chevron" size={17} />
              </button>
            </form>
          )}
          <div className={styles.loginHint}>
            <Icon name="info" size={16} />
            <span>
              Autenticação individual. Em caso de perda da senha, procure a
              administração.
            </span>
          </div>
        </div>
        <div className={styles.loginCopyright}>Desenvolvido por Kaavora</div>
      </section>
    </main>
  );
}

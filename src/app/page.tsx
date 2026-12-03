"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./page.module.css";

type RoleKey = "admin" | "librarian" | "teacher";

type MenuItem = { label: string; icon: string; description: string };

const roles: Record<RoleKey, {
  name: string;
  shortName: string;
  eyebrow: string;
  icon: string;
  menu: MenuItem[];
  metrics: { label: string; value: string; detail: string; icon: string }[];
}> = {
  admin: {
    name: "Administrador",
    shortName: "Administração",
    eyebrow: "GESTÃO DO SISTEMA",
    icon: "settings",
    menu: [
      { label: "Visão geral", icon: "grid", description: "Resumo da plataforma e seus principais módulos." },
      { label: "Usuários", icon: "users", description: "Gerenciamento de alunos, professores e bibliotecários." },
      { label: "Espaços", icon: "building", description: "Cadastro, horários e situação dos espaços escolares." },
      { label: "Reservas", icon: "calendar", description: "Consulta das reservas registradas na escola." },
      { label: "Biblioteca", icon: "book", description: "Acompanhamento geral da biblioteca e dos empréstimos." },
      { label: "Configurações", icon: "settings", description: "Preferências e configurações gerais do sistema." },
    ],
    metrics: [
      { label: "Usuários cadastrados", value: "—", detail: "Aguardando conexão com dados", icon: "users" },
      { label: "Espaços cadastrados", value: "—", detail: "Aguardando conexão com dados", icon: "building" },
      { label: "Reservas registradas", value: "—", detail: "Aguardando conexão com dados", icon: "calendar" },
    ],
  },
  teacher: {
    name: "Professor",
    shortName: "Área do professor",
    eyebrow: "ROTINA ESCOLAR",
    icon: "notebook",
    menu: [
      { label: "Visão geral", icon: "grid", description: "Resumo da sua área e atalhos para as tarefas mais usadas." },
      { label: "Nova reserva", icon: "plus", description: "Solicitação de reserva de um espaço escolar." },
      { label: "Minhas reservas", icon: "calendar", description: "Consulta das reservas vinculadas ao seu perfil." },
      { label: "Disponibilidade", icon: "clock", description: "Visualização dos horários disponíveis por espaço." },
    ],
    metrics: [
      { label: "Minhas reservas", value: "—", detail: "Aguardando conexão com dados", icon: "calendar" },
      { label: "Próxima reserva", value: "—", detail: "Nenhuma reserva conectada", icon: "clock" },
      { label: "Espaços disponíveis", value: "—", detail: "Aguardando conexão com dados", icon: "building" },
    ],
  },
  librarian: {
    name: "Bibliotecário",
    shortName: "Gestão da biblioteca",
    eyebrow: "BIBLIOTECA ESCOLAR",
    icon: "book",
    menu: [
      { label: "Visão geral", icon: "grid", description: "Resumo das atividades da biblioteca." },
      { label: "Acervo", icon: "book", description: "Cadastro e consulta dos livros da biblioteca." },
      { label: "Alunos", icon: "users", description: "Consulta e cadastro dos alunos leitores." },
      { label: "Empréstimos", icon: "arrow", description: "Registro e acompanhamento dos empréstimos." },
      { label: "Devoluções", icon: "check", description: "Registro de devoluções e consulta de pendências." },
      { label: "Avisos", icon: "bell", description: "Histórico de avisos aos alunos." },
    ],
    metrics: [
      { label: "Livros no acervo", value: "—", detail: "Aguardando conexão com dados", icon: "book" },
      { label: "Empréstimos ativos", value: "—", detail: "Aguardando conexão com dados", icon: "arrow" },
      { label: "Devoluções pendentes", value: "—", detail: "Aguardando conexão com dados", icon: "clock" },
    ],
  },
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = {
    width: size, height: size, viewBox: "0 0 24 24", fill: "none",
    stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const, "aria-hidden": true as const,
  };
  const paths: Record<string, React.ReactNode> = {
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" /><path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20M8 7h7" /></>,
    notebook: <><rect x="5" y="3" width="15" height="18" rx="2" /><path d="M9 3v18M3 7h4M3 12h4M3 17h4M12 8h4M12 12h4" /></>,
    grid: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    building: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <><path d="M7 7h11v11" /><path d="M18 7 6 19" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    arrowLeft: <path d="m15 18-6-6 6-6" />,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    sparkle: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
  };
  return <svg {...common}>{paths[name] ?? paths.grid}</svg>;
}

function CalendarPanel() {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(new Date().getDate());
  const monthLabel = month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const occupiedDays = [4, 8, 10, 15, 18, 22, 26];
  const cells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  const selectedDate = new Date(month.getFullYear(), month.getMonth(), selectedDay);
  const formattedSelectedDate = selectedDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });

  function changeMonth(direction: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + direction, 1);
    setMonth(next);
    setSelectedDay(1);
  }

  return (
    <section className={styles.calendarPanel}>
      <div className={styles.panelHeading}>
        <div><span className={styles.eyebrow}>AGENDA DOS ESPAÇOS</span><h2>Calendário</h2></div>
        <div className={styles.calendarControls}>
          <button onClick={() => changeMonth(-1)} aria-label="Mês anterior"><Icon name="arrowLeft" size={16} /></button>
          <button onClick={() => changeMonth(1)} aria-label="Próximo mês"><Icon name="chevron" size={16} /></button>
        </div>
      </div>
      <div className={styles.calendarMonth}>{monthLabel}</div>
      <div className={styles.calendarGrid}>
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => <span className={styles.calendarWeekday} key={day}>{day}</span>)}
        {cells.map((day, index) => day ? (
          <button
            key={day}
            className={`${styles.calendarDay} ${selectedDay === day ? styles.calendarDaySelected : ""}`}
            onClick={() => setSelectedDay(day)}
            aria-label={`Selecionar dia ${day}`}
          >
            {day}
            {occupiedDays.includes(day) && <i className={styles.calendarDayDot} />}
          </button>
        ) : <span className={styles.calendarBlank} key={`blank-${index}`} />)}
      </div>
      <div className={styles.calendarLegend}>
        <span><i className={styles.legendOccupied} /> Horários com reservas</span>
        <span><i className={styles.legendSelected} /> Dia selecionado</span>
      </div>
      <div className={styles.selectedDateInfo}>
        <div><span className={styles.eyebrow}>DATA SELECIONADA</span><strong>{formattedSelectedDate}</strong></div>
        <span className={styles.previewTag}>Prévia visual</span>
      </div>
    </section>
  );
}

export default function Home() {
  const [selectedRole, setSelectedRole] = useState<RoleKey | null>(null);
  const [activeMenu, setActiveMenu] = useState("Visão geral");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isDemoLoggedIn, setIsDemoLoggedIn] = useState(false);
  const currentRole = selectedRole ? roles[selectedRole] : null;
  const activeItem = currentRole?.menu.find((item) => item.label === activeMenu) ?? currentRole?.menu[0];

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRole || !username.trim() || !password.trim()) return;
    setActiveMenu("Visão geral");
    setIsDemoLoggedIn(true);
  }

  function logout() {
    setIsDemoLoggedIn(false);
    setSelectedRole(null);
    setUsername("");
    setPassword("");
  }

  if (currentRole && activeItem && isDemoLoggedIn) {
    return (
      <main className={styles.workspace}>
        <aside className={styles.sidebar}>
          <div className={styles.brandButton}>
            <span className={styles.brandMark}>AF</span>
            <span className={styles.brandText}><strong>Agenda Felício</strong><small>Plataforma escolar</small></span>
          </div>
          <div className={styles.sidebarLabel}>ÁREA DE TRABALHO</div>
          <nav className={styles.navigation} aria-label="Navegação principal">
            {currentRole.menu.map((item) => (
              <button key={item.label} className={`${styles.navItem} ${activeMenu === item.label ? styles.navActive : ""}`} onClick={() => setActiveMenu(item.label)}>
                <Icon name={item.icon} size={18} /><span>{item.label}</span><Icon name="chevron" size={15} />
              </button>
            ))}
          </nav>
          <div className={styles.sidebarBottom}>
            <div className={styles.helpCard}><span className={styles.helpIcon}><Icon name="calendar" size={20} /></span><strong>Organização escolar</strong><p>Espaços e biblioteca em um só lugar.</p></div>
            <button className={styles.backButton} onClick={logout}><Icon name="arrowLeft" size={17} /> Sair da demonstração</button>
          </div>
        </aside>

        <section className={styles.dashboard}>
          <header className={styles.topbar}>
            <div className={styles.breadcrumb}>Agenda Felício <Icon name="chevron" size={14} /> <strong>{currentRole.shortName}</strong></div>
            <div className={styles.topbarRight}>
              <span className={styles.demoPill}><span /> MODO DEMONSTRAÇÃO</span>
              <div className={styles.avatar}>{username.trim().charAt(0).toUpperCase()}</div>
            </div>
          </header>

          <div className={styles.dashboardContent}>
            <div className={styles.demoNotice}><Icon name="bell" size={17} /><span>Prévia visual com dados fictícios. Login, banco de dados e agendamentos reais ainda não estão conectados.</span></div>
            <div className={styles.dashboardHeading}>
              <div><span className={styles.eyebrow}>{currentRole.eyebrow}</span><h1>Olá, {username.trim()}!</h1><p>Este é o resumo da sua área na Agenda Felício.</p></div>
              <span className={styles.roleTag}><Icon name={currentRole.icon} size={16} /> {currentRole.name}</span>
            </div>

            <div className={styles.metricGrid}>
              {currentRole.metrics.map((metric) => (
                <article className={styles.metricCard} key={metric.label}>
                  <span className={styles.metricIcon}><Icon name={metric.icon} size={19} /></span>
                  <span className={styles.metricLabel}>{metric.label}</span><strong>{metric.value}</strong><small>{metric.detail}</small>
                </article>
              ))}
            </div>

            {activeMenu === "Visão geral" ? (
              <div className={styles.dashboardGrid}>
                <CalendarPanel />
                <aside className={styles.sidePanels}>
                  <section className={styles.panel}>
                    <span className={styles.eyebrow}>ACOMPANHAMENTO</span><h2>Resumo da área</h2>
                    <ul className={styles.nextList}>
                      <li><span><Icon name="calendar" size={15} /></span><div><strong>Agenda escolar</strong><small>Consulte os dias com reservas</small></div></li>
                      <li><span><Icon name="clock" size={15} /></span><div><strong>Horários</strong><small>Visualização de disponibilidade</small></div></li>
                      <li><span><Icon name="sparkle" size={15} /></span><div><strong>Atalhos</strong><small>Acesse as opções pelo menu lateral</small></div></li>
                    </ul>
                  </section>
                  <section className={styles.tipCard}><Icon name="lock" size={19} /><div><strong>Seu espaço de trabalho</strong><p>As informações exibidas serão definidas pelas permissões do seu perfil.</p></div></section>
                </aside>
              </div>
            ) : (
              <section className={styles.panel}>
                <div className={styles.panelHeading}><div><span className={styles.eyebrow}>ÁREA DE TRABALHO</span><h2>{activeMenu}</h2></div></div>
                <div className={styles.emptyState}><span className={styles.emptyIcon}><Icon name={activeItem.icon} size={27} /></span><h3>Esta área será desenvolvida na próxima etapa</h3><p>{activeItem.description} Estamos preparando a interface antes de conectar as funções reais.</p></div>
              </section>
            )}
            <footer className={styles.dashboardFooter}>Agenda Felício · Escola Estadual Felício Pereira de Araújo</footer>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.loginPage}>
      <section className={styles.loginBrandPanel}>
        <div className={styles.loginBrand}>
          <span className={styles.brandMark}>AF</span>
          <span><strong>Agenda Felício</strong><small>PLATAFORMA ESCOLAR</small></span>
        </div>
        <div className={styles.loginIntro}>
          <span className={styles.loginEyebrow}>BEM-VINDO À AGENDA FELÍCIO</span>
          <h1>Organização escolar em um só lugar.</h1>
          <p>Escolha seu perfil para acessar as ferramentas da escola.</p>
        </div>
        <div className={styles.profileChooser}>
          <span className={styles.profileLabel}>SELECIONE SEU PERFIL</span>
          <button type="button" className={`${styles.profileOption} ${selectedRole === "admin" ? styles.profileOptionActive : ""}`} onClick={() => { setSelectedRole("admin"); setActiveMenu("Visão geral"); }}>
            <span className={styles.profileIcon}><Icon name="settings" size={21} /></span><span><strong>Administrador</strong><small>Gestão da plataforma</small></span><Icon name="chevron" size={17} />
          </button>
          <button type="button" className={`${styles.profileOption} ${selectedRole === "librarian" ? styles.profileOptionActive : ""}`} onClick={() => { setSelectedRole("librarian"); setActiveMenu("Visão geral"); }}>
            <span className={styles.profileIcon}><Icon name="book" size={21} /></span><span><strong>Bibliotecário</strong><small>Gestão da biblioteca</small></span><Icon name="chevron" size={17} />
          </button>
          <button type="button" className={`${styles.profileOption} ${selectedRole === "teacher" ? styles.profileOptionActive : ""}`} onClick={() => { setSelectedRole("teacher"); setActiveMenu("Visão geral"); }}>
            <span className={styles.profileIcon}><Icon name="notebook" size={21} /></span><span><strong>Professor</strong><small>Agendamento de espaços</small></span><Icon name="chevron" size={17} />
          </button>
        </div>
        <div className={styles.loginBrandFooter}>Escola Estadual Felício Pereira de Araújo</div>
      </section>

      <section className={styles.loginFormPanel}>
        <div className={styles.loginFormWrap}>
          <span className={styles.loginFormIcon}><Icon name="lock" size={22} /></span>
          <span className={styles.eyebrow}>ÁREA RESTRITA</span>
          <h2>Acesse sua conta</h2>
          <p className={styles.loginFormDescription}>{selectedRole ? `Perfil selecionado: ${roles[selectedRole].name}. Informe seus dados para continuar.` : "Selecione seu perfil ao lado e informe seus dados para continuar."}</p>
          <form className={styles.loginForm} onSubmit={handleLogin}>
            <label htmlFor="username">Usuário</label>
            <input id="username" autoComplete="username" placeholder="Digite seu usuário" value={username} onChange={(event) => setUsername(event.target.value)} required />
            <label htmlFor="password">Senha</label>
            <input id="password" type="password" autoComplete="current-password" placeholder="Digite sua senha" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button className={styles.loginSubmit} type="submit" disabled={!selectedRole || !username.trim() || !password.trim()}>Entrar na demonstração <Icon name="chevron" size={17} /></button>
          </form>
          <div className={styles.loginHint}><Icon name="info" size={16} /><span>Esta etapa é apenas uma demonstração visual. Qualquer usuário e senha preenchidos permitem visualizar o painel; a autenticação real será implementada depois.</span></div>
          {selectedRole && <button className={styles.changeProfile} type="button" onClick={() => setSelectedRole(null)}>Limpar perfil selecionado</button>}
        </div>
        <div className={styles.loginCopyright}>Agenda Felício <span>·</span> Projeto em desenvolvimento</div>
      </section>
    </main>
  );
}

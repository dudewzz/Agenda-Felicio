"use client";

import { useState } from "react";
import styles from "./page.module.css";

type RoleKey = "admin" | "teacher" | "librarian";

type MenuItem = {
  label: string;
  icon: string;
  description: string;
};

const roles: Record<
  RoleKey,
  {
    name: string;
    shortName: string;
    eyebrow: string;
    description: string;
    icon: string;
    menu: MenuItem[];
    metrics: { label: string; value: string; detail: string; icon: string }[];
  }
> = {
  admin: {
    name: "Administrador",
    shortName: "Administração",
    eyebrow: "GESTÃO DO SISTEMA",
    description:
      "Acompanhe os espaços, os usuários e a organização geral da plataforma escolar.",
    icon: "shield",
    menu: [
      { label: "Visão geral", icon: "grid", description: "Resumo da plataforma e seus principais módulos." },
      { label: "Usuários", icon: "users", description: "Gerenciamento de alunos, professores e bibliotecários." },
      { label: "Espaços", icon: "building", description: "Cadastro, horários e situação dos espaços escolares." },
      { label: "Reservas", icon: "calendar", description: "Consulta das reservas registradas na escola." },
      { label: "Biblioteca", icon: "book", description: "Acompanhamento geral da biblioteca e dos empréstimos." },
      { label: "Configurações", icon: "settings", description: "Preferências e configurações gerais do sistema." },
    ],
    metrics: [
      { label: "Usuários cadastrados", value: "—", detail: "Indicador demonstrativo", icon: "users" },
      { label: "Espaços cadastrados", value: "—", detail: "Indicador demonstrativo", icon: "building" },
      { label: "Reservas registradas", value: "—", detail: "Indicador demonstrativo", icon: "calendar" },
    ],
  },
  teacher: {
    name: "Professor",
    shortName: "Área do professor",
    eyebrow: "ROTINA ESCOLAR",
    description:
      "Consulte a disponibilidade dos espaços e organize suas reservas em um só lugar.",
    icon: "graduation",
    menu: [
      { label: "Visão geral", icon: "grid", description: "Resumo da sua área e atalhos para as tarefas mais usadas." },
      { label: "Nova reserva", icon: "plus", description: "Solicitação demonstrativa de reserva de um espaço escolar." },
      { label: "Minhas reservas", icon: "calendar", description: "Consulta das reservas vinculadas ao seu perfil." },
      { label: "Disponibilidade", icon: "clock", description: "Visualização dos horários disponíveis por espaço." },
    ],
    metrics: [
      { label: "Minhas reservas", value: "—", detail: "Indicador demonstrativo", icon: "calendar" },
      { label: "Próxima reserva", value: "—", detail: "Nenhum dado conectado", icon: "clock" },
      { label: "Espaços disponíveis", value: "—", detail: "Indicador demonstrativo", icon: "building" },
    ],
  },
  librarian: {
    name: "Bibliotecário",
    shortName: "Gestão da biblioteca",
    eyebrow: "BIBLIOTECA ESCOLAR",
    description:
      "Organize o acervo e acompanhe alunos, empréstimos, devoluções e avisos.",
    icon: "book",
    menu: [
      { label: "Visão geral", icon: "grid", description: "Resumo demonstrativo das atividades da biblioteca." },
      { label: "Acervo", icon: "book", description: "Cadastro e consulta dos livros da biblioteca." },
      { label: "Alunos", icon: "users", description: "Consulta e cadastro dos alunos leitores." },
      { label: "Empréstimos", icon: "arrow", description: "Registro e acompanhamento dos empréstimos." },
      { label: "Devoluções", icon: "check", description: "Registro de devoluções e consulta de pendências." },
      { label: "Avisos", icon: "bell", description: "Histórico demonstrativo de avisos aos alunos." },
    ],
    metrics: [
      { label: "Livros no acervo", value: "—", detail: "Indicador demonstrativo", icon: "book" },
      { label: "Empréstimos ativos", value: "—", detail: "Indicador demonstrativo", icon: "arrow" },
      { label: "Devoluções pendentes", value: "—", detail: "Indicador demonstrativo", icon: "clock" },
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
    shield: <><path d="M12 3 19 6v5c0 5-3.4 8.2-7 10-3.6-1.8-7-5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    graduation: <><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11v5c3.5 3 8.5 3 12 0v-5" /><path d="M22 9v6" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" /><path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20" /><path d="M8 7h7" /></>,
    grid: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    building: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /><path d="m9 15 2 2 4-4" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    arrow: <><path d="M7 7h11v11" /><path d="M18 7 6 19" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    arrowLeft: <><path d="m15 18-6-6 6-6" /><path d="M9 12h12" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    calendarDays: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01" /></>,
  };

  return <svg {...common}>{paths[name] ?? paths.grid}</svg>;
}

export default function Home() {
  const [selectedRole, setSelectedRole] = useState<RoleKey | null>(null);
  const [activeMenu, setActiveMenu] = useState("Visão geral");

  const currentRole = selectedRole ? roles[selectedRole] : null;
  const activeItem = currentRole?.menu.find((item) => item.label === activeMenu) ?? currentRole?.menu[0];

  function enterDemo(role: RoleKey) {
    setSelectedRole(role);
    setActiveMenu("Visão geral");
  }

  if (currentRole && activeItem) {
    return (
      <main className={styles.workspace}>
        <aside className={styles.sidebar}>
          <button className={styles.brandButton} onClick={() => setSelectedRole(null)} aria-label="Voltar à página inicial">
            <span className={styles.brandMark}>AF</span>
            <span className={styles.brandText}><strong>Agenda Felício</strong><small>Plataforma escolar</small></span>
          </button>

          <div className={styles.sidebarLabel}>ÁREA DE TRABALHO</div>
          <nav className={styles.navigation} aria-label="Navegação principal">
            {currentRole.menu.map((item) => (
              <button
                key={item.label}
                className={`${styles.navItem} ${activeMenu === item.label ? styles.navActive : ""}`}
                onClick={() => setActiveMenu(item.label)}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
                <Icon name="chevron" size={15} />
              </button>
            ))}
          </nav>

          <div className={styles.sidebarBottom}>
            <div className={styles.helpCard}>
              <span className={styles.helpIcon}><Icon name="calendarDays" size={20} /></span>
              <strong>Organização escolar</strong>
              <p>Espaços e biblioteca em um só lugar.</p>
            </div>
            <button className={styles.backButton} onClick={() => setSelectedRole(null)}>
              <Icon name="arrowLeft" size={17} /> Voltar aos acessos
            </button>
          </div>
        </aside>

        <section className={styles.dashboard}>
          <header className={styles.topbar}>
            <div className={styles.breadcrumb}>Agenda Felício <Icon name="chevron" size={14} /> <strong>{currentRole.shortName}</strong></div>
            <div className={styles.topbarRight}>
              <span className={styles.demoPill}><span /> MODO DEMONSTRAÇÃO</span>
              <div className={styles.avatar}>{currentRole.name.charAt(0)}</div>
            </div>
          </header>

          <div className={styles.dashboardContent}>
            <div className={styles.demoNotice}>
              <Icon name="bell" size={17} />
              <span>Prévia visual com dados fictícios. Login, banco de dados e operações reais ainda não estão conectados.</span>
            </div>

            <div className={styles.dashboardHeading}>
              <div>
                <span className={styles.eyebrow}>{currentRole.eyebrow}</span>
                <h1>{activeItem.label === "Visão geral" ? `Olá! Bem-vindo à sua área.` : activeItem.label}</h1>
                <p>{activeItem.description}</p>
              </div>
              <span className={styles.roleTag}><Icon name={currentRole.icon} size={16} /> {currentRole.name}</span>
            </div>

            <div className={styles.metricGrid}>
              {currentRole.metrics.map((metric) => (
                <article className={styles.metricCard} key={metric.label}>
                  <span className={styles.metricIcon}><Icon name={metric.icon} size={19} /></span>
                  <span className={styles.metricLabel}>{metric.label}</span>
                  <strong>{metric.value}</strong>
                  <small>{metric.detail}</small>
                </article>
              ))}
            </div>

            <div className={styles.dashboardGrid}>
              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <div><span className={styles.eyebrow}>PAINEL</span><h2>{activeMenu}</h2></div>
                  <span className={styles.panelDots}>•••</span>
                </div>
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}><Icon name={activeItem.icon} size={27} /></span>
                  <h3>Esta área está sendo preparada</h3>
                  <p>{activeItem.description} Nesta etapa, estamos construindo a interface e a navegação. As funções reais serão conectadas nas próximas etapas.</p>
                </div>
              </section>

              <aside className={styles.panel}>
                <span className={styles.eyebrow}>PRÓXIMAS ETAPAS</span>
                <h2>O que vem por aí</h2>
                <ul className={styles.nextList}>
                  <li><span>01</span><div><strong>Estrutura visual</strong><small>Em desenvolvimento</small></div></li>
                  <li><span>02</span><div><strong>Autenticação e permissões</strong><small>Etapa futura</small></div></li>
                  <li><span>03</span><div><strong>Banco de dados</strong><small>Etapa futura</small></div></li>
                  <li><span>04</span><div><strong>Operações reais</strong><small>Etapa futura</small></div></li>
                </ul>
              </aside>
            </div>
            <footer className={styles.dashboardFooter}>Agenda Felício · Escola Estadual Felício Pereira de Araújo</footer>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.landing}>
      <header className={styles.landingHeader}>
        <a className={styles.brand} href="#inicio" aria-label="Agenda Felício - início">
          <span className={styles.brandMark}>AF</span>
          <span className={styles.brandText}><strong>Agenda Felício</strong><small>PLATAFORMA ESCOLAR</small></span>
        </a>
        <span className={styles.headerSchool}>Escola Estadual Felício Pereira de Araújo</span>
      </header>

      <section className={styles.hero} id="inicio">
        <div className={styles.heroCopy}>
          <span className={styles.heroEyebrow}><span /> ORGANIZAÇÃO ESCOLAR EM UM SÓ LUGAR</span>
          <h1>Mais organização para a <em>rotina da escola.</em></h1>
          <p>Um espaço digital para facilitar o agendamento dos ambientes escolares e a gestão da biblioteca.</p>
          <a className={styles.heroLink} href="#acessos">Escolha seu acesso <Icon name="arrowLeft" size={17} /></a>
        </div>
        <div className={styles.heroVisual} aria-hidden="true">
          <div className={styles.visualGlow} />
          <div className={styles.visualCard}>
            <div className={styles.visualCardTop}><span>AGENDA DA ESCOLA</span><span className={styles.visualStatus}>● ORGANIZADA</span></div>
            <div className={styles.visualMonth}>Sua escola, em sintonia.</div>
            <div className={styles.visualCalendar}>
              {["S", "T", "Q", "Q", "S", "S"].map((day, index) => <span className={styles.dayLabel} key={index}>{day}</span>)}
              {Array.from({ length: 18 }, (_, index) => <span className={index === 9 ? styles.daySelected : styles.day} key={index}>{index + 3}</span>)}
            </div>
            <div className={styles.visualCardBottom}><span><i /> Espaços</span><span><i /> Biblioteca</span></div>
          </div>
          <div className={styles.floatingNote}><span><Icon name="check" size={17} /></span><div><strong>Tudo em ordem</strong><small>Uma rotina mais simples</small></div></div>
          <div className={styles.visualOrb} />
        </div>
      </section>

      <section className={styles.accessSection} id="acessos">
        <div className={styles.sectionHeading}>
          <div><span className={styles.eyebrow}>ÁREA DE ACESSO</span><h2>Como deseja entrar?</h2><p>Selecione o perfil correspondente à sua função na escola.</p></div>
          <span className={styles.secureNote}><Icon name="shield" size={16} /> Acesso por perfil</span>
        </div>

        <div className={styles.roleGrid}>
          <button className={styles.roleCard} onClick={() => enterDemo("admin")}>
            <span className={styles.roleIcon}><Icon name="shield" size={25} /></span>
            <span className={styles.roleCardTitle}>Administrador</span>
            <span className={styles.roleDescription}>Gestão do sistema, usuários, espaços e acompanhamento geral.</span>
            <span className={styles.roleAction}>Acessar demonstração <Icon name="chevron" size={16} /></span>
          </button>
          <button className={styles.roleCard} onClick={() => enterDemo("teacher")}>
            <span className={styles.roleIcon}><Icon name="graduation" size={25} /></span>
            <span className={styles.roleCardTitle}>Professor</span>
            <span className={styles.roleDescription}>Área do professor para consultar horários e organizar reservas.</span>
            <span className={styles.roleAction}>Acessar demonstração <Icon name="chevron" size={16} /></span>
          </button>
          <button className={styles.roleCard} onClick={() => enterDemo("librarian")}>
            <span className={styles.roleIcon}><Icon name="book" size={25} /></span>
            <span className={styles.roleCardTitle}>Bibliotecário</span>
            <span className={styles.roleDescription}>Gestão do acervo, alunos, empréstimos e devoluções.</span>
            <span className={styles.roleAction}>Acessar demonstração <Icon name="chevron" size={16} /></span>
          </button>
        </div>
      </section>

      <footer className={styles.landingFooter}>
        <span>Agenda Felício</span><span>Escola Estadual Felício Pereira de Araújo</span><span>Projeto em desenvolvimento</span>
      </footer>
    </main>
  );
}

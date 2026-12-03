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


function SectionTitle({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: string }) {
  return <div className={styles.sectionTitle}><div><span className={styles.eyebrow}>{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>{action && <button className={styles.primaryAction} type="button"><Icon name="plus" size={16}/>{action}</button>}</div>;
}

function AdminOverview() {
  const bars = [38, 54, 46, 72, 61, 88, 68];
  return <div className={styles.roleContent}>
    <div className={styles.adminStats}>
      <article className={styles.statFeature}><span className={styles.statIcon}><Icon name="users" size={19}/></span><small>USUÁRIOS CADASTRADOS</small><strong>128</strong><span>Exemplo ilustrativo</span></article>
      <article className={styles.statFeature}><span className={styles.statIcon}><Icon name="calendar" size={19}/></span><small>RESERVAS NO MÊS</small><strong>46</strong><span>Exemplo ilustrativo</span></article>
      <article className={styles.statFeature}><span className={styles.statIcon}><Icon name="building" size={19}/></span><small>ESPAÇOS ATIVOS</small><strong>08</strong><span>Exemplo ilustrativo</span></article>
      <article className={styles.statFeature}><span className={styles.statIcon}><Icon name="book" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>32</strong><span>Exemplo ilustrativo</span></article>
    </div>
    <div className={styles.adminAnalytics}>
      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><span className={styles.eyebrow}>MOVIMENTAÇÃO DA PLATAFORMA</span><h2>Acessos ao longo da semana</h2></div><span className={styles.chartBadge}>Demonstração</span></div>
        <div className={styles.chartSummary}><strong>342</strong><span>acessos ilustrativos nesta semana</span></div>
        <div className={styles.barChart} role="img" aria-label="Gráfico demonstrativo de acessos de segunda a domingo">{bars.map((height, index) => <div className={styles.barColumn} key={index}><div className={styles.barTrack}><i style={{height: height + "%"}}/></div><span>{["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"][index]}</span></div>)}</div>
        <p className={styles.chartFootnote}>Os valores são fictícios e serão substituídos por métricas reais quando a plataforma registrar acessos.</p>
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><span className={styles.eyebrow}>ATIVIDADE RECENTE</span><h2>Movimentações</h2></div><Icon name="clock" size={18}/></div>
        <ul className={styles.activityList}>
          <li><span className={styles.activityDot}/><div><strong>Nova reserva registrada</strong><small>Sala de vídeo · Exemplo</small></div><time>Hoje</time></li>
          <li><span className={`${styles.activityDot} ${styles.mint}`}/><div><strong>Usuário adicionado</strong><small>Professor · Exemplo</small></div><time>Ontem</time></li>
          <li><span className={`${styles.activityDot} ${styles.violet}`}/><div><strong>Empréstimo atualizado</strong><small>Biblioteca · Exemplo</small></div><time>Ontem</time></li>
        </ul>
      </section>
    </div>
    <div className={styles.adminBottomGrid}>
      <section className={styles.panel}><span className={styles.eyebrow}>DISTRIBUIÇÃO</span><h2>Usuários por perfil</h2><div className={styles.distribution}><div><span>Professores</span><strong>74</strong><i><b style={{width:"58%"}}/></i></div><div><span>Alunos</span><strong>48</strong><i><b style={{width:"38%"}}/></i></div><div><span>Bibliotecários</span><strong>06</strong><i><b style={{width:"18%"}}/></i></div></div><small className={styles.demoCaption}>Números ilustrativos para apresentação do layout.</small></section>
      <section className={styles.panel}><span className={styles.eyebrow}>ATENÇÃO</span><h2>Pontos para acompanhar</h2><div className={styles.attentionItem}><Icon name="calendar" size={18}/><span><strong>Reservas</strong><small>Consulte conflitos e próximos horários.</small></span><Icon name="chevron" size={15}/></div><div className={styles.attentionItem}><Icon name="book" size={18}/><span><strong>Biblioteca</strong><small>Acompanhe devoluções pendentes.</small></span><Icon name="chevron" size={15}/></div></section>
    </div>
  </div>;
}

function AdminUsers() {
  return <div className={styles.roleContent}><SectionTitle eyebrow="GESTÃO DE ACESSO" title="Usuários" description="Organize as contas e os perfis que utilizam a Agenda Felício." action="Novo usuário"/><div className={styles.filterRow}><div className={styles.searchBox}><Icon name="users" size={17}/><input aria-label="Buscar usuário" placeholder="Buscar por nome ou usuário"/></div><span className={styles.filterChip}>Todos os perfis⌄</span><span className={styles.filterChip}>Todos os status⌄</span></div><div className={styles.panel}><div className={styles.tableHeading}><div><strong>Contas da plataforma</strong><small>Exemplos de registros — ainda não são dados reais</small></div><span className={styles.chartBadge}>Demonstração</span></div><div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>USUÁRIO</th><th>PERFIL</th><th>SITUAÇÃO</th><th>ACESSO</th></tr></thead><tbody><tr><td><strong>Maria Oliveira</strong><small>maria.oliveira</small></td><td>Professor</td><td><span className={styles.statusActive}>Ativo</span></td><td>Conta individual</td></tr><tr><td><strong>João Santos</strong><small>joao.santos</small></td><td>Bibliotecário</td><td><span className={styles.statusActive}>Ativo</span></td><td>Conta individual</td></tr><tr><td><strong>Ana Costa</strong><small>ana.costa</small></td><td>Professor</td><td><span className={styles.statusPending}>Troca de senha</span></td><td>Primeiro acesso</td></tr></tbody></table></div></div><div className={styles.infoStrip}><Icon name="lock" size={18}/><span>As contas de professores e bibliotecários serão individuais, criadas pelo administrador e com troca obrigatória da senha inicial.</span></div></div>;
}

function AdminSpaces() {
  const spaces = [{name:"Sala de informática",type:"Tecnologia",icon:"monitor",status:"Ativo",capacity:"30 pessoas"},{name:"Sala de vídeo",type:"Multimídia",icon:"presentation",status:"Ativo",capacity:"35 pessoas"},{name:"Laboratório de ciências",type:"Ciências",icon:"flask",status:"Ativo",capacity:"28 pessoas"},{name:"Biblioteca",type:"Leitura",icon:"book",status:"Ativo",capacity:"40 pessoas"}];
  return <div className={styles.roleContent}><SectionTitle eyebrow="ESTRUTURA ESCOLAR" title="Espaços" description="Gerencie os ambientes disponíveis para agendamento na escola." action="Adicionar espaço"/><div className={styles.spaceGrid}>{spaces.map((space)=><article className={styles.spaceCard} key={space.name}><span className={styles.spaceIcon}><Icon name={space.icon} size={22}/></span><span className={styles.statusActive}>{space.status}</span><h3>{space.name}</h3><p>{space.type} · {space.capacity}</p><div><span>Disponibilidade</span><strong>Configuração pendente</strong></div></article>)}</div><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Os espaços e horários exibidos são exemplos de interface. A configuração real será cadastrada pelo administrador.</span></div></div>;
}

function AdminReservations() {
  return <div className={styles.roleContent}><SectionTitle eyebrow="AGENDA ESCOLAR" title="Reservas" description="Acompanhe os agendamentos dos espaços em um único lugar."/><div className={styles.reservationSummary}><div><small>HOJE</small><strong>04</strong><span>reservas ilustrativas</span></div><div><small>PRÓXIMOS 7 DIAS</small><strong>18</strong><span>reservas ilustrativas</span></div><div><small>ESPAÇOS UTILIZADOS</small><strong>03</strong><span>exemplo demonstrativo</span></div></div><div className={styles.panel}><div className={styles.tableHeading}><div><strong>Agendamentos recentes</strong><small>Dados fictícios para demonstrar a organização</small></div><span className={styles.chartBadge}>Demonstração</span></div><div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>ESPAÇO</th><th>RESPONSÁVEL</th><th>DATA</th><th>HORÁRIO</th><th>SITUAÇÃO</th></tr></thead><tbody><tr><td><strong>Sala de vídeo</strong></td><td>Maria Oliveira</td><td>04/12/2026</td><td>08:00–09:40</td><td><span className={styles.statusActive}>Confirmada</span></td></tr><tr><td><strong>Sala de informática</strong></td><td>João Pereira</td><td>04/12/2026</td><td>10:00–11:40</td><td><span className={styles.statusPending}>Pendente</span></td></tr><tr><td><strong>Laboratório</strong></td><td>Ana Costa</td><td>05/12/2026</td><td>13:00–14:40</td><td><span className={styles.statusActive}>Confirmada</span></td></tr></tbody></table></div></div></div>;
}

function AdminLibrary() {
  return <div className={styles.roleContent}><SectionTitle eyebrow="ACOMPANHAMENTO DA BIBLIOTECA" title="Biblioteca" description="Visão administrativa dos empréstimos, devoluções e avisos."/><div className={styles.adminStats}><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="book" size={19}/></span><small>LIVROS CADASTRADOS</small><strong>—</strong><span>Sem banco conectado</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="arrow" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>—</strong><span>Sem banco conectado</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="clock" size={19}/></span><small>DEVOLUÇÕES PENDENTES</small><strong>—</strong><span>Sem banco conectado</span></article></div><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Os indicadores reais aparecerão quando o módulo de biblioteca e o banco de dados forem implementados.</span></div></div>;
}

function AdminSettings() {
  const groups = [
    { icon: "users", title: "Contas e permissões", text: "Criar usuários, definir perfis, redefinir senhas temporárias e revisar acessos." },
    { icon: "building", title: "Dados da escola", text: "Nome da instituição, identificação e informações exibidas na plataforma." },
    { icon: "calendar", title: "Regras de agendamento", text: "Antecedência, duração dos períodos, limites e regras para cancelamento." },
    { icon: "clock", title: "Funcionamento dos espaços", text: "Dias da semana, horários de abertura e intervalos de cada ambiente." },
    { icon: "bell", title: "Notificações", text: "Avisos de reservas, alterações, devoluções e comunicados internos." },
    { icon: "book", title: "Parâmetros da biblioteca", text: "Prazos padrão, avisos de atraso e organização do acervo." },
    { icon: "shield", title: "Segurança e auditoria", text: "Histórico de ações, sessões e controles de acesso por perfil." },
    { icon: "info", title: "Manutenção e dados", text: "Estado da conexão, rotina de manutenção e cópias de segurança." },
  ];
  return <div className={styles.roleContent}>
    <SectionTitle eyebrow="CONTROLE DA PLATAFORMA" title="Configurações" description="Centralize as regras e preferências que mantêm a Agenda Felício organizada."/>
    <div className={styles.settingsIntro}><strong>Configurações gerais</strong><span>As opções abaixo representam as áreas que serão configuráveis pelo administrador. Os controles serão ativados quando os módulos estiverem conectados.</span></div>
    <div className={styles.settingsGrid}>{groups.map((item)=><article className={styles.settingCard} key={item.title}><span><Icon name={item.icon} size={20}/></span><div><strong>{item.title}</strong><p>{item.text}</p></div><Icon name="chevron" size={17}/></article>)}</div>
    <div className={styles.infoStrip}><Icon name="lock" size={18}/><span>Alterações administrativas deverão ficar registradas para permitir consulta posterior. Nenhuma dessas configurações altera dados reais nesta demonstração.</span></div>
  </div>;
}

function TeacherOverview() {
  return <div className={styles.roleContent}>
    <div className={styles.teacherWelcome}><div><span className={styles.eyebrow}>SUA ROTINA ESCOLAR</span><h2>Organize suas próximas atividades.</h2><p>Acompanhe suas reservas, consulte a disponibilidade dos ambientes e planeje suas aulas com antecedência.</p></div><span className={styles.teacherIllustration}><Icon name="calendar" size={38}/></span></div>
    <div className={styles.teacherQuickGrid}>
      <article><span><Icon name="calendar" size={19}/></span><small>RESERVAS FUTURAS</small><strong>—</strong><p>Agendamentos vinculados à sua conta</p></article>
      <article><span><Icon name="clock" size={19}/></span><small>PRÓXIMO HORÁRIO</small><strong>—</strong><p>Espaço, data e horário da próxima reserva</p></article>
      <article><span><Icon name="building" size={19}/></span><small>ESPAÇOS DISPONÍVEIS</small><strong>Consultar</strong><p>Confira a agenda antes de solicitar</p></article>
    </div>
    <div className={styles.teacherBottomGrid}>
      <CalendarPanel/>
      <section className={styles.panel}><span className={styles.eyebrow}>PRÓXIMOS PASSOS</span><h2>Atalhos da sua agenda</h2>
        <div className={styles.teacherTask}><span className={styles.taskNumber}>01</span><div><strong>Solicitar uma reserva</strong><small>Escolha o espaço, a data, o horário e informe a finalidade.</small></div><Icon name="chevron" size={16}/></div>
        <div className={styles.teacherTask}><span className={styles.taskNumber}>02</span><div><strong>Acompanhar solicitações</strong><small>Consulte o andamento, confirmação ou cancelamento das reservas.</small></div><Icon name="chevron" size={16}/></div>
        <div className={styles.teacherTask}><span className={styles.taskNumber}>03</span><div><strong>Ver disponibilidade</strong><small>Confira os horários ocupados e livres por espaço.</small></div><Icon name="chevron" size={16}/></div>
      </section>
    </div>
    <section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>LEMBRETES</span><h2>Antes de reservar</h2></div><Icon name="info" size={18}/></div><div className={styles.teacherReminderGrid}><div><strong>Confira o horário</strong><p>Verifique se o espaço está livre no período desejado.</p></div><div><strong>Informe a finalidade</strong><p>Descreva a atividade para facilitar a organização da escola.</p></div><div><strong>Acompanhe a resposta</strong><p>Consulte suas reservas para verificar a situação da solicitação.</p></div></div></section>
  </div>;
}

function TeacherReservations({ title }: { title: string }) {
  return <div className={styles.roleContent}><SectionTitle eyebrow="ORGANIZAÇÃO DE ESPAÇOS" title={title} description={title === "Nova reserva" ? "A solicitação será conectada ao calendário e às regras de disponibilidade." : "Consulte seus agendamentos e acompanhe cada solicitação."} action={title === "Nova reserva" ? undefined : undefined}/>{title === "Nova reserva" ? <div className={styles.bookingForm}><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Prévia do formulário. O envio de reservas será habilitado após a implementação das regras e do banco de dados.</span></div><label>Espaço escolar<select defaultValue=""><option value="" disabled>Selecione um espaço</option><option>Sala de informática</option><option>Sala de vídeo</option><option>Laboratório de ciências</option></select></label><div className={styles.formTwoColumns}><label>Data<input type="date"/></label><label>Horário<select defaultValue=""><option value="" disabled>Selecione um horário</option><option>08:00–09:40</option><option>10:00–11:40</option><option>13:00–14:40</option></select></label></div><label>Finalidade<textarea rows={3} placeholder="Descreva brevemente a atividade."/></label><button type="button" className={styles.primaryAction} disabled>Enviar solicitação (em breve)</button></div> : <div className={styles.panel}><div className={styles.tableHeading}><div><strong>{title}</strong><small>Os registros serão exibidos após a conexão com o banco.</small></div><span className={styles.chartBadge}>Sem dados reais</span></div><div className={styles.emptyState}><span className={styles.emptyIcon}><Icon name="calendar" size={26}/></span><h3>Nenhuma reserva conectada</h3><p>Quando o módulo de agendamento estiver integrado, suas solicitações aparecerão aqui.</p></div></div>}</div>;
}

function TeacherAvailability() {
  return <div className={styles.roleContent}><SectionTitle eyebrow="CONSULTA DE HORÁRIOS" title="Disponibilidade" description="Confira a ocupação dos espaços antes de solicitar uma reserva."/><div className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>AGENDA DOS ESPAÇOS</span><h2>Calendário de disponibilidade</h2></div><span className={styles.chartBadge}>Prévia</span></div><CalendarPanel/><div className={styles.availabilityLegend}><span><i className={styles.legendOccupied}/> Horário ocupado</span><span><i className={styles.legendSelected}/> Data selecionada</span><span><i className={styles.legendFree}/> Disponibilidade a consultar</span></div></div></div>;
}

function LibrarianOverview() {
  return <div className={styles.roleContent}>
    <div className={styles.libraryWelcome}><div><span className={styles.eyebrow}>BIBLIOTECA ESCOLAR</span><h2>Uma visão completa da rotina da biblioteca.</h2><p>Organize o acervo, acompanhe os empréstimos e mantenha o histórico de atendimento aos alunos em um só lugar.</p></div><span><Icon name="book" size={39}/></span></div>
    <div className={styles.libraryStats}>
      <article><span><Icon name="book" size={19}/></span><small>TÍTULOS NO ACERVO</small><strong>—</strong><p>Livros cadastrados</p></article>
      <article><span><Icon name="arrow" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>—</strong><p>Livros com alunos</p></article>
      <article><span><Icon name="clock" size={19}/></span><small>DEVOLUÇÕES ATRASADAS</small><strong>—</strong><p>Precisam de acompanhamento</p></article>
      <article><span><Icon name="bell" size={19}/></span><small>AVISOS REGISTRADOS</small><strong>—</strong><p>Histórico compartilhado</p></article>
    </div>
    <div className={styles.libraryOverviewGrid}>
      <section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>FLUXO DE ATENDIMENTO</span><h2>Atalhos de trabalho</h2></div></div>
        <div className={styles.libraryWorkflow}><div><span>1</span><strong>Localizar aluno</strong><small>Consulte por série, turma e nome.</small></div><div><span>2</span><strong>Selecionar livro</strong><small>Confira o cadastro e a disponibilidade.</small></div><div><span>3</span><strong>Registrar empréstimo</strong><small>Defina a data prevista de devolução.</small></div><div><span>4</span><strong>Acompanhar retorno</strong><small>Registre devolução ou novo aviso.</small></div></div>
      </section>
      <section className={styles.panel}><span className={styles.eyebrow}>ACOMPANHAMENTO</span><h2>O que merece atenção</h2>
        <div className={styles.libraryAlert}><Icon name="clock" size={18}/><div><strong>Devoluções próximas ou atrasadas</strong><small>Consulte os empréstimos e registre os avisos necessários.</small></div></div>
        <div className={styles.libraryAlert}><Icon name="bell" size={18}/><div><strong>Histórico de avisos</strong><small>Todos os bibliotecários consultam os mesmos registros.</small></div></div>
        <div className={styles.libraryAlert}><Icon name="users" size={18}/><div><strong>Cadastro de alunos</strong><small>Organizado por série e turma, com ficha individual.</small></div></div>
      </section>
    </div>
    <section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>MÓDULOS DA BIBLIOTECA</span><h2>Rotina completa</h2></div><span className={styles.chartBadge}>Prévia visual</span></div>
      <div className={styles.libraryShortcuts}><div><Icon name="book" size={20}/><strong>Acervo</strong><small>Cadastro, consulta e situação dos exemplares.</small></div><div><Icon name="users" size={20}/><strong>Alunos</strong><small>Listagem por série e turma e ficha individual.</small></div><div><Icon name="arrow" size={20}/><strong>Empréstimos</strong><small>Aluno, livro e data prevista de devolução.</small></div><div><Icon name="check" size={20}/><strong>Devoluções</strong><small>Registro automático de data e hora e correções auditadas.</small></div><div><Icon name="bell" size={20}/><strong>Avisos</strong><small>Novo aviso e histórico de cada comunicação.</small></div>
      </div>
    </section>
    <div className={styles.infoStrip}><Icon name="info" size={18}/><span>Os bibliotecários possuem contas individuais, mas compartilham o mesmo painel, acervo, empréstimos e notificações. Os dados exibidos aqui ainda são demonstrativos.</span></div>
  </div>;
}

function LibrarianSection({ title }: { title: string }) {
  const descriptions: Record<string,string> = { "Acervo":"Cadastre livros, consulte títulos e acompanhe a situação dos exemplares.", "Alunos":"Consulte as turmas e séries e abra a ficha individual de cada aluno.", "Empréstimos":"Registre o aluno, o livro emprestado e a data prevista para devolução.", "Devoluções":"Registre a devolução com data e hora automáticas; correções devem preservar o registro original, a alteração e o responsável.", "Avisos":"Registre avisos de devolução e consulte o histórico, inclusive avisos anteriores." };
  const icon = title === "Acervo" ? "book" : title === "Alunos" ? "users" : title === "Avisos" ? "bell" : title === "Devoluções" ? "check" : "arrow";
  const sampleRows: Record<string, {head:string[]; rows:string[][]}> = {
    "Acervo": {head:["LIVRO","AUTOR","IDENTIFICAÇÃO","SITUAÇÃO"],rows:[["O Pequeno Príncipe","Antoine de Saint-Exupéry","Exemplar demonstrativo","Disponível"],["Dom Casmurro","Machado de Assis","Exemplar demonstrativo","Emprestado"],["A Bolsa Amarela","Lygia Bojunga","Exemplar demonstrativo","Disponível"]]},
    "Alunos": {head:["ALUNO","SÉRIE","TURMA","FICHA"],rows:[["Ana Souza","2º ano","Azul","Consultar"],["Pedro Lima","1º ano","Verde","Consultar"],["Mariana Alves","3º ano","Azul","Consultar"]]},
    "Empréstimos": {head:["ALUNO","LIVRO","EMPRÉSTIMO","DEVOLUÇÃO PREVISTA"],rows:[["Ana Souza","Dom Casmurro","01/12/2026","08/12/2026"],["Pedro Lima","A Bolsa Amarela","02/12/2026","09/12/2026"],["Mariana Alves","O Pequeno Príncipe","03/12/2026","10/12/2026"]]},
    "Devoluções": {head:["ALUNO","LIVRO","DEVOLVIDO EM","REGISTRO"],rows:[["Pedro Lima","A Bolsa Amarela","03/12/2026 · 14:20","Original preservado"],["Ana Souza","Outro título","02/12/2026 · 10:05","Sem correção"]]},
    "Avisos": {head:["ALUNO","LIVRO","AVISO","SITUAÇÃO"],rows:[["Ana Souza","Dom Casmurro","1º aviso · 09/12/2026","Registrado"],["Pedro Lima","Livro demonstrativo","2º aviso · 02/12/2026","Histórico"]]},
  };
  const data = sampleRows[title];
  return <div className={styles.roleContent}><SectionTitle eyebrow="GESTÃO DA BIBLIOTECA" title={title} description={descriptions[title]} action={title === "Acervo" ? "Adicionar livro" : title === "Alunos" ? "Cadastrar aluno" : title === "Empréstimos" ? "Novo empréstimo" : title === "Avisos" ? "Registrar aviso" : undefined}/>
    {title === "Alunos" && <div className={styles.gradeGrid}><div><strong>1º ano</strong><span>Turmas cadastradas</span></div><div><strong>2º ano</strong><span>Turmas cadastradas</span></div><div><strong>3º ano</strong><span>Turmas cadastradas</span></div></div>}
    {title === "Empréstimos" && <div className={styles.infoStrip}><Icon name="calendar" size={18}/><span>A data prevista de devolução é definida pelo bibliotecário no momento de cada empréstimo.</span></div>}
    {title === "Devoluções" && <div className={styles.infoStrip}><Icon name="shield" size={18}/><span>O registro guarda a data original, a data corrigida quando houver, quem realizou a correção e o histórico da operação.</span></div>}
    <div className={styles.panel}><div className={styles.tableHeading}><div><strong>{title} recentes</strong><small>Registros ilustrativos para demonstrar a organização da tela.</small></div><span className={styles.chartBadge}>Demonstração</span></div><div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr>{data.head.map((h)=><th key={h}>{h}</th>)}</tr></thead><tbody>{data.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{j===0?<strong>{cell}</strong>:cell}</td>)}</tr>)}</tbody></table></div></div>
    <div className={styles.infoStrip}><Icon name="info" size={18}/><span>{title === "Avisos" ? "Se o livro continuar sem devolução após um aviso, o bibliotecário poderá registrar outro sem apagar os anteriores. Todos os bibliotecários terão acesso ao histórico." : "Esta é uma prévia de interface. Cadastro, pesquisa, edição e gravação serão conectados ao banco de dados na próxima etapa."}</span></div>
  </div>;
}

function ActiveRoleContent({ role, menu }: { role: RoleKey; menu: string }) {
  if (role === "admin") {
    if (menu === "Visão geral") return <AdminOverview/>;
    if (menu === "Usuários") return <AdminUsers/>;
    if (menu === "Espaços") return <AdminSpaces/>;
    if (menu === "Reservas") return <AdminReservations/>;
    if (menu === "Biblioteca") return <AdminLibrary/>;
    return <AdminSettings/>;
  }
  if (role === "teacher") {
    if (menu === "Visão geral") return <TeacherOverview/>;
    if (menu === "Disponibilidade") return <TeacherAvailability/>;
    return <TeacherReservations title={menu}/>;
  }
  if (menu === "Visão geral") return <LibrarianOverview/>;
  return <LibrarianSection title={menu}/>;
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

            <ActiveRoleContent role={selectedRole!} menu={activeMenu} />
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

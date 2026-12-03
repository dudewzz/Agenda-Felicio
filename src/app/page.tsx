"use client";

import { useState } from "react";
import styles from "./page.module.css";

type RoleKey = "admin" | "teacher" | "librarian";
type MenuItem = { label: string; description: string; icon: string };

const roles: Record<RoleKey, {
  name: string;
  subtitle: string;
  menu: MenuItem[];
  summary: string;
  tasks: string[];
}> = {
  admin: {
    name: "Administrador",
    subtitle: "Administração",
    summary: "Acompanhe a organização dos espaços, os usuários e o funcionamento da plataforma.",
    menu: [
      { label: "Visão geral", description: "Resumo da administração da plataforma.", icon: "⌂" },
      { label: "Usuários", description: "Cadastro e situação de alunos, professores e bibliotecários.", icon: "♙" },
      { label: "Espaços", description: "Cadastro dos ambientes e seus horários de funcionamento.", icon: "▦" },
      { label: "Reservas", description: "Consulta das solicitações e reservas dos espaços.", icon: "▣" },
      { label: "Biblioteca", description: "Acompanhamento do acervo e dos empréstimos.", icon: "▤" },
      { label: "Configurações", description: "Ajustes gerais da plataforma.", icon: "⚙" },
    ],
    tasks: ["Cadastrar e organizar os espaços", "Gerenciar os acessos da equipe", "Acompanhar reservas e biblioteca"],
  },
  teacher: {
    name: "Professor",
    subtitle: "Área do professor",
    summary: "Consulte os ambientes da escola e organize suas solicitações de reserva.",
    menu: [
      { label: "Visão geral", description: "Resumo da sua área de trabalho.", icon: "⌂" },
      { label: "Nova reserva", description: "Solicite o uso de um espaço escolar.", icon: "+" },
      { label: "Minhas reservas", description: "Consulte suas solicitações e reservas.", icon: "▣" },
      { label: "Disponibilidade", description: "Confira os horários dos ambientes.", icon: "◷" },
    ],
    tasks: ["Consultar os horários disponíveis", "Solicitar uma reserva", "Acompanhar o andamento dos pedidos"],
  },
  librarian: {
    name: "Bibliotecário",
    subtitle: "Biblioteca",
    summary: "Mantenha o acervo organizado e acompanhe empréstimos, devoluções e avisos.",
    menu: [
      { label: "Visão geral", description: "Resumo das atividades da biblioteca.", icon: "⌂" },
      { label: "Acervo", description: "Cadastro e consulta dos livros.", icon: "▤" },
      { label: "Alunos", description: "Cadastro e consulta dos alunos leitores.", icon: "♙" },
      { label: "Empréstimos", description: "Registro e acompanhamento dos empréstimos.", icon: "↗" },
      { label: "Devoluções", description: "Registro de devoluções e pendências.", icon: "✓" },
      { label: "Avisos", description: "Histórico de avisos enviados aos alunos.", icon: "!" },
    ],
    tasks: ["Manter os livros do acervo atualizados", "Registrar empréstimos e devoluções", "Acompanhar prazos e avisos"],
  },
};

const accessCards: { role: RoleKey; title: string; description: string; number: string }[] = [
  { role: "admin", title: "Administrador", description: "Gerenciamento da plataforma, dos usuários e dos espaços escolares.", number: "01" },
  { role: "teacher", title: "Professor", description: "Consulta de horários e solicitação de reservas dos ambientes.", number: "02" },
  { role: "librarian", title: "Bibliotecário", description: "Organização do acervo, empréstimos, devoluções e avisos.", number: "03" },
];

export default function Home() {
  const [selectedRole, setSelectedRole] = useState<RoleKey | null>(null);
  const [activeMenu, setActiveMenu] = useState("Visão geral");
  const role = selectedRole ? roles[selectedRole] : null;
  const activeItem = role?.menu.find((item) => item.label === activeMenu) ?? role?.menu[0];

  function enter(roleKey: RoleKey) {
    setSelectedRole(roleKey);
    setActiveMenu("Visão geral");
  }

  if (role && activeItem) {
    return (
      <main className={styles.appShell}>
        <aside className={styles.sidebar}>
          <button className={styles.brandButton} onClick={() => setSelectedRole(null)} aria-label="Voltar ao início">
            <span className={styles.brandMark}>AF</span>
            <span><strong>Agenda Felício</strong><small>Portal escolar</small></span>
          </button>
          <div className={styles.sideCaption}>MENU PRINCIPAL</div>
          <nav className={styles.navList} aria-label="Menu principal">
            {role.menu.map((item) => (
              <button key={item.label} className={activeMenu === item.label ? styles.navActive : styles.navItem} onClick={() => setActiveMenu(item.label)}>
                <span className={styles.navSymbol}>{item.icon}</span>{item.label}
              </button>
            ))}
          </nav>
          <div className={styles.sideBottom}>
            <div className={styles.sideSchool}>Escola Estadual<br />Felício Pereira de Araújo</div>
            <button className={styles.backLink} onClick={() => setSelectedRole(null)}>← Voltar à seleção de acesso</button>
          </div>
        </aside>

        <section className={styles.mainArea}>
          <header className={styles.appHeader}>
            <div className={styles.crumb}>Agenda Felício <span>/</span> {role.subtitle}</div>
            <div className={styles.headerUser}><span className={styles.demoLabel}>AMBIENTE DE DEMONSTRAÇÃO</span><span className={styles.userInitial}>{role.name.charAt(0)}</span></div>
          </header>

          <div className={styles.content}>
            <div className={styles.demoMessage}>Esta é uma versão de demonstração. Nenhuma informação é salva e os recursos ainda não estão conectados ao banco de dados.</div>
            <div className={styles.pageIntro}>
              <div><div className={styles.overline}>{role.subtitle}</div><h1>{activeItem.label === "Visão geral" ? "Sua área de trabalho" : activeItem.label}</h1><p>{activeItem.description}</p></div>
              <span className={styles.profileName}>{role.name}</span>
            </div>

            {activeItem.label === "Visão geral" ? (
              <div className={styles.overviewGrid}>
                <section className={styles.contentPanel}>
                  <div className={styles.panelTitle}><div><div className={styles.overline}>COMECE POR AQUI</div><h2>O que você pode fazer</h2></div></div>
                  <ul className={styles.taskList}>
                    {role.tasks.map((task, index) => <li key={task}><span>{String(index + 1).padStart(2, "0")}</span>{task}</li>)}
                  </ul>
                </section>
                <aside className={styles.contentPanel + " " + styles.statusPanel}>
                  <div className={styles.overline}>SITUAÇÃO DO PROJETO</div>
                  <h2>Estamos preparando o sistema</h2>
                  <p>As telas e os fluxos estão sendo construídos antes da integração com os dados reais da escola.</p>
                  <div className={styles.statusLine}><span /> Interface em desenvolvimento</div>
                </aside>
              </div>
            ) : (
              <section className={styles.contentPanel + " " + styles.sectionPlaceholder}>
                <div className={styles.overline}>ÁREA DO SISTEMA</div>
                <h2>{activeItem.label}</h2>
                <p>{activeItem.description}</p>
                <div className={styles.placeholderNote}>Esta tela será implementada na etapa correspondente. Por enquanto, a navegação está disponível apenas para validar a estrutura.</div>
              </section>
            )}
            <footer className={styles.appFooter}>Agenda Felício <span>·</span> Escola Estadual Felício Pereira de Araújo</footer>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.landing}>
      <header className={styles.siteHeader}>
        <a className={styles.brand} href="#inicio" aria-label="Agenda Felício">
          <span className={styles.brandMark}>AF</span>
          <span><strong>Agenda Felício</strong><small>PORTAL ESCOLAR</small></span>
        </a>
        <span className={styles.schoolName}>Escola Estadual Felício Pereira de Araújo</span>
      </header>

      <section className={styles.welcome} id="inicio">
        <div className={styles.welcomeCopy}>
          <div className={styles.overline}>UM ESPAÇO PARA A ROTINA ESCOLAR</div>
          <h1>Organizar a escola também é cuidar de quem <span>faz parte dela.</span></h1>
          <p>A Agenda Felício reúne em um só lugar a organização dos ambientes escolares e os serviços da biblioteca.</p>
          <a className={styles.textLink} href="#acessos">Acessar a plataforma <span>↓</span></a>
        </div>
        <div className={styles.welcomeAside}>
          <div className={styles.asideRule} />
          <p>Uma ferramenta pensada para facilitar tarefas do dia a dia, aproximar pessoas e aproveitar melhor os espaços da escola.</p>
          <div className={styles.asideSignature}>ESCOLA ESTADUAL FELÍCIO PEREIRA DE ARAÚJO</div>
        </div>
      </section>

      <section className={styles.accessSection} id="acessos">
        <div className={styles.sectionHead}>
          <div><div className={styles.overline}>ENTRADA NO SISTEMA</div><h2>Selecione seu perfil</h2><p>Escolha a área correspondente à sua função na escola.</p></div>
          <span className={styles.accessCount}>03 áreas de acesso</span>
        </div>
        <div className={styles.accessList}>
          {accessCards.map((card) => (
            <button key={card.role} className={styles.accessCard} onClick={() => enter(card.role)}>
              <span className={styles.cardNumber}>{card.number}</span>
              <span className={styles.cardText}><strong>{card.title}</strong><small>{card.description}</small></span>
              <span className={styles.cardArrow}>↗</span>
            </button>
          ))}
        </div>
      </section>

      <footer className={styles.siteFooter}><strong>Agenda Felício</strong><span>Projeto em desenvolvimento</span><span>Escola Estadual Felício Pereira de Araújo</span></footer>
    </main>
  );
}

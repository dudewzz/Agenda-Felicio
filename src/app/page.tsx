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
    shortName: "Direção escolar",
    eyebrow: "GESTÃO DA DIREÇÃO",
    icon: "settings",
    menu: [
      { label: "Visão geral", icon: "grid", description: "Resumo da plataforma e seus principais módulos." },
      { label: "Usuários", icon: "users", description: "Gerenciamento das contas e dos perfis da plataforma." },
      { label: "Turmas", icon: "users", description: "Cadastro das turmas por ano escolar." },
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
      { label: "Visão geral", icon: "grid", description: "Resumo dos empréstimos, devoluções e avisos." },
      { label: "Alunos", icon: "users", description: "Alunos organizados por ano e turma, com ficha individual." },
      { label: "Empréstimos", icon: "arrow", description: "Acompanhamento dos empréstimos registrados nas fichas." },
      { label: "Devoluções", icon: "check", description: "Registro e consulta das devoluções pendentes." },
      { label: "Avisos", icon: "bell", description: "Registro e histórico compartilhado dos avisos." },
    ],
    metrics: [
      { label: "Alunos cadastrados", value: "—", detail: "Aguardando conexão com dados", icon: "users" },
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

const demoBookings=[{date:"2026-12-04",time:"07:00–07:50",space:"Sala de informática",teacher:"João Pereira",purpose:"Aula de informática"},{date:"2026-12-04",time:"08:40–09:30",space:"Sala de vídeo",teacher:"Maria Oliveira",purpose:"Atividade pedagógica"},{date:"2026-12-05",time:"13:00–13:50",space:"Laboratório de ciências",teacher:"Ana Costa",purpose:"Pesquisa orientada"}];
function calendarDate(year:number,month:number,day:number) { return [year,String(month+1).padStart(2,"0"),String(day).padStart(2,"0")].join("-"); }

function CalendarPanel({space="Todos os espaços",onDateChange,initialDate}:{space?:string;onDateChange?:(date:string)=>void;initialDate?:string} = {}) {
  const [month, setMonth] = useState(() => { const d=initialDate?new Date(initialDate+"T12:00:00"):new Date();return new Date(d.getFullYear(),d.getMonth(),1); });
  const [selectedDay, setSelectedDay] = useState(() => initialDate?new Date(initialDate+"T12:00:00").getDate():new Date().getDate());
  const monthLabel = month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const bookings=demoBookings.filter(item=>space==="Todos os espaços"||item.space===space);
  const occupiedDays=bookings.filter(item=>item.date.startsWith(calendarDate(month.getFullYear(),month.getMonth(),1).slice(0,7)+"-")).map(item=>Number(item.date.slice(-2)));
  const cells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  const selectedDate = new Date(month.getFullYear(), month.getMonth(), selectedDay);
  const formattedSelectedDate = selectedDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
  const selectedBookings=bookings.filter(item=>item.date===calendarDate(month.getFullYear(),month.getMonth(),selectedDay));

  function changeMonth(direction: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + direction, 1);
    setMonth(next);
    setSelectedDay(1);
    onDateChange?.(calendarDate(next.getFullYear(),next.getMonth(),1));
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
            onClick={() => {setSelectedDay(day);onDateChange?.(calendarDate(month.getFullYear(),month.getMonth(),day));}}
            aria-pressed={selectedDay===day}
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
      {selectedBookings.length>0&&<div className={styles.availabilityList}>{selectedBookings.map(item=><article className={styles.availabilityCard} key={item.date+item.time+item.space}><div className={styles.availabilityTime}><strong>{item.time}</strong></div><div className={styles.availabilityDetails}><strong>{item.teacher}</strong><span>{item.space}</span><small>{item.purpose}</small></div></article>)}</div>}
    </section>
  );
}


function SectionTitle({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: string }) {
  return <div className={styles.sectionTitle}><div><span className={styles.eyebrow}>{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>{action && <button className={styles.primaryAction} type="button"><Icon name="plus" size={16}/>{action}</button>}</div>;
}

function AdminOverview({ setActiveMenu }: { setActiveMenu:(menu:string)=>void }) {
 const bars=[38,54,46,72,61,88,68];
 return <div className={styles.roleContent}><div className={styles.adminStats}>
 <article className={styles.statFeature}><span className={styles.statIcon}><Icon name="users" size={19}/></span><small>USUÁRIOS CADASTRADOS</small><strong>128</strong><span>Exemplo ilustrativo</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="calendar" size={19}/></span><small>RESERVAS NO MÊS</small><strong>46</strong><span>Exemplo ilustrativo</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="building" size={19}/></span><small>ESPAÇOS ATIVOS</small><strong>08</strong><span>Exemplo ilustrativo</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="book" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>32</strong><span>Exemplo ilustrativo</span></article></div>
 <div className={styles.adminAnalytics}><section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>MOVIMENTAÇÃO DA PLATAFORMA</span><h2>Acessos ao longo da semana</h2></div><span className={styles.chartBadge}>Demonstração</span></div><div className={styles.chartSummary}><strong>342</strong><span>acessos ilustrativos nesta semana</span></div><div className={styles.barChart} role="img" aria-label="Gráfico demonstrativo de acessos de segunda a domingo">{bars.map((height,index)=><div className={styles.barColumn} key={index}><div className={styles.barTrack}><i style={{height:height+"%"}}/></div><span>{["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"][index]}</span></div>)}</div><p className={styles.chartFootnote}>Os valores são fictícios e serão substituídos por métricas reais quando a plataforma registrar acessos.</p></section><section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>ATIVIDADE RECENTE</span><h2>Movimentações</h2></div><Icon name="clock" size={18}/></div><ul className={styles.activityList}><li><span className={styles.activityDot}/><div><strong>Nova reserva registrada</strong><small>Sala de vídeo · Exemplo</small></div><time>Hoje</time></li><li><span className={styles.activityDot}/><div><strong>Usuário adicionado</strong><small>Professor · Exemplo</small></div><time>Ontem</time></li><li><span className={styles.activityDot}/><div><strong>Empréstimo atualizado</strong><small>Biblioteca · Exemplo</small></div><time>Ontem</time></li></ul></section></div>
 <div className={styles.adminBottomGrid}><section className={styles.panel}><span className={styles.eyebrow}>DISTRIBUIÇÃO</span><h2>Usuários por perfil</h2><div className={styles.distribution}><div><span>Professores</span><strong>74</strong><i><b style={{width:"58%"}}/></i></div><div><span>Alunos</span><strong>48</strong><i><b style={{width:"38%"}}/></i></div><div><span>Bibliotecários</span><strong>06</strong><i><b style={{width:"18%"}}/></i></div></div><small className={styles.demoCaption}>Números ilustrativos para apresentação do layout.</small></section><section className={styles.panel}><span className={styles.eyebrow}>ATENÇÃO</span><h2>Pontos para acompanhar</h2><button type="button" className={styles.attentionItem} onClick={()=>setActiveMenu("Reservas")}><Icon name="calendar" size={18}/><span><strong>Reservas</strong><small>Abrir a gestão de reservas.</small></span><Icon name="chevron" size={15}/></button><button type="button" className={styles.attentionItem} onClick={()=>setActiveMenu("Biblioteca")}><Icon name="book" size={18}/><span><strong>Biblioteca</strong><small>Abrir o acompanhamento da biblioteca.</small></span><Icon name="chevron" size={15}/></button></section></div></div>;
}

function AdminUsers() {
 const [showForm,setShowForm]=useState(false),[name,setName]=useState(""),[role,setRole]=useState("Professor"),[search,setSearch]=useState("");
 const [created,setCreated]=useState<{name:string;key:string}|null>(null);
 const [users,setUsers]=useState([{name:"Maria Oliveira",role:"Professor",status:"Ativo",access:"Conta individual"},{name:"João Santos",role:"Bibliotecário",status:"Ativo",access:"Conta individual"},{name:"Ana Costa",role:"Professor",status:"Troca de senha",access:"Primeiro acesso"}]);
 function createUser(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!name.trim())return;const key="AF-"+Math.random().toString(36).slice(2,6).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();setUsers(old=>[...old,{name:name.trim(),role,status:"Aguardando primeiro acesso",access:"Chave inicial criada"}]);setCreated({name:name.trim(),key});setName("");setShowForm(false);}
 const visible=users.filter(user=>(user.name+" "+user.role).toLowerCase().includes(search.toLowerCase()));
 return <div className={styles.roleContent}><SectionTitle eyebrow="GESTÃO DE ACESSO" title="Usuários" description="Cadastre professores e bibliotecários e gere uma chave inicial individual."/><div className={styles.sectionActionRow}><button className={styles.primaryAction} type="button" onClick={()=>{setShowForm(v=>!v);setCreated(null);}}><Icon name="plus" size={16}/> Novo usuário</button></div>
 {showForm&&<form className={styles.inlineEditor} onSubmit={createUser}><h3>Criar conta individual</h3><label>Nome completo<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Nome completo"/></label><label>Perfil<select value={role} onChange={e=>setRole(e.target.value)}><option>Professor</option><option>Bibliotecário</option></select></label><p>Uma chave inicial individual será gerada para o primeiro acesso. No sistema conectado, ela deverá ser de uso único e exigir troca de senha.</p><div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setShowForm(false)}>Cancelar</button><button className={styles.primaryAction}>Criar usuário e chave</button></div></form>}
 {created&&<div className={styles.generatedKey}><div><strong>Chave inicial para {created.name}</strong><small>Chave demonstrativa — não é uma credencial válida de acesso.</small></div><code>{created.key}</code><button type="button" className={styles.secondaryAction} onClick={()=>navigator.clipboard?.writeText(created.key)}>Copiar</button></div>}
 <div className={styles.filterRow}><div className={styles.searchBox}><Icon name="users" size={17}/><input placeholder="Buscar por nome ou perfil" value={search} onChange={e=>setSearch(e.target.value)}/></div><span className={styles.filterChip}>{visible.length} usuários</span></div><div className={styles.panel}><div className={styles.tableHeading}><div><strong>Contas da plataforma</strong><small>Dados de demonstração</small></div><span className={styles.chartBadge}>Protótipo</span></div><div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>USUÁRIO</th><th>PERFIL</th><th>SITUAÇÃO</th><th>ACESSO</th></tr></thead><tbody>{visible.map((user,index)=><tr key={user.name+index}><td><strong>{user.name}</strong></td><td>{user.role}</td><td><span className={user.status==="Ativo"?styles.statusActive:styles.statusPending}>{user.status}</span></td><td>{user.access}</td></tr>)}</tbody></table></div></div><div className={styles.infoStrip}><Icon name="lock" size={18}/><span>O cadastro e a chave são apenas demonstrativos nesta etapa. A criação segura de credenciais depende do serviço de autenticação e do banco.</span></div></div>;
}

function AdminClasses() {
 const [selectedYear,setSelectedYear]=useState("6º ano"),[selectedClass,setSelectedClass]=useState<string|null>(null),[showClass,setShowClass]=useState(false),[showStudent,setShowStudent]=useState(false),[className,setClassName]=useState(""),[studentName,setStudentName]=useState("");
 const [classes,setClasses]=useState<Record<string,string[]>>({"6º ano":["6º A","6º B"],"7º ano":["7º A"],"8º ano":[],"9º ano":[],"1º ano":["1º A","1º B"],"2º ano":["2º A"],"3º ano":["3º A"]});
 const [students,setStudents]=useState<Record<string,string[]>>({"6º A":["Lucas Almeida","Julia Martins"],"6º B":["Pedro Souza"],"7º A":["Mariana Costa"],"1º A":["Ana Oliveira"]});
 const groups=[{title:"Ensino Fundamental",years:["6º ano","7º ano","8º ano","9º ano"]},{title:"Ensino Médio",years:["1º ano","2º ano","3º ano"]}];
 function addClass(e:FormEvent<HTMLFormElement>){e.preventDefault();const value=className.trim().toUpperCase();if(!value)return;const label=selectedYear.replace(" ano","")+" "+value;setClasses(old=>({...old,[selectedYear]:[...(old[selectedYear]||[]),label]}));setClassName("");setShowClass(false);}
 function addStudent(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!selectedClass||!studentName.trim())return;setStudents(old=>({...old,[selectedClass]:[...(old[selectedClass]||[]),studentName.trim()]}));setStudentName("");setShowStudent(false);}
 return <div className={styles.roleContent}><SectionTitle eyebrow="ORGANIZAÇÃO ESCOLAR" title="Turmas" description="Escolha o ano, abra uma turma e organize os alunos."/>
 {!selectedClass?<><div className={styles.gradeManagement}>{groups.map(group=><section className={styles.panel} key={group.title}><span className={styles.eyebrow}>ANOS ESCOLARES</span><h2>{group.title}</h2><div className={styles.gradeManagementList}>{group.years.map(year=><button type="button" className={styles.gradeYearButton} key={year} onClick={()=>setSelectedYear(year)}><strong>{year}</strong><span>{(classes[year]||[]).length} turmas cadastradas</span><Icon name="chevron" size={15}/></button>)}</div></section>)}</div><section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>TURMAS CADASTRADAS</span><h2>{selectedYear}</h2></div><button className={styles.primaryAction} type="button" onClick={()=>setShowClass(true)}><Icon name="plus" size={15}/> Adicionar turma</button></div>{showClass&&<form className={styles.inlineEditor} onSubmit={addClass}><label>Identificação da turma<input value={className} onChange={e=>setClassName(e.target.value)} placeholder="Ex.: A, B ou C" required/></label><div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setShowClass(false)}>Cancelar</button><button className={styles.primaryAction}>Criar turma</button></div></form>}{(classes[selectedYear]||[]).length===0?<div className={styles.emptyState}><h3>Nenhuma turma cadastrada</h3><p>Adicione a primeira turma deste ano.</p></div>:<div className={styles.classChipGrid}>{(classes[selectedYear]||[]).map(item=><button type="button" className={styles.classChipButton} key={item} onClick={()=>setSelectedClass(item)}><strong>{item}</strong><small>{(students[item]||[]).length} alunos</small><Icon name="chevron" size={15}/></button>)}</div>}</section></>:<section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>{selectedYear.toUpperCase()}</span><h2>{selectedClass}</h2></div><button className={styles.secondaryAction} type="button" onClick={()=>setSelectedClass(null)}><Icon name="arrowLeft" size={15}/> Voltar às turmas</button></div><div className={styles.tableHeading}><div><strong>Alunos cadastrados</strong><small>Nome completo do aluno</small></div><button className={styles.primaryAction} type="button" onClick={()=>setShowStudent(true)}><Icon name="plus" size={15}/> Adicionar aluno</button></div>{showStudent&&<form className={styles.inlineEditor} onSubmit={addStudent}><label>Nome completo<input value={studentName} onChange={e=>setStudentName(e.target.value)} required/></label><div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setShowStudent(false)}>Cancelar</button><button className={styles.primaryAction}>Salvar aluno</button></div></form>}<div className={styles.studentList}>{(students[selectedClass]||[]).map((name,index)=><div key={name}><span>{index+1}</span><strong>{name}</strong></div>)}</div></section>}
 </div>;
}

function AdminSpaces() {
 const [spaces,setSpaces]=useState([{name:"Sala de informática",type:"Tecnologia",capacity:"30 pessoas"},{name:"Sala de vídeo",type:"Multimídia",capacity:"35 pessoas"},{name:"Laboratório de ciências",type:"Ciências",capacity:"28 pessoas"},{name:"Biblioteca",type:"Leitura",capacity:"40 pessoas"}]);
 const [adding,setAdding]=useState(false),[removing,setRemoving]=useState(false),[name,setName]=useState(""),[type,setType]=useState("Sala de aula"),[capacity,setCapacity]=useState("");
 function add(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!name.trim())return;setSpaces(old=>[...old,{name:name.trim(),type,capacity:capacity.trim()||"Não informada"}]);setName("");setCapacity("");setAdding(false);}
 return <div className={styles.roleContent}><SectionTitle eyebrow="ESTRUTURA ESCOLAR" title="Espaços" description="A escola pode cadastrar ou remover ambientes conforme sua estrutura."/><div className={styles.sectionActionRow}><button className={styles.primaryAction} type="button" onClick={()=>{setAdding(v=>!v);setRemoving(false);}}><Icon name="plus" size={15}/> Adicionar espaço</button><button className={styles.dangerAction} type="button" onClick={()=>{setRemoving(v=>!v);setAdding(false);}}><Icon name="minus" size={15}/> Remover espaço</button></div>{adding&&<form className={styles.inlineEditor} onSubmit={add}><h3>Adicionar espaço</h3><label>Nome<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Ex.: Sala de leitura"/></label><div className={styles.formTwoColumns}><label>Tipo<select value={type} onChange={e=>setType(e.target.value)}><option>Sala de aula</option><option>Tecnologia</option><option>Multimídia</option><option>Ciências</option><option>Leitura</option><option>Outro</option></select></label><label>Capacidade<input value={capacity} onChange={e=>setCapacity(e.target.value)} placeholder="Ex.: 30 pessoas"/></label></div><div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setAdding(false)}>Cancelar</button><button className={styles.primaryAction}>Salvar espaço</button></div></form>}{removing&&<div className={styles.inlineEditor}><h3>Remover espaço</h3><p>Selecione o ambiente que não existe mais na escola.</p>{spaces.map(space=><div className={styles.removeSpaceRow} key={space.name}><strong>{space.name}</strong><button type="button" className={styles.dangerAction} onClick={()=>setSpaces(old=>old.filter(item=>item.name!==space.name))}>Remover</button></div>)}</div>}<div className={styles.spaceGrid}>{spaces.map(space=><article className={styles.spaceCard} key={space.name}><span className={styles.spaceIcon}><Icon name="building" size={22}/></span><span className={styles.statusActive}>Ativo</span><h3>{space.name}</h3><p>{space.type} · {space.capacity}</p></article>)}</div><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Alterações locais de demonstração; a lista oficial será gravada no banco quando a integração for concluída.</span></div></div>;
}

function AdminReservations() {
 return <div className={styles.roleContent}><SectionTitle eyebrow="AGENDA ESCOLAR" title="Reservas" description="Acompanhe os agendamentos dos espaços em um único lugar."/><div className={styles.reservationSummary}><div><small>HOJE</small><strong>04</strong><span>reservas ilustrativas</span></div><div><small>PRÓXIMOS 7 DIAS</small><strong>18</strong><span>reservas ilustrativas</span></div><div><small>ESPAÇOS UTILIZADOS</small><strong>03</strong><span>exemplo demonstrativo</span></div></div><div className={styles.panel}><div className={styles.tableHeading}><div><strong>Agendamentos recentes</strong><small>Dados fictícios para demonstrar a organização</small></div><span className={styles.chartBadge}>Demonstração</span></div><div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>ESPAÇO</th><th>RESPONSÁVEL</th><th>DATA</th><th>HORÁRIO</th><th>SITUAÇÃO</th></tr></thead><tbody><tr><td><strong>Sala de vídeo</strong></td><td>Maria Oliveira</td><td>04/12/2026</td><td>08:00–08:50</td><td><span className={styles.statusActive}>Confirmada</span></td></tr><tr><td><strong>Sala de informática</strong></td><td>João Pereira</td><td>04/12/2026</td><td>10:40–11:30</td><td><span className={styles.statusPending}>Pendente</span></td></tr><tr><td><strong>Laboratório de ciências</strong></td><td>Ana Costa</td><td>05/12/2026</td><td>13:00–13:50</td><td><span className={styles.statusActive}>Confirmada</span></td></tr></tbody></table></div></div></div>;
}

function AdminLibrary() {
 return <div className={styles.roleContent}><SectionTitle eyebrow="ACOMPANHAMENTO DA BIBLIOTECA" title="Biblioteca" description="Acompanhe alunos, empréstimos, devoluções previstas e avisos de atraso."/><div className={styles.adminStats}><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="users" size={19}/></span><small>ALUNOS CADASTRADOS</small><strong>—</strong><span>Aguardando banco de dados</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="arrow" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>—</strong><span>Registrados nas fichas</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="clock" size={19}/></span><small>DEVOLUÇÕES PENDENTES</small><strong>—</strong><span>Conforme prazo definido</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="bell" size={19}/></span><small>AVISOS DE ATRASO</small><strong>—</strong><span>Gerados após vencimento</span></article></div><div className={styles.infoStrip}><Icon name="info" size={18}/><span>O livro é informado diretamente na ficha do aluno. Não existe catálogo geral do acervo.</span></div></div>;
}

function AdminSettings() {
 const groups=[{icon:"users",title:"Contas e permissões",text:"Regras para criação de contas e perfis."},{icon:"building",title:"Dados da escola",text:"Nome e identificação da instituição."},{icon:"calendar",title:"Regras de agendamento",text:"Horários letivos, intervalos e conflitos."},{icon:"clock",title:"Funcionamento dos espaços",text:"Dias e horários de abertura."},{icon:"bell",title:"Notificações",text:"Avisos de reservas e devoluções."},{icon:"book",title:"Parâmetros da biblioteca",text:"Prazos e avisos de atraso."},{icon:"shield",title:"Segurança e auditoria",text:"Políticas de acesso e histórico."},{icon:"info",title:"Manutenção e dados",text:"Estado do sistema e dados de demonstração."}];
 const [active,setActive]=useState<string|null>(null),[saved,setSaved]=useState(false);
 return <div className={styles.roleContent}><SectionTitle eyebrow="CONTROLE DA PLATAFORMA" title="Configurações" description="Abra cada área para ajustar as regras da escola."/>
 {!active?<div className={styles.settingsGrid}>{groups.map(item=><button type="button" className={styles.settingCard} key={item.title} onClick={()=>{setActive(item.title);setSaved(false);}}><span><Icon name={item.icon} size={20}/></span><div><strong>{item.title}</strong><p>{item.text}</p></div><Icon name="chevron" size={17}/></button>)}</div>:<section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>CONFIGURAÇÃO</span><h2>{active}</h2></div><button type="button" className={styles.secondaryAction} onClick={()=>setActive(null)}><Icon name="arrowLeft" size={15}/> Voltar</button></div>
 {active==="Dados da escola"&&<div className={styles.settingsForm}><label>Nome da instituição<input defaultValue="Escola Estadual Felício Pereira de Araújo"/></label><label>Nome da plataforma<input defaultValue="Agenda Felício"/></label></div>}
 {active==="Contas e permissões"&&<div className={styles.settingsForm}><label>Criação de contas<select defaultValue="Somente administrador"><option>Somente administrador</option></select></label><label>Perfis com acesso<select defaultValue="Professor e Bibliotecário"><option>Professor e Bibliotecário</option></select></label><label>Senha inicial<select defaultValue="Uso único com troca obrigatória"><option>Uso único com troca obrigatória</option></select></label></div>}
 {active==="Regras de agendamento"&&<div className={styles.settingsForm}><p>Grade de aulas da escola. Desmarque um período para impedir novas solicitações naquele horário.</p>{["07:00–07:50","07:50–08:40","08:40–09:30","09:50–10:40","10:40–11:30","11:30–12:15","13:00–13:50","13:50–14:40","14:40–15:30","15:50–16:40","16:40–17:30"].map(time=><label className={styles.checkSetting} key={time}><input type="checkbox" defaultChecked/> Permitir {time}</label>)}<small>Intervalos bloqueados: 09:30–09:50, 12:15–13:00 e 15:30–15:50.</small></div>}
 {active==="Funcionamento dos espaços"&&<div className={styles.settingsForm}><label>Abre às<input type="time" defaultValue="07:00"/></label><label>Encerra às<input type="time" defaultValue="17:30"/></label><label>Dias<select defaultValue="Segunda a sexta"><option>Segunda a sexta</option><option>Segunda a sábado</option></select></label></div>}
 {active==="Notificações"&&<div className={styles.settingsForm}>{["Solicitações de reserva","Alterações e cancelamentos","Atrasos na biblioteca"].map(item=><label className={styles.checkSetting} key={item}><input type="checkbox" defaultChecked/> {item}</label>)}</div>}
 {active==="Parâmetros da biblioteca"&&<div className={styles.settingsForm}><label>Prazo padrão em dias<input type="number" min="1" defaultValue="7"/></label><label>Avisar após o vencimento<select defaultValue="Sim"><option>Sim</option><option>Não</option></select></label><p>A data prevista pode ser definida individualmente em cada empréstimo.</p></div>}
 {active==="Manutenção e dados"&&<div className={styles.settingsForm}><p>Esta versão está em modo de demonstração, sem banco conectado.</p><label>Estado do sistema<select defaultValue="Protótipo"><option>Protótipo</option><option>Conectado</option></select></label><label>Rotina de cópias<select defaultValue="A configurar"><option>A configurar</option><option>Diária</option><option>Semanal</option></select></label></div>}
 {active==="Segurança e auditoria"&&<div className={styles.settingsForm}><p>Contas individuais e chaves iniciais de uso único, com troca obrigatória de senha.</p><label>Tempo de sessão<select defaultValue="Até sair da conta"><option>Até sair da conta</option><option>30 minutos</option><option>1 hora</option></select></label></div>}
 <div className={styles.editorActions}><button type="button" className={styles.primaryAction} onClick={()=>setSaved(true)}>Salvar configurações</button>{saved&&<span className={styles.savedMessage}>Preferências salvas nesta demonstração.</span>}</div></section>}
 <div className={styles.infoStrip}><Icon name="info" size={18}/><span>Os controles são interativos no protótipo. A aplicação das regras depende da integração com o banco e autenticação.</span></div></div>;
}

function TeacherOverview({setActiveMenu}:{setActiveMenu:(menu:string)=>void}) {
 return <div className={styles.roleContent}><div className={styles.teacherWelcome}><div><span className={styles.eyebrow}>SUA ROTINA ESCOLAR</span><h2>Organize suas próximas atividades.</h2><p>Acompanhe suas reservas, consulte a disponibilidade dos ambientes e planeje suas aulas.</p></div><span className={styles.teacherIllustration}><Icon name="calendar" size={38}/></span></div><div className={styles.teacherQuickGrid}><article><span><Icon name="calendar" size={19}/></span><small>RESERVAS FUTURAS</small><strong>—</strong><p>Agendamentos da sua conta</p></article><article><span><Icon name="clock" size={19}/></span><small>PRÓXIMO HORÁRIO</small><strong>—</strong><p>Data, espaço e horário</p></article><article><span><Icon name="building" size={19}/></span><small>ESPAÇOS DISPONÍVEIS</small><strong>Consultar</strong><p>Confira a agenda</p></article></div><div className={styles.teacherBottomGrid}><CalendarPanel/><section className={styles.panel}><span className={styles.eyebrow}>SUA AGENDA</span><h2>Atalhos</h2><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Nova reserva")}><span className={styles.taskNumber}>01</span><span><strong>Solicitar uma reserva</strong><small>Escolha espaço, data e finalidade.</small></span><Icon name="chevron" size={16}/></button><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Minhas reservas")}><span className={styles.taskNumber}>02</span><span><strong>Acompanhar minhas reservas</strong><small>Consulte suas solicitações.</small></span><Icon name="chevron" size={16}/></button><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Disponibilidade")}><span className={styles.taskNumber}>03</span><span><strong>Consultar disponibilidade</strong><small>Veja os horários ocupados.</small></span><Icon name="chevron" size={16}/></button></section></div></div>;
}

function TeacherReservations({title}:{title:string}) {
 const slots=["07:00–07:50","07:50–08:40","08:40–09:30","09:50–10:40","10:40–11:30","11:30–12:15","13:00–13:50","13:50–14:40","14:40–15:30","15:50–16:40","16:40–17:30"];
 const [space,setSpace]=useState(""),[date,setDate]=useState(""),[turn,setTurn]=useState("Matutino"),[times,setTimes]=useState<string[]>([]),[purpose,setPurpose]=useState(""),[sent,setSent]=useState(false);
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(space&&date&&times.length&&purpose.trim())setSent(true);}
 return <div className={styles.roleContent}><SectionTitle eyebrow="ORGANIZAÇÃO DE ESPAÇOS" title={title} description={title==="Nova reserva"?"Informe espaço, data, períodos e finalidade.":"Consulte seus agendamentos e acompanhe as solicitações."}/>
 {title==="Nova reserva"?<div className={styles.bookingForm}><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Selecione um ou mais horários da grade. Recreios e almoço são bloqueados.</span></div><form onSubmit={submit}><label>Espaço escolar<select value={space} onChange={e=>setSpace(e.target.value)} required><option value="">Selecione um espaço</option><option>Sala de informática</option><option>Sala de vídeo</option><option>Laboratório de ciências</option><option>Biblioteca</option></select></label><div className={styles.formTwoColumns}><label>Data<input type="date" value={date} onChange={e=>setDate(e.target.value)} min={new Date().toISOString().slice(0,10)} required/></label><label>Turno<select value={turn} onChange={e=>{setTurn(e.target.value);setTimes([]);}}><option>Matutino</option><option>Vespertino</option></select></label></div><fieldset className={styles.slotPicker}><legend>Selecione os horários</legend><div className={styles.slotGrid}>{slots.filter(slot=>turn==="Matutino"?["07:00–07:50","07:50–08:40","08:40–09:30","09:50–10:40","10:40–11:30","11:30–12:15"].includes(slot):["13:00–13:50","13:50–14:40","14:40–15:30","15:50–16:40","16:40–17:30"].includes(slot)).map(slot=><label className={times.includes(slot)?styles.slotSelected:""} key={slot}><input type="checkbox" checked={times.includes(slot)} onChange={e=>setTimes(old=>e.target.checked?[...old,slot]:old.filter(x=>x!==slot))}/>{slot}</label>)}</div><small>Recreios: 09:30–09:50 e 15:30–15:50. Almoço: 12:15–13:00.</small></fieldset><label>Finalidade<textarea rows={3} value={purpose} onChange={e=>setPurpose(e.target.value)} placeholder="Informe atividade, disciplina e turma." required/></label><button className={styles.primaryAction} type="submit"><Icon name="calendar" size={16}/> Enviar solicitação</button></form>{sent&&<div className={styles.generatedKey}><strong>Solicitação registrada no protótipo</strong><small>{space} · {new Date(date+"T12:00:00").toLocaleDateString("pt-BR")} · {times.join(", ")} · {purpose}</small></div>}</div>:<div className={styles.panel}><div className={styles.tableHeading}><div><strong>{title}</strong><small>As solicitações reais aparecerão após a integração do banco.</small></div></div><div className={styles.emptyState}><span className={styles.emptyIcon}><Icon name="calendar" size={26}/></span><h3>Nenhuma reserva conectada</h3><p>As solicitações serão exibidas aqui quando o módulo for integrado.</p></div></div>}</div>;
}

function TeacherAvailability() {
 const [space,setSpace]=useState("Todos os espaços");
 return <div className={styles.roleContent}><SectionTitle eyebrow="CONSULTA DE HORÁRIOS" title="Disponibilidade" description="Escolha o espaço e selecione um dia no calendário para consultar as reservas."/><div className={styles.inlineEditor}><label>Espaço escolar<select value={space} onChange={e=>setSpace(e.target.value)}><option>Todos os espaços</option><option>Sala de informática</option><option>Sala de vídeo</option><option>Laboratório de ciências</option><option>Biblioteca</option></select></label></div><CalendarPanel space={space}/></div>;
}

function LibrarianOverview({setActiveMenu}:{setActiveMenu:(menu:string)=>void}) {
 const [year,setYear]=useState("6º ano"),[className,setClassName]=useState("6º A"),[searched,setSearched]=useState(false);
 const classOptions:Record<string,string[]>={"6º ano":["6º A","6º B"],"7º ano":["7º A"],"8º ano":[],"9º ano":[],"1º ano":["1º A","1º B"],"2º ano":["2º A"],"3º ano":["3º A"]};
 return <div className={styles.roleContent}><div className={styles.libraryWelcome}><div><span className={styles.eyebrow}>BIBLIOTECA ESCOLAR</span><h2>Acompanhe os empréstimos dos alunos.</h2><p>Localize cada aluno por ano e turma, abra sua ficha e acompanhe devoluções e avisos.</p></div><span><Icon name="book" size={39}/></span></div><div className={styles.libraryStats}><article><span><Icon name="users" size={19}/></span><small>ALUNOS CADASTRADOS</small><strong>—</strong><p>Organizados por ano e turma</p></article><article><span><Icon name="arrow" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>—</strong><p>Registrados nas fichas</p></article><article><span><Icon name="clock" size={19}/></span><small>DEVOLUÇÕES PENDENTES</small><strong>—</strong><p>Com prazo definido</p></article><article><span><Icon name="bell" size={19}/></span><small>AVISOS</small><strong>—</strong><p>Alunos com prazo vencido</p></article></div>
 <div className={styles.libraryOverviewGrid}><section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>LOCALIZAR FICHA</span><h2>Escolha o ano e a turma</h2></div></div><div className={styles.settingsForm}><label>Etapa e ano<select value={year} onChange={e=>{setYear(e.target.value);setClassName(classOptions[e.target.value]?.[0]||"");setSearched(false);}}>{["6º ano","7º ano","8º ano","9º ano","1º ano","2º ano","3º ano"].map(y=><option key={y}>{y}</option>)}</select></label><label>Turma<select value={className} onChange={e=>{setClassName(e.target.value);setSearched(false);}}>{(classOptions[year]||[]).map(c=><option key={c}>{c}</option>)}</select></label></div><button type="button" className={styles.primaryAction} disabled={!className} onClick={()=>setSearched(true)}>Localizar alunos</button>{searched&&<div className={styles.infoStrip}><Icon name="users" size={17}/><span>Turma {className} selecionada. Abra a área Alunos para pesquisar e acessar as fichas.</span><button type="button" className={styles.tableAction} onClick={()=>setActiveMenu("Alunos")}>Abrir alunos</button></div>}</section>
 <section className={styles.panel}><span className={styles.eyebrow}>ROTINA COMPARTILHADA</span><h2>Acompanhamento</h2><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Devoluções")}><span><strong>Devoluções previstas</strong><small>Consulte quem precisa devolver hoje ou nos próximos dias.</small></span><Icon name="chevron" size={16}/></button><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Avisos")}><span><strong>Alunos em atraso</strong><small>Os avisos aparecem automaticamente após o vencimento.</small></span><Icon name="chevron" size={16}/></button></section></div><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Não existe catálogo de livros. O título é informado no empréstimo e registrado somente na ficha do aluno.</span></div></div>;
}

function LibrarianSection({title}:{title:string}) {
 const records=[{name:"Lucas Almeida",year:"6º ano do Ensino Fundamental",grade:"6º ano",className:"6º A",book:"O Menino Maluquinho",loanDate:"26/11/2026",dueDate:"11/12/2026"},{name:"Ana Souza",year:"2º ano do Ensino Médio",grade:"2º ano",className:"2º A",book:"Dom Casmurro",loanDate:"25/11/2026",dueDate:"02/12/2026"},{name:"Pedro Lima",year:"1º ano do Ensino Médio",grade:"1º ano",className:"1º B",book:"A Bolsa Amarela",loanDate:"01/12/2026",dueDate:"09/12/2026"},{name:"Mariana Alves",year:"3º ano do Ensino Médio",grade:"3º ano",className:"3º A",book:"O Pequeno Príncipe",loanDate:"02/12/2026",dueDate:"10/12/2026"}];
 const [search,setSearch]=useState(""),[grade,setGrade]=useState("Todos os anos"),[className,setClassName]=useState("Todas as turmas"),[selected,setSelected]=useState<string|null>(null),[sent,setSent]=useState<string[]>([]);
 const [selectedYearTab,setSelectedYearTab]=useState("Ensino Fundamental");
 const scopedRecords=title==="Alunos"?records.filter(r=>selectedYearTab==="Ensino Fundamental"?["6º ano","7º ano","8º ano","9º ano"].includes(r.grade):["1º ano","2º ano","3º ano"].includes(r.grade)):records;
 const classes=Array.from(new Set(scopedRecords.filter(r=>grade==="Todos os anos"||r.grade===grade).map(r=>r.className)));
 const filtered=scopedRecords.filter(r=>(r.name+" "+r.book+" "+r.className).toLowerCase().includes(search.toLowerCase())&&(grade==="Todos os anos"||r.grade===grade)&&(className==="Todas as turmas"||r.className===className));
 const overdue=records.filter(r=>{const [d,m,y]=r.dueDate.split("/").map(Number);return new Date(y,m-1,d)<new Date();});
 const current=records.find(r=>r.name===selected);
 const description:Record<string,string>={"Alunos":"Filtre por etapa, ano e turma, pesquise pelo nome e abra a ficha individual.","Empréstimos":"Consulte quem retirou cada livro e em qual data.","Devoluções":"Acompanhe a data prevista de devolução de cada empréstimo ativo.","Avisos":"Somente alunos com devolução vencida aparecem aqui. Registre quando o aviso for enviado."};
 if(title==="Alunos"&&current)return <div className={styles.roleContent}><SectionTitle eyebrow="FICHA INDIVIDUAL DO ALUNO" title={current.name} description="Dados escolares e histórico de empréstimos."/><div className={styles.studentProfile}><div><small>NOME COMPLETO</small><strong>{current.name}</strong></div><div><small>ANO / SÉRIE</small><strong>{current.year}</strong></div><div><small>TURMA</small><strong>{current.className}</strong></div></div><section className={styles.panel}><div className={styles.tableHeading}><div><strong>Histórico de empréstimos</strong><small>Livro informado no momento da retirada.</small></div></div><div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>LIVRO</th><th>DATA DO EMPRÉSTIMO</th><th>DEVOLUÇÃO PREVISTA</th></tr></thead><tbody><tr><td><strong>{current.book}</strong></td><td>{current.loanDate}</td><td>{current.dueDate}</td></tr></tbody></table></div></section><button type="button" className={styles.secondaryAction} onClick={()=>setSelected(null)}><Icon name="arrowLeft" size={15}/> Voltar aos alunos</button></div>;
 const rows=title==="Alunos"?filtered:title==="Empréstimos"?filtered: title==="Devoluções"?records:overdue;
 return <div className={styles.roleContent}><SectionTitle eyebrow="GESTÃO DA BIBLIOTECA" title={title} description={description[title]}/>
 {title==="Alunos"&&<div className={styles.gradeTabs}><button type="button" className={selectedYearTab==="Ensino Fundamental"?styles.gradeTabActive:styles.gradeTab} onClick={()=>{setSelectedYearTab("Ensino Fundamental");setGrade("Todos os anos");setClassName("Todas as turmas");}}>Ensino Fundamental · 6º ao 9º</button><button type="button" className={selectedYearTab==="Ensino Médio"?styles.gradeTabActive:styles.gradeTab} onClick={()=>{setSelectedYearTab("Ensino Médio");setGrade("Todos os anos");setClassName("Todas as turmas");}}>Ensino Médio · 1º ao 3º</button></div>}
 {(title==="Alunos"||title==="Empréstimos")&&<div className={styles.filterRow}><div className={styles.searchBox}><Icon name="users" size={16}/><input placeholder={title==="Alunos"?"Pesquisar aluno por nome":"Pesquisar aluno ou livro"} value={search} onChange={e=>setSearch(e.target.value)}/></div>{title==="Alunos"&&<><select className={styles.inlineSelect} value={grade} onChange={e=>{setGrade(e.target.value);setClassName("Todas as turmas");}}><option>Todos os anos</option>{["6º ano","7º ano","8º ano","9º ano","1º ano","2º ano","3º ano"].map(y=><option key={y}>{y}</option>)}</select><select className={styles.inlineSelect} value={className} onChange={e=>setClassName(e.target.value)}><option>Todas as turmas</option>{classes.map(c=><option key={c}>{c}</option>)}</select></>}</div>}
 {title==="Alunos"&&<div className={styles.infoStrip}><Icon name="info" size={18}/><span>Cadastro escolar: nome completo, ano/série e turma. As turmas devem corresponder às cadastradas pela administração.</span></div>}
 {title==="Avisos"&&<div className={styles.infoStrip}><Icon name="bell" size={18}/><span>Os avisos são gerados a partir da data prevista: após o vencimento, o aluno aparece nesta lista.</span></div>}
 <div className={styles.panel}><div className={styles.tableHeading}><div><strong>{title==="Alunos"?"Alunos cadastrados":title==="Empréstimos"?"Empréstimos realizados":title==="Devoluções"?"Devoluções previstas":"Alunos em atraso"}</strong><small>{title==="Avisos"?overdue.length+" aluno(s) com prazo vencido":"Registros demonstrativos"}</small></div><span className={styles.chartBadge}>Protótipo</span></div>
 {title==="Avisos"?overdue.length===0?<div className={styles.emptyState}><h3>Nenhum atraso identificado</h3><p>Quando a data prevista passar sem devolução, o aluno aparecerá aqui.</p></div>:<div className={styles.overdueList}>{overdue.map(r=><div className={styles.overdueRow} key={r.name}><div><strong>{r.name}</strong><small>{r.className} · {r.year} · {r.book} · Venceu em {r.dueDate}</small></div><button type="button" className={styles.primaryAction} onClick={()=>setSent(old=>old.includes(r.name)?old:[...old,r.name])}>{sent.includes(r.name)?"Avisado":"Avisar"}</button></div>)}</div>:<div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr>{(title==="Alunos"?["ALUNO","ANO / SÉRIE","TURMA","FICHA"]:title==="Empréstimos"?["ALUNO","ANO / SÉRIE","TURMA","LIVRO","DATA DO EMPRÉSTIMO"]:["ALUNO","ANO / SÉRIE","TURMA","LIVRO","DEVOLUÇÃO PREVISTA"]).map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.name}>{title==="Alunos"?<><td><strong>{r.name}</strong></td><td>{r.year}</td><td>{r.className}</td><td><button type="button" className={styles.tableAction} onClick={()=>setSelected(r.name)}>Abrir ficha</button></td></>:<><td><strong>{r.name}</strong></td><td>{r.year}</td><td>{r.className}</td><td>{r.book}</td><td>{title==="Empréstimos"?r.loanDate:r.dueDate}</td></>}</tr>)}</tbody></table></div>}
 </div></div>;
}

function ActiveRoleContent({ role, menu, setActiveMenu }: { role: RoleKey; menu: string; setActiveMenu:(menu:string)=>void }) {
  if (role === "admin") {
    if (menu === "Visão geral") return <AdminOverview setActiveMenu={setActiveMenu}/>;
    if (menu === "Usuários") return <AdminUsers/>;
    if (menu === "Turmas") return <AdminClasses/>;
    if (menu === "Espaços") return <AdminSpaces/>;
    if (menu === "Reservas") return <AdminReservations/>;
    if (menu === "Biblioteca") return <AdminLibrary/>;
    return <AdminSettings/>;
  }
  if (role === "teacher") {
    if (menu === "Visão geral") return <TeacherOverview setActiveMenu={setActiveMenu}/>;
    if (menu === "Disponibilidade") return <TeacherAvailability/>;
    return <TeacherReservations title={menu}/>;
  }
  if (menu === "Visão geral") return <LibrarianOverview setActiveMenu={setActiveMenu}/>;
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
            <span className={styles.brandMark} role="img" aria-label="Brasão da Escola Estadual Felício Pereira de Araújo" />
            <span className={styles.brandText}><strong>Agenda Felício</strong></span>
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

            <ActiveRoleContent role={selectedRole!} menu={activeMenu} setActiveMenu={setActiveMenu} />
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
          <span className={styles.brandMark} role="img" aria-label="Brasão da Escola Estadual Felício Pereira de Araújo" />
          <span><strong>Agenda Felício</strong></span>
        </div>
        <div className={styles.loginIntro}>
          <span className={styles.loginEyebrow}>BEM-VINDO À AGENDA FELÍCIO</span>
          <h1>Organização escolar em um só lugar.</h1>
          <p>Escolha seu perfil para acessar as ferramentas da escola.</p>
        </div>
        <div className={styles.profileChooser}>
          <span className={styles.profileLabel}>SELECIONE SEU PERFIL</span>
          <button type="button" className={`${styles.profileOption} ${selectedRole === "admin" ? styles.profileOptionActive : ""}`} onClick={() => { setSelectedRole("admin"); setActiveMenu("Visão geral"); }}>
            <span className={styles.profileIcon}><Icon name="settings" size={21} /></span><span><strong>Administrador</strong><small>Direção escolar</small></span><Icon name="chevron" size={17} />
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
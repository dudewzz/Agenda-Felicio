"use client";

import { useState, useRef, useEffect } from "react";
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
      { label: "Histórico", icon: "clock", description: "Registros de cancelamentos e recusas." },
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
      { label: "Histórico", icon: "clock", description: "Registros de cancelamentos e recusas." },
    ],
    metrics: [
      { label: "Minhas reservas", value: "—", detail: "Aguardando conexão com dados", icon: "calendar" },
      { label: "Próxima reserva", value: "—", detail: "Nenhuma reserva registrada", icon: "clock" },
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
      { label: "Histórico", icon: "clock", description: "Registros de cancelamentos e recusas." },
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
type BookingStatus = "Pendente" | "Confirmada" | "Recusada" | "Cancelada" | "Utilizada" | "Não utilizada";
type Booking = {id:string; date:string; time:string; space:string; teacher:string; purpose:string; status:BookingStatus; rejectionReason?:string; cancellationReason?:string; cancelledBy?:{role:RoleKey;name:string}; closedAt?:string};
const initialBookings:Booking[]=demoBookings.map((item,index)=>({...item,id:"demo-"+index,status:"Confirmada"}));
const schoolSlots=["07:00–07:50","07:50–08:40","08:40–09:30","09:50–10:40","10:40–11:30","11:30–12:15","13:00–13:50","13:50–14:40","14:40–15:30","15:50–16:40","16:40–17:30"];
const blocksSlot=(b:Booking)=>b.status==="Pendente"||b.status==="Confirmada"||b.status==="Utilizada"||b.status==="Não utilizada";
const todayKey=()=>new Date().toLocaleDateString("en-CA",{timeZone:"America/Sao_Paulo"});
const currentSchoolTime=()=>new Intl.DateTimeFormat("en-GB",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());
const slotPassed=(date:string,time:string)=>date<todayKey()||(date===todayKey()&&time.slice(0,5)<=currentSchoolTime());
const displayDate=(date:string)=>new Date(date+"T12:00:00").toLocaleDateString("pt-BR");
const sameTeacher=(a:string,b:string)=>a.trim().toLocaleLowerCase("pt-BR")===b.trim().toLocaleLowerCase("pt-BR");
type LibraryCancellation={id:string;name:string;book:string;loanDate:string;by:string;at:string};
type Staff={name:string;role:string;status:string;access:string};
type SchoolSpace={name:string;type:string;capacity:string};
type ClassMap=Record<string,string[]>;
const initialStaff:Staff[]=[{name:"Maria Oliveira",role:"Professor",status:"Ativo",access:"Conta individual"},{name:"João Santos",role:"Bibliotecário",status:"Ativo",access:"Conta individual"},{name:"Ana Costa",role:"Professor",status:"Troca de senha",access:"Primeiro acesso"}];
const initialClasses:ClassMap={"6º ano":["6º A","6º B"],"7º ano":["7º A"],"8º ano":[],"9º ano":[],"1º ano":["1º A","1º B"],"2º ano":["2º A"],"3º ano":["3º A"]};
const initialStudents:ClassMap={"6º A":["Lucas Almeida","Julia Martins"],"6º B":["Pedro Souza"],"7º A":["Mariana Costa"],"1º A":["Ana Oliveira"]};
const initialSpaces:SchoolSpace[]=[{name:"Sala de informática",type:"Tecnologia",capacity:"30 pessoas"},{name:"Sala de vídeo",type:"Multimídia",capacity:"35 pessoas"},{name:"Laboratório de ciências",type:"Ciências",capacity:"28 pessoas"},{name:"Biblioteca",type:"Leitura",capacity:"40 pessoas"}];
type LibraryLoan={name:string;year:string;grade:string;className:string;book:string;loanDate:string;dueDate:string};
const initialLoans:LibraryLoan[]=[{name:"Lucas Almeida",year:"6º ano do Ensino Fundamental",grade:"6º ano",className:"6º A",book:"O Menino Maluquinho",loanDate:"26/11/2026",dueDate:"11/12/2026"},{name:"Ana Souza",year:"2º ano do Ensino Médio",grade:"2º ano",className:"2º A",book:"Dom Casmurro",loanDate:"25/11/2026",dueDate:"02/12/2026"},{name:"Pedro Lima",year:"1º ano do Ensino Médio",grade:"1º ano",className:"1º B",book:"A Bolsa Amarela",loanDate:"01/12/2026",dueDate:"09/12/2026"},{name:"Mariana Alves",year:"3º ano do Ensino Médio",grade:"3º ano",className:"3º A",book:"O Pequeno Príncipe",loanDate:"02/12/2026",dueDate:"10/12/2026"}];
function studentDirectory(classes:ClassMap,students:ClassMap){return Object.entries(classes).flatMap(([grade,rooms])=>rooms.flatMap(className=>(students[className]||[]).map(name=>({name,grade,className,year:grade+("6789".includes(grade[0])?" do Ensino Fundamental":" do Ensino Médio")}))));}
type Setter<T> = React.Dispatch<React.SetStateAction<T>>;
type ManagementProps={loans:LibraryLoan[];setLoans:Setter<LibraryLoan[]>;users:Staff[];setUsers:Setter<Staff[]>;classes:ClassMap;setClasses:Setter<ClassMap>;students:ClassMap;setStudents:Setter<ClassMap>;spaces:SchoolSpace[];setSpaces:Setter<SchoolSpace[]>};
type ReservationProps=ManagementProps & {bookings:Booking[]; username:string; libraryCancellations:LibraryCancellation[]; onLibraryCancel:(item:LibraryCancellation)=>void; onCreate:(items:Booking[])=>boolean; onStatus:(id:string,status:BookingStatus,reason?:string)=>void};
function BookingTable({items,onStatus,admin=false,history=false}:{items:Booking[];onStatus:(id:string,status:BookingStatus,reason?:string)=>void;admin?:boolean;history?:boolean}) {
 const [pendingCancel,setPendingCancel]=useState<Booking|null>(null);
 const [rejecting,setRejecting]=useState(false);
 const [reason,setReason]=useState("");
 const dialogRef=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(pendingCancel&&dialogRef.current&&!dialogRef.current.open)dialogRef.current.showModal();},[pendingCancel]);
 function closeCancel(){dialogRef.current?.close();setPendingCancel(null);}
 return <div className={styles.panel}><div className={styles.tableHeading}><strong>{history?"Histórico de reservas":admin?"Solicitações e reservas":"Minhas reservas"}</strong><span className={styles.filterChip}>{items.length} registros</span></div>{items.length===0?<div className={styles.emptyState}><h3>Nenhuma reserva registrada</h3></div>:<div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>ESPAÇO / FINALIDADE</th>{admin&&<th>PROFESSOR</th>}<th>DATA</th><th>HORÁRIO</th><th>SITUAÇÃO</th>{history?<th>RESPONSÁVEL PELA AÇÃO</th>:<th>AÇÕES</th>}</tr></thead><tbody>{[...items].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(b=><tr key={b.id}><td><strong>{b.space}</strong><small>{b.purpose}</small>{(b.status==="Recusada"||b.status==="Cancelada")&&<div style={{whiteSpace:"normal",maxWidth:340,marginTop:8,overflowWrap:"anywhere"}}><strong>{b.status==="Recusada"?"Justificativa da recusa":"Justificativa do cancelamento"}</strong><span>{(b.status==="Recusada"?b.rejectionReason:b.cancellationReason)||"Não registrada na versão anterior."}</span></div>}</td>{admin&&<td>{b.teacher}</td>}<td>{displayDate(b.date)}</td><td>{b.time}</td><td><span className={b.status==="Confirmada"||b.status==="Utilizada"?styles.statusActive:styles.statusPending}>{b.status}</span></td><td>{history?<div>{b.cancelledBy?`${b.cancelledBy.name} · ${b.cancelledBy.role==="admin"?"Direção":b.cancelledBy.role==="teacher"?"Professor":"Biblioteca"}`:"Responsável não registrado"}{b.closedAt&&<small>{new Date(b.closedAt).toLocaleString("pt-BR")}</small>}</div>:<div className={styles.editorActions}>{admin&&b.status==="Pendente"&&<><button className={styles.tableAction} onClick={()=>onStatus(b.id,"Confirmada")}>Aprovar</button><button className={styles.dangerAction} onClick={()=>{setRejecting(true);setReason("");setPendingCancel(b);}}>Recusar</button></>}{(b.status==="Pendente"||b.status==="Confirmada")&&b.date>=todayKey()&&<button className={styles.secondaryAction} onClick={()=>{setRejecting(false);setReason("");setPendingCancel(b);}}>Cancelar</button>}{b.status==="Confirmada"&&b.date<todayKey()&&<><button className={styles.tableAction} onClick={()=>onStatus(b.id,"Utilizada")}>Utilizada</button><button className={styles.secondaryAction} onClick={()=>onStatus(b.id,"Não utilizada")}>Não utilizada</button></>}</div>}</td></tr>)}</tbody></table></div>}
 <dialog ref={dialogRef} className={styles.cancelDialog} aria-labelledby="cancel-reservation-title" onClose={()=>setPendingCancel(null)} onClick={event=>{if(event.target===event.currentTarget)closeCancel();}}>
 {pendingCancel&&<div className={styles.cancelDialogBody}><div className={styles.cancelDialogIcon}><Icon name="calendar" size={22}/></div><h2 id="cancel-reservation-title">{rejecting?"Recusar solicitação?":"Cancelar reserva?"}</h2><p>{rejecting?"A solicitação será recusada e o horário será liberado para outros professores.":"O horário será liberado para outros professores."}</p><div className={styles.cancelDialogDetails}><strong>{pendingCancel.space}</strong><span>{displayDate(pendingCancel.date)} · {pendingCancel.time}</span>{admin&&<span>Professor: {pendingCancel.teacher}</span>}</div>{<div style={{display:"grid",gap:8,minWidth:0}}><label htmlFor="booking-rejection-reason" style={{fontSize:14,fontWeight:700}}>{rejecting?"Justificativa da recusa":"Justificativa do cancelamento"} (obrigatória)</label><textarea id="booking-rejection-reason" style={{display:"block",width:"100%",minHeight:96,padding:12,border:"1px solid #a1a1aa",borderRadius:8,background:"#fff",color:"#171717",font:"inherit",resize:"vertical"}} rows={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} placeholder={rejecting?"Informe por que a reserva foi recusada":"Informe por que a reserva será cancelada"} required/><small style={{color:"#525252"}}>{reason.length}/500 caracteres · Visível ao professor</small></div>}<div className={styles.cancelDialogActions}><button autoFocus type="button" className={styles.secondaryAction} onClick={closeCancel}>{rejecting?"Manter pendente":"Manter reserva"}</button><button type="button" className={styles.primaryAction} disabled={!reason.trim()} onClick={()=>{onStatus(pendingCancel.id,rejecting?"Recusada":"Cancelada",reason.trim());closeCancel();}}>{rejecting?"Recusar solicitação":"Cancelar reserva"}</button></div></div>}
 </dialog></div>;
}

function calendarDate(year:number,month:number,day:number) { return [year,String(month+1).padStart(2,"0"),String(day).padStart(2,"0")].join("-"); }

function CalendarPanel({space="Todos os espaços",onDateChange,initialDate,allBookings=initialBookings}:{space?:string;onDateChange?:(date:string)=>void;initialDate?:string;allBookings?:Booking[]} = {}) {
  const [month, setMonth] = useState(() => { const d=initialDate?new Date(initialDate+"T12:00:00"):new Date();return new Date(d.getFullYear(),d.getMonth(),1); });
  const [selectedDay, setSelectedDay] = useState(() => initialDate?new Date(initialDate+"T12:00:00").getDate():new Date().getDate());
  const monthLabel = month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const bookings=allBookings.filter(item=>blocksSlot(item)&&(space==="Todos os espaços"||item.space===space));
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
        
      </div>
      {selectedBookings.length>0&&<div className={styles.availabilityList}>{selectedBookings.map(item=><article className={styles.availabilityCard} key={item.date+item.time+item.space}><div className={styles.availabilityTime}><strong>{item.time}</strong></div><div className={styles.availabilityDetails}><strong>{item.teacher}</strong><span>{item.space}</span><small>{item.purpose} · {item.status}</small></div></article>)}</div>}
    </section>
  );
}


function SectionTitle({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: string }) {
  return <div className={styles.sectionTitle}><div><span className={styles.eyebrow}>{eyebrow}</span><h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <button className={styles.primaryAction} type="button"><Icon name="plus" size={16}/>{action}</button>}</div>;
}

function AdminOverview({ setActiveMenu }: { setActiveMenu:(menu:string)=>void }) {
 const bars=[38,54,46,72,61,88,68];
 return <div className={styles.roleContent}><div className={styles.adminStats}>
 <article className={styles.statFeature}><span className={styles.statIcon}><Icon name="users" size={19}/></span><small>USUÁRIOS CADASTRADOS</small><strong>80</strong></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="calendar" size={19}/></span><small>RESERVAS NO MÊS</small><strong>46</strong></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="building" size={19}/></span><small>ESPAÇOS ATIVOS</small><strong>08</strong></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="book" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>32</strong></article></div>
 <div className={styles.adminAnalytics}><section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>ACESSOS</span><h2>Acessos por dia</h2></div><span className={styles.chartBadge}>Dados de teste</span></div><div className={styles.chartSummary}><strong>342</strong><span>acessos nesta semana</span></div><div className={styles.barChart} role="img" aria-label="Gráfico demonstrativo de acessos de segunda a domingo">{bars.map((height,index)=><div className={styles.barColumn} key={index}><div className={styles.barTrack}><i style={{height:height+"%"}}/></div><span>{["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"][index]}</span></div>)}</div><p className={styles.chartFootnote}>Dados de exemplo.</p></section><section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>ATIVIDADE RECENTE</span><h2>Movimentações</h2></div><Icon name="clock" size={18}/></div><ul className={styles.activityList}><li><span className={styles.activityDot}/><div><strong>Nova reserva registrada</strong><small>Sala de vídeo · Exemplo</small></div><time>Hoje</time></li><li><span className={styles.activityDot}/><div><strong>Usuário adicionado</strong><small>Professor · Exemplo</small></div><time>Ontem</time></li><li><span className={styles.activityDot}/><div><strong>Empréstimo atualizado</strong><small>Biblioteca · Exemplo</small></div><time>Ontem</time></li></ul></section></div>
 <div className={styles.adminBottomGrid}><section className={styles.panel}><span className={styles.eyebrow}>DISTRIBUIÇÃO</span><h2>Usuários por perfil</h2><div className={styles.distribution}><div><span>Professores</span><strong>74</strong><i><b style={{width:"92.5%"}}/></i></div><div><span>Bibliotecários</span><strong>06</strong><i><b style={{width:"7.5%"}}/></i></div></div></section><section className={styles.panel}><span className={styles.eyebrow}>ATENÇÃO</span><h2>Acompanhar pendências</h2><button type="button" className={styles.attentionItem} onClick={()=>setActiveMenu("Reservas")}><Icon name="calendar" size={18}/><span><strong>Reservas</strong><small>Solicitações e agendamentos</small></span><Icon name="chevron" size={15}/></button><button type="button" className={styles.attentionItem} onClick={()=>setActiveMenu("Biblioteca")}><Icon name="book" size={18}/><span><strong>Biblioteca</strong><small>Empréstimos e atrasos</small></span><Icon name="chevron" size={15}/></button></section></div></div>;
}

function AdminUsers({users,setUsers,bookings}:ReservationProps) {
 const [showForm,setShowForm]=useState(false),[name,setName]=useState(""),[role,setRole]=useState("Professor"),[search,setSearch]=useState("");
 const [created,setCreated]=useState<{name:string;key:string}|null>(null);
 const [editing,setEditing]=useState<string|null>(null);const [error,setError]=useState("");
 function createUser(event:FormEvent<HTMLFormElement>){event.preventDefault();const value=name.trim();if(!value)return;if(users.some(u=>u.name!==editing&&sameTeacher(u.name,value))){setError("Já existe um usuário com esse nome.");return;}if(editing){if(bookings.some(b=>sameTeacher(b.teacher,editing))&&(value!==editing||users.find(u=>u.name===editing)?.role!==role)){setError("Este usuário possui reservas vinculadas. Não é possível alterar nome ou perfil nesta etapa.");return;}setUsers(old=>old.map(u=>u.name===editing?{...u,name:value,role}:u));}else{const key="KV-"+crypto.randomUUID().slice(0,8).toUpperCase();setUsers(old=>[...old,{name:value,role,status:"Aguardando primeiro acesso",access:"Chave inicial criada"}]);setCreated({name:value,key});}setEditing(null);setError("");setName("");setShowForm(false);}
 function resetKey(user:Staff){const key="KV-"+crypto.randomUUID().slice(0,8).toUpperCase();setUsers(old=>old.map(u=>u.name===user.name?{...u,status:"Aguardando primeiro acesso",access:"Nova chave criada"}:u));setCreated({name:user.name,key});}
 const visible=users.filter(user=>(user.name+" "+user.role).toLowerCase().includes(search.toLowerCase()));
 return <div className={styles.roleContent}><SectionTitle eyebrow="GESTÃO DE ACESSO" title="Usuários" description="Contas de professores e bibliotecários."/><div className={styles.sectionActionRow}><button className={styles.primaryAction} type="button" onClick={()=>{setShowForm(v=>!v);setCreated(null);setEditing(null);setName("");setError("");}}><Icon name="plus" size={16}/> Novo usuário</button></div>
 {showForm&&<form className={styles.inlineEditor} onSubmit={createUser}><h3>{editing?"Editar usuário":"Criar conta individual"}</h3><label>Nome completo<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Nome completo"/></label><label>Perfil<select value={role} onChange={e=>setRole(e.target.value)}><option>Professor</option><option>Bibliotecário</option></select></label>{!editing&&<p>Chave de teste, sem acesso real.</p>}{error&&<p role="alert">{error}</p>}<div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setShowForm(false)}>Cancelar</button><button className={styles.primaryAction}>{editing?"Salvar alterações":"Criar usuário e chave"}</button></div></form>}
 {created&&<div className={styles.generatedKey}><div><strong>Chave inicial para {created.name}</strong><small>Chave de teste, sem acesso real.</small></div><code>{created.key}</code><button type="button" className={styles.secondaryAction} onClick={()=>navigator.clipboard?.writeText(created.key)}>Copiar</button></div>}
 {error&&!showForm&&<div role="alert" className={styles.infoStrip}>{error}</div>}<div className={styles.filterRow}><div className={styles.searchBox}><Icon name="users" size={17}/><input placeholder="Buscar por nome ou perfil" value={search} onChange={e=>setSearch(e.target.value)}/></div><span className={styles.filterChip}>{visible.length} usuários</span></div><div className={styles.panel}><div className={styles.tableHeading}><div><strong>Contas da plataforma</strong></div><span className={styles.chartBadge}>Protótipo</span></div><div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>USUÁRIO</th><th>PERFIL</th><th>SITUAÇÃO</th><th>ACESSO</th><th>AÇÕES</th></tr></thead><tbody>{visible.map((user,index)=><tr key={user.name+index}><td><strong>{user.name}</strong></td><td>{user.role}</td><td><span className={user.status==="Ativo"?styles.statusActive:styles.statusPending}>{user.status}</span></td><td>{user.access}</td><td><div className={styles.editorActions}><button className={styles.tableAction} onClick={()=>{setEditing(user.name);setName(user.name);setRole(user.role);setError("");setCreated(null);setShowForm(true);}}>Editar</button><button className={styles.secondaryAction} onClick={()=>resetKey(user)}>Nova chave</button><button className={styles.dangerAction} onClick={()=>{if(bookings.some(b=>sameTeacher(b.teacher,user.name))){setError("Usuário possui reservas vinculadas.");return;}if(window.confirm("Excluir este usuário de teste?"))setUsers(old=>old.filter(u=>u.name!==user.name));}}>Excluir</button></div></td></tr>)}</tbody></table></div></div><div className={styles.infoStrip}><Icon name="lock" size={18}/><span>Cadastro local, sem autenticação real.</span></div></div>;
}

function AdminClasses({classes,setClasses,students,setStudents,loans,setLoans}:ReservationProps) {
 const [selectedYear,setSelectedYear]=useState("6º ano"),[selectedClass,setSelectedClass]=useState<string|null>(null),[showClass,setShowClass]=useState(false),[showStudent,setShowStudent]=useState(false),[className,setClassName]=useState(""),[studentName,setStudentName]=useState("");
 const [classError,setClassError]=useState("");const [renameClass,setRenameClass]=useState("");const [editStudent,setEditStudent]=useState<string|null>(null);const [editName,setEditName]=useState("");
 const [transfer,setTransfer]=useState<Record<string,string>>({});
 const groups=[{title:"Ensino Fundamental",years:["6º ano","7º ano","8º ano","9º ano"]},{title:"Ensino Médio",years:["1º ano","2º ano","3º ano"]}];
 function addClass(e:FormEvent<HTMLFormElement>){e.preventDefault();const value=className.trim().toUpperCase();if(!value)return;const label=selectedYear.replace(" ano","")+" "+value;if((classes[selectedYear]||[]).includes(label)){setClassError("Essa turma já existe.");return;}setClasses(old=>({...old,[selectedYear]:[...(old[selectedYear]||[]),label]}));setClassError("");setClassName("");setShowClass(false);}
 function addStudent(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!selectedClass||!studentName.trim())return;if((students[selectedClass]||[]).includes(studentName.trim())){setClassError("Aluno já cadastrado nesta turma.");return;}setStudents(old=>({...old,[selectedClass]:[...(old[selectedClass]||[]),studentName.trim()]}));setClassError("");setStudentName("");setShowStudent(false);}
 return <div className={styles.roleContent}><SectionTitle eyebrow="ORGANIZAÇÃO ESCOLAR" title="Turmas" description="Turmas e alunos por ano escolar."/>{classError&&<div className={styles.infoStrip} role="alert">{classError}</div>}
 {!selectedClass?<><div className={styles.gradeManagement}>{groups.map(group=><section className={styles.panel} key={group.title}><span className={styles.eyebrow}>ANOS ESCOLARES</span><h2>{group.title}</h2><div className={styles.gradeManagementList}>{group.years.map(year=><button type="button" className={styles.gradeYearButton} key={year} onClick={()=>setSelectedYear(year)}><strong>{year}</strong><span>{(classes[year]||[]).length} turmas cadastradas</span><Icon name="chevron" size={15}/></button>)}</div></section>)}</div><section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>TURMAS CADASTRADAS</span><h2>{selectedYear}</h2></div><button className={styles.primaryAction} type="button" onClick={()=>setShowClass(true)}><Icon name="plus" size={15}/> Adicionar turma</button></div>{showClass&&<form className={styles.inlineEditor} onSubmit={addClass}><label>Identificação da turma<input value={className} onChange={e=>setClassName(e.target.value)} placeholder="Ex.: A, B ou C" required/></label><div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setShowClass(false)}>Cancelar</button><button className={styles.primaryAction}>Criar turma</button></div></form>}{(classes[selectedYear]||[]).length===0?<div className={styles.emptyState}><h3>Nenhuma turma cadastrada</h3><p>Adicione a primeira turma deste ano.</p></div>:<div className={styles.classChipGrid}>{(classes[selectedYear]||[]).map(item=><button type="button" className={styles.classChipButton} key={item} onClick={()=>setSelectedClass(item)}><strong>{item}</strong><small>{(students[item]||[]).length} alunos</small><Icon name="chevron" size={15}/></button>)}</div>}</section></>:<section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>{selectedYear.toUpperCase()}</span><h2>{selectedClass}</h2></div><button className={styles.secondaryAction} type="button" onClick={()=>setSelectedClass(null)}><Icon name="arrowLeft" size={15}/> Voltar às turmas</button></div><div className={styles.inlineEditor}><label>Alterar identificação da turma<input value={renameClass} onChange={e=>setRenameClass(e.target.value)} placeholder="Ex.: B"/></label><button type="button" className={styles.secondaryAction} disabled={!renameClass.trim()} onClick={()=>{const next=selectedYear.replace(" ano","")+" "+renameClass.trim().toUpperCase();if(Object.values(classes).flat().includes(next)){setClassError("Essa turma já existe.");return;}setClasses(old=>({...old,[selectedYear]:old[selectedYear].map(c=>c===selectedClass?next:c)}));setStudents(old=>{const copy={...old,[next]:old[selectedClass]||[]};delete copy[selectedClass];return copy;});setLoans(old=>old.map(l=>l.className===selectedClass?{...l,className:next}:l));setSelectedClass(next);setRenameClass("");setClassError("");}}>Salvar identificação</button></div><div className={styles.sectionActionRow}><button type="button" className={styles.dangerAction} onClick={()=>{if((students[selectedClass]||[]).length){setClassError("Transfira os alunos antes de excluir a turma.");return;}if(window.confirm("Excluir esta turma vazia?")){setClasses(old=>({...old,[selectedYear]:old[selectedYear].filter(c=>c!==selectedClass)}));setSelectedClass(null);}}}>Excluir turma</button></div><div className={styles.tableHeading}><div><strong>Alunos cadastrados</strong><small>Nome completo do aluno</small></div><button className={styles.primaryAction} type="button" onClick={()=>setShowStudent(true)}><Icon name="plus" size={15}/> Adicionar aluno</button></div>{showStudent&&<form className={styles.inlineEditor} onSubmit={addStudent}><label>Nome completo<input value={studentName} onChange={e=>setStudentName(e.target.value)} required/></label><div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setShowStudent(false)}>Cancelar</button><button className={styles.primaryAction}>Salvar aluno</button></div></form>}{editStudent&&<form className={styles.inlineEditor} onSubmit={e=>{e.preventDefault();const next=editName.trim();if(!next||((students[selectedClass]||[]).includes(next)&&next!==editStudent)){setClassError("Nome inválido ou duplicado.");return;}if(loans.some(l=>l.name===editStudent&&l.className===selectedClass)){setClassError("Aluno possui registros na biblioteca. Edição de nome será liberada após integração por identificador.");return;}setStudents(old=>({...old,[selectedClass]:old[selectedClass].map(n=>n===editStudent?next:n)}));setEditStudent(null);setClassError("");}}><label>Nome completo<input value={editName} onChange={e=>setEditName(e.target.value)} required/></label><div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setEditStudent(null)}>Cancelar</button><button className={styles.primaryAction}>Salvar nome</button></div></form>}<div className={styles.studentList}>{(students[selectedClass]||[]).map((name,index)=><div key={name}><span>{index+1}</span><strong>{name}</strong><button type="button" className={styles.tableAction} onClick={()=>{setEditStudent(name);setEditName(name);}}>Editar</button><select aria-label={`Transferir ${name} para`} className={styles.inlineSelect} value={transfer[name]||""} onChange={e=>setTransfer(old=>({...old,[name]:e.target.value}))}><option value="">Transferir para...</option>{Object.values(classes).flat().filter(c=>c!==selectedClass).map(c=><option key={c}>{c}</option>)}</select><button className={styles.tableAction} disabled={!transfer[name]} onClick={()=>{const target=transfer[name];if(!Object.values(classes).flat().includes(target)||(students[target]||[]).includes(name)){setClassError("Turma inválida ou aluno já cadastrado no destino.");return;}setStudents(old=>({...old,[selectedClass]:old[selectedClass].filter(n=>n!==name),[target]:[...(old[target]||[]),name]}));const grade=Object.keys(classes).find(g=>classes[g].includes(target))||selectedYear;setLoans(old=>old.map(l=>l.name===name&&l.className===selectedClass?{...l,className:target,grade,year:grade+("6789".includes(grade[0])?" do Ensino Fundamental":" do Ensino Médio")}:l));setClassError("");}}>Transferir</button><button className={styles.dangerAction} onClick={()=>{if(loans.some(l=>l.name===name&&l.className===selectedClass)){setClassError("Aluno possui registros na biblioteca. Resolva os empréstimos antes de excluir.");return;}if(window.confirm("Excluir este aluno de teste?"))setStudents(old=>({...old,[selectedClass]:old[selectedClass].filter(n=>n!==name)}));}}>Excluir</button></div>)}</div></section>}
 </div>;
}

function AdminSpaces({spaces,setSpaces,bookings}:ReservationProps) {
 const [spaceError,setSpaceError]=useState("");
 const [adding,setAdding]=useState(false),[removing,setRemoving]=useState(false),[name,setName]=useState(""),[type,setType]=useState("Sala de aula"),[capacity,setCapacity]=useState("");
 function add(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!name.trim())return;if(spaces.some(x=>sameTeacher(x.name,name))){setSpaceError("Este espaço já está cadastrado.");return;}setSpaceError("");setSpaces(old=>[...old,{name:name.trim(),type,capacity:capacity.trim()||"Não informada"}]);setName("");setCapacity("");setAdding(false);}
 return <div className={styles.roleContent}><SectionTitle eyebrow="ESTRUTURA ESCOLAR" title="Espaços" description="Ambientes disponíveis para reserva."/>{spaceError&&<div role="alert" className={styles.infoStrip}>{spaceError}</div>}<div className={styles.sectionActionRow}><button className={styles.primaryAction} type="button" onClick={()=>{setAdding(v=>!v);setRemoving(false);}}><Icon name="plus" size={15}/> Adicionar espaço</button><button className={styles.dangerAction} type="button" onClick={()=>{setRemoving(v=>!v);setAdding(false);}}><Icon name="minus" size={15}/> Remover espaço</button></div>{adding&&<form className={styles.inlineEditor} onSubmit={add}><h3>Adicionar espaço</h3><label>Nome<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Ex.: Sala de leitura"/></label><div className={styles.formTwoColumns}><label>Tipo<select value={type} onChange={e=>setType(e.target.value)}><option>Sala de aula</option><option>Tecnologia</option><option>Multimídia</option><option>Ciências</option><option>Leitura</option><option>Outro</option></select></label><label>Capacidade<input value={capacity} onChange={e=>setCapacity(e.target.value)} placeholder="Ex.: 30 pessoas"/></label></div><div className={styles.editorActions}><button type="button" className={styles.secondaryAction} onClick={()=>setAdding(false)}>Cancelar</button><button className={styles.primaryAction}>Salvar espaço</button></div></form>}{removing&&<div className={styles.inlineEditor}><h3>Remover espaço</h3><p>Selecione o ambiente que não existe mais na escola.</p>{spaces.map(space=><div className={styles.removeSpaceRow} key={space.name}><strong>{space.name}</strong><button type="button" className={styles.dangerAction} onClick={()=>{if(bookings.some(b=>b.space===space.name&&blocksSlot(b)&&b.date>=todayKey())){setSpaceError("O espaço possui reservas ativas. Cancele-as antes de remover.");return;}if(window.confirm("Remover este espaço?"))setSpaces(old=>old.filter(item=>item.name!==space.name));}}>Remover</button></div>)}</div>}<div className={styles.spaceGrid}>{spaces.map(space=><article className={styles.spaceCard} key={space.name}><span className={styles.spaceIcon}><Icon name="building" size={22}/></span><span className={styles.statusActive}>Ativo</span><h3>{space.name}</h3><p>{space.type} · {space.capacity}</p></article>)}</div><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Alterações locais, sem gravação no banco.</span></div></div>;
}

function AdminReservations(props:ReservationProps) {
 const {bookings,onStatus}=props;const [creating,setCreating]=useState(false);const [teacherFilter,setTeacherFilter]=useState("");const [spaceFilter,setSpaceFilter]=useState("");const [dateFilter,setDateFilter]=useState("");
 const today=todayKey();const [filter,setFilter]=useState("Todas");
 const active=bookings.filter(blocksSlot);const next=new Date(today+"T12:00:00");next.setDate(next.getDate()+7);const until=calendarDate(next.getFullYear(),next.getMonth(),next.getDate());
 return <div className={styles.roleContent}><SectionTitle eyebrow="AGENDA ESCOLAR" title="Reservas" description="Gerencie as solicitações de professores."/><div className={styles.reservationSummary}><div><small>PENDENTES</small><strong>{bookings.filter(b=>b.status==="Pendente").length}</strong></div><div><small>PRÓXIMOS 7 DIAS</small><strong>{active.filter(b=>b.date>=today&&b.date<until).length}</strong></div><div><small>ESPAÇOS RESERVADOS HOJE</small><strong>{new Set(active.filter(b=>b.date===today).map(b=>b.space)).size}</strong></div></div><div className={styles.sectionActionRow}><button type="button" className={styles.primaryAction} onClick={()=>setCreating(v=>!v)}>{creating?"Fechar formulário":"Nova reserva em nome de professor"}</button></div>{creating&&<TeacherReservations {...props} title="Nova reserva" admin setActiveMenu={()=>setCreating(false)}/>}<div className={styles.inlineEditor}><div className={styles.formTwoColumns}><label>Professor<input value={teacherFilter} onChange={e=>setTeacherFilter(e.target.value)} placeholder="Pesquisar professor"/></label><label>Espaço<select value={spaceFilter} onChange={e=>setSpaceFilter(e.target.value)}><option value="">Todos</option>{props.spaces.map(x=><option key={x.name}>{x.name}</option>)}</select></label><label>Data<input type="date" value={dateFilter} onChange={e=>setDateFilter(e.target.value)}/></label><label>Situação<select value={filter} onChange={e=>setFilter(e.target.value)}>{["Todas","Pendente","Confirmada","Utilizada","Não utilizada"].map(x=><option key={x}>{x}</option>)}</select></label></div><button type="button" className={styles.secondaryAction} onClick={()=>{setTeacherFilter("");setSpaceFilter("");setDateFilter("");setFilter("Todas");}}>Limpar filtros</button></div><BookingTable items={bookings.filter(b=>b.status!=="Cancelada"&&b.status!=="Recusada"&&(filter==="Todas"||b.status===filter)&&(!spaceFilter||b.space===spaceFilter)&&(!dateFilter||b.date===dateFilter)&&b.teacher.toLocaleLowerCase("pt-BR").includes(teacherFilter.trim().toLocaleLowerCase("pt-BR")))} onStatus={onStatus} admin/></div>;
}

function AdminLibrary() {
 return <div className={styles.roleContent}><SectionTitle eyebrow="ACOMPANHAMENTO DA BIBLIOTECA" title="Biblioteca" description="Empréstimos, devoluções e atrasos."/><div className={styles.adminStats}><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="users" size={19}/></span><small>ALUNOS CADASTRADOS</small><strong>—</strong><span>Sem dados</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="arrow" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>—</strong></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="clock" size={19}/></span><small>DEVOLUÇÕES PENDENTES</small><strong>—</strong><span>Conforme prazo definido</span></article><article className={styles.statFeature}><span className={styles.statIcon}><Icon name="bell" size={19}/></span><small>AVISOS DE ATRASO</small><strong>—</strong><span>Gerados após vencimento</span></article></div><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Os livros são registrados na ficha do aluno.</span></div></div>;
}

function AdminSettings() {
 const groups=[{icon:"users",title:"Contas e permissões",text:"Regras para criação de contas e perfis."},{icon:"building",title:"Dados da escola",text:"Nome e identificação da instituição."},{icon:"calendar",title:"Regras de agendamento",text:"Horários letivos, intervalos e conflitos."},{icon:"clock",title:"Funcionamento dos espaços",text:"Dias e horários de abertura."},{icon:"bell",title:"Notificações",text:"Avisos de reservas e devoluções."},{icon:"book",title:"Parâmetros da biblioteca",text:"Prazos e avisos de atraso."},{icon:"shield",title:"Segurança e auditoria",text:"Políticas de acesso e histórico."},{icon:"info",title:"Manutenção e dados",text:"Estado do sistema e dados de demonstração."}];
 const [active,setActive]=useState<string|null>(null),[saved,setSaved]=useState(false);
 return <div className={styles.roleContent}><SectionTitle eyebrow="CONTROLE DA PLATAFORMA" title="Configurações" description="Preferências da escola."/>
 {!active?<div className={styles.settingsGrid}>{groups.map(item=><button type="button" className={styles.settingCard} key={item.title} onClick={()=>{setActive(item.title);setSaved(false);}}><span><Icon name={item.icon} size={20}/></span><div><strong>{item.title}</strong><p>{item.text}</p></div><Icon name="chevron" size={17}/></button>)}</div>:<section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>CONFIGURAÇÃO</span><h2>{active}</h2></div><button type="button" className={styles.secondaryAction} onClick={()=>setActive(null)}><Icon name="arrowLeft" size={15}/> Voltar</button></div>
 {active==="Dados da escola"&&<div className={styles.settingsForm}><label>Nome da instituição<input defaultValue="Escola Estadual Felício Pereira de Araújo"/></label><label>Nome da plataforma<input defaultValue="Kaavora"/></label></div>}
 {active==="Contas e permissões"&&<div className={styles.settingsForm}><label>Criação de contas<select defaultValue="Somente administrador"><option>Somente administrador</option></select></label><label>Perfis com acesso<select defaultValue="Professor e Bibliotecário"><option>Professor e Bibliotecário</option></select></label><label>Senha inicial<select defaultValue="Uso único com troca obrigatória"><option>Uso único com troca obrigatória</option></select></label></div>}
 {active==="Regras de agendamento"&&<div className={styles.settingsForm}><p>Períodos permitidos para reserva.</p>{["07:00–07:50","07:50–08:40","08:40–09:30","09:50–10:40","10:40–11:30","11:30–12:15","13:00–13:50","13:50–14:40","14:40–15:30","15:50–16:40","16:40–17:30"].map(time=><label className={styles.checkSetting} key={time}><input type="checkbox" defaultChecked/> Permitir {time}</label>)}<small>Intervalos bloqueados: 09:30–09:50, 12:15–13:00 e 15:30–15:50.</small></div>}
 {active==="Funcionamento dos espaços"&&<div className={styles.settingsForm}><label>Abre às<input type="time" defaultValue="07:00"/></label><label>Encerra às<input type="time" defaultValue="17:30"/></label><label>Dias<select defaultValue="Segunda a sexta"><option>Segunda a sexta</option><option>Segunda a sábado</option></select></label></div>}
 {active==="Notificações"&&<div className={styles.settingsForm}>{["Solicitações de reserva","Alterações e cancelamentos","Atrasos na biblioteca"].map(item=><label className={styles.checkSetting} key={item}><input type="checkbox" defaultChecked/> {item}</label>)}</div>}
 {active==="Parâmetros da biblioteca"&&<div className={styles.settingsForm}><label>Prazo padrão em dias<input type="number" min="1" defaultValue="7"/></label><label>Avisar após o vencimento<select defaultValue="Sim"><option>Sim</option><option>Não</option></select></label><p>A data prevista pode ser definida individualmente em cada empréstimo.</p></div>}
 {active==="Manutenção e dados"&&<div className={styles.settingsForm}><p>Banco de dados ainda não conectado.</p><label>Estado do sistema<select defaultValue="Protótipo"><option>Protótipo</option><option>Conectado</option></select></label><label>Rotina de cópias<select defaultValue="A configurar"><option>A configurar</option><option>Diária</option><option>Semanal</option></select></label></div>}
 {active==="Segurança e auditoria"&&<div className={styles.settingsForm}><p>Contas individuais e chaves iniciais de uso único, com troca obrigatória de senha.</p><label>Tempo de sessão<select defaultValue="Até sair da conta"><option>Até sair da conta</option><option>30 minutos</option><option>1 hora</option></select></label></div>}
 <div className={styles.editorActions}><button type="button" className={styles.primaryAction} onClick={()=>setSaved(true)}>Salvar configurações</button>{saved&&<span className={styles.savedMessage}>Ação simulada. Preferências não persistidas.</span>}</div></section>}
 <div className={styles.infoStrip}><Icon name="info" size={18}/><span>Configurações de teste, sem efeito nas permissões reais.</span></div></div>;
}

function TeacherOverview({setActiveMenu,bookings,username,spaces}:ReservationProps & {setActiveMenu:(menu:string)=>void}) {
 const [date,setDate]=useState(todayKey);const mine=bookings.filter(b=>sameTeacher(b.teacher,username)&&blocksSlot(b)&&b.date>=todayKey()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));const schoolSpaces=spaces.map(x=>x.name);const free=schoolSpaces.filter(space=>schoolSlots.some(time=>!bookings.some(b=>blocksSlot(b)&&b.date===date&&b.space===space&&b.time===time))).length;
 return <div className={styles.roleContent}><div className={styles.teacherWelcome}><div><span className={styles.eyebrow}>SUA ROTINA ESCOLAR</span><h2>Agenda de aulas</h2></div><span className={styles.teacherIllustration}><Icon name="calendar" size={38}/></span></div><div className={styles.teacherQuickGrid}><article><span><Icon name="calendar" size={19}/></span><small>RESERVAS FUTURAS</small><strong>{mine.length}</strong></article><article><span><Icon name="clock" size={19}/></span><small>PRÓXIMO HORÁRIO</small><strong>{mine[0]?.time||"—"}</strong>{mine[0]&&<p>{displayDate(mine[0].date)} · {mine[0].space}</p>}</article><article><span><Icon name="building" size={19}/></span><small>ESPAÇOS DISPONÍVEIS</small><strong>{free}/{schoolSpaces.length}</strong><p>Com horário livre em {displayDate(date)}</p><button type="button" className={styles.tableAction} onClick={()=>setActiveMenu("Disponibilidade")}>Ver agenda</button></article></div><div className={styles.teacherBottomGrid}><CalendarPanel allBookings={bookings} initialDate={date} onDateChange={setDate}/><section className={styles.panel}><span className={styles.eyebrow}>SUA AGENDA</span><h2>Atalhos</h2><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Nova reserva")}><span className={styles.taskNumber}>01</span><span><strong>Nova reserva</strong></span><Icon name="chevron" size={16}/></button><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Minhas reservas")}><span className={styles.taskNumber}>02</span><span><strong>Minhas reservas</strong></span><Icon name="chevron" size={16}/></button><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Disponibilidade")}><span className={styles.taskNumber}>03</span><span><strong>Consultar disponibilidade</strong></span><Icon name="chevron" size={16}/></button></section></div></div>;
}

function TeacherReservations({title,bookings,username,onCreate,onStatus,setActiveMenu,spaces,users,admin=false}:ReservationProps & {title:string;setActiveMenu:(menu:string)=>void;admin?:boolean}) {
 const schoolSpaces=spaces.map(x=>x.name);const [teacher,setTeacher]=useState("");const responsible=admin?teacher.trim():username.trim();
 const [space,setSpace]=useState(""),[date,setDate]=useState(""),[turn,setTurn]=useState("Matutino"),[times,setTimes]=useState<string[]>([]),[purpose,setPurpose]=useState(""),[error,setError]=useState("");
 const occupied=(slot:string)=>bookings.some(b=>blocksSlot(b)&&b.date===date&&b.time===slot&&(b.space===space||sameTeacher(b.teacher,responsible)));
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!responsible||!space||!date||date<todayKey()||!times.length||!purpose.trim()){setError("Preencha todos os campos e selecione horários válidos.");return;}if(times.some(slot=>occupied(slot)||slotPassed(date,slot))){setError("Um dos horários já está reservado.");return;}const id=crypto.randomUUID();const items:Booking[]=times.map((time,index)=>({id:id+"-"+index,date,time,space,teacher:responsible,purpose:purpose.trim(),status:admin?"Confirmada":"Pendente"}));if(!onCreate(items)){setError("Horário indisponível. Confira a agenda.");return;}setError("");setTimes([]);setPurpose("");setActiveMenu("Minhas reservas");}
 return <div className={styles.roleContent}><SectionTitle eyebrow="ORGANIZAÇÃO DE ESPAÇOS" title={title} description={title==="Nova reserva"?"Informe espaço, data, períodos e finalidade.":"Acompanhe a situação das suas solicitações."}/>
 {title==="Nova reserva"?<div className={styles.bookingForm}><form onSubmit={submit}>{admin&&<label>Professor<select value={teacher} onChange={e=>{setTeacher(e.target.value);setTimes([]);}} required><option value="">Selecione um professor</option>{users.filter(u=>u.role==="Professor").map(u=><option key={u.name}>{u.name}</option>)}</select></label>}<label>Espaço escolar<select value={space} onChange={e=>{setSpace(e.target.value);setTimes([]);}} required><option value="">Selecione um espaço</option>{schoolSpaces.map(x=><option key={x}>{x}</option>)}</select></label><div className={styles.formTwoColumns}><label>Data<input type="date" value={date} onChange={e=>{setDate(e.target.value);setTimes([]);}} min={todayKey()} required/></label><label>Turno<select value={turn} onChange={e=>{setTurn(e.target.value);setTimes([]);}}><option>Matutino</option><option>Vespertino</option></select></label></div><fieldset className={styles.slotPicker}><legend>Horários</legend><div className={styles.slotGrid}>{schoolSlots.filter((_,index)=>turn==="Matutino"?index<6:index>=6).map(slot=><label className={times.includes(slot)?styles.slotSelected:""} key={slot}><input type="checkbox" disabled={!responsible||!space||!date||occupied(slot)||slotPassed(date,slot)} checked={times.includes(slot)} onChange={e=>setTimes(old=>e.target.checked?[...old,slot]:old.filter(x=>x!==slot))}/>{slot}{slotPassed(date,slot)&&date?" · Encerrado":occupied(slot)?" · Ocupado":""}</label>)}</div><small>Recreios: 09:30–09:50 e 15:30–15:50. Almoço: 12:15–13:00.</small></fieldset><label>Finalidade<textarea rows={3} value={purpose} onChange={e=>setPurpose(e.target.value)} placeholder="Informe atividade, disciplina e turma." required/></label>{error&&<p role="alert" className={styles.infoStrip}>{error}</p>}<button className={styles.primaryAction} type="submit" disabled={!responsible||!space||!date||!times.length||!purpose.trim()}><Icon name="calendar" size={16}/> {admin?"Confirmar reserva":"Enviar solicitação"}</button></form></div>:<BookingTable items={bookings.filter(b=>sameTeacher(b.teacher,username)&&b.status!=="Cancelada"&&b.status!=="Recusada")} onStatus={onStatus}/>}</div>;
}

function TeacherAvailability({bookings,spaces}:ReservationProps) {
 const [space,setSpace]=useState("Todos os espaços");
 return <div className={styles.roleContent}><SectionTitle eyebrow="CONSULTA DE HORÁRIOS" title="Disponibilidade" description="Filtre por espaço e data."/><div className={styles.inlineEditor}><label>Espaço escolar<select value={space} onChange={e=>setSpace(e.target.value)}><option>Todos os espaços</option>{spaces.map(x=><option key={x.name}>{x.name}</option>)}</select></label></div><CalendarPanel space={space} allBookings={bookings}/></div>;
}

function LibrarianOverview({setActiveMenu,classes,students,loans,libraryCancellations}:{setActiveMenu:(menu:string)=>void} & ReservationProps) {
 const [year,setYear]=useState("6º ano"),[className,setClassName]=useState("6º A"),[searched,setSearched]=useState(false);
 const classOptions=classes;const active=loans.filter(l=>!libraryCancellations.some(c=>c.name===l.name&&c.book===l.book&&c.loanDate===l.loanDate));
 return <div className={styles.roleContent}><div className={styles.libraryWelcome}><div><span className={styles.eyebrow}>BIBLIOTECA ESCOLAR</span><h2>Controle de empréstimos</h2></div><span><Icon name="book" size={39}/></span></div><div className={styles.libraryStats}><article><span><Icon name="users" size={19}/></span><small>ALUNOS CADASTRADOS</small><strong>{studentDirectory(classes,students).length}</strong></article><article><span><Icon name="arrow" size={19}/></span><small>EMPRÉSTIMOS ATIVOS</small><strong>{active.length}</strong></article><article><span><Icon name="clock" size={19}/></span><small>DEVOLUÇÕES PENDENTES</small><strong>{active.length}</strong></article><article><span><Icon name="bell" size={19}/></span><small>AVISOS</small><strong>{active.filter(l=>l.dueDate.split("/").reverse().join("-")<todayKey()).length}</strong></article></div>
 <div className={styles.libraryOverviewGrid}><section className={styles.panel}><div className={styles.panelHeading}><div><span className={styles.eyebrow}>LOCALIZAR FICHA</span><h2>Buscar aluno</h2></div></div><div className={styles.settingsForm}><label>Etapa e ano<select value={year} onChange={e=>{setYear(e.target.value);setClassName(classOptions[e.target.value]?.[0]||"");setSearched(false);}}>{["6º ano","7º ano","8º ano","9º ano","1º ano","2º ano","3º ano"].map(y=><option key={y}>{y}</option>)}</select></label><label>Turma<select value={className} onChange={e=>{setClassName(e.target.value);setSearched(false);}}>{(classOptions[year]||[]).map(c=><option key={c}>{c}</option>)}</select></label></div><button type="button" className={styles.primaryAction} disabled={!className} onClick={()=>setSearched(true)}>Localizar alunos</button>{searched&&<div className={styles.infoStrip}><Icon name="users" size={17}/><span>Turma {className} selecionada. Abra a área Alunos para pesquisar e acessar as fichas.</span><button type="button" className={styles.tableAction} onClick={()=>setActiveMenu("Alunos")}>Abrir alunos</button></div>}</section>
 <section className={styles.panel}><span className={styles.eyebrow}>PENDÊNCIAS</span><h2>Acompanhamento</h2><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Devoluções")}><span><strong>Devoluções previstas</strong><small>Prazos de entrega</small></span><Icon name="chevron" size={16}/></button><button type="button" className={styles.teacherTaskButton} onClick={()=>setActiveMenu("Avisos")}><span><strong>Alunos em atraso</strong><small>Livros com prazo vencido</small></span><Icon name="chevron" size={16}/></button></section></div><div className={styles.infoStrip}><Icon name="info" size={18}/><span>Os empréstimos são registrados na ficha do aluno.</span></div></div>;
}

function LibrarianSection({title,username,libraryCancellations,onLibraryCancel,classes:schoolClasses,students,loans}:ReservationProps & {title:string}) {
 const records=loans;const directory=studentDirectory(schoolClasses,students).map(r=>({...r,book:"",loanDate:"",dueDate:""}));
 const [search,setSearch]=useState(""),[grade,setGrade]=useState("Todos os anos"),[className,setClassName]=useState("Todas as turmas"),[selected,setSelected]=useState<string|null>(null),[sent,setSent]=useState<string[]>([]);
 const [selectedYearTab,setSelectedYearTab]=useState("Ensino Fundamental");
 const [cancelLoan,setCancelLoan]=useState<typeof records[number]|null>(null);const loanDialog=useRef<HTMLDialogElement>(null);const activeRecords=records.filter(r=>!libraryCancellations.some(c=>c.name===r.name&&c.book===r.book&&c.loanDate===r.loanDate));
 const scopedRecords=title==="Alunos"?directory.filter(r=>selectedYearTab==="Ensino Fundamental"?["6º ano","7º ano","8º ano","9º ano"].includes(r.grade):["1º ano","2º ano","3º ano"].includes(r.grade)):activeRecords;
 const classes=Array.from(new Set(scopedRecords.filter(r=>grade==="Todos os anos"||r.grade===grade).map(r=>r.className)));
 const filtered=scopedRecords.filter(r=>(r.name+" "+r.book+" "+r.className).toLowerCase().includes(search.toLowerCase())&&(grade==="Todos os anos"||r.grade===grade)&&(className==="Todas as turmas"||r.className===className));
 const overdue=activeRecords.filter(r=>{const [d,m,y]=r.dueDate.split("/").map(Number);return calendarDate(y,m-1,d)<todayKey();});
 const current=directory.find(r=>r.className+"|"+r.name===selected);
 const description:Record<string,string>={"Alunos":"Filtre por etapa, ano e turma, pesquise pelo nome e abra a ficha individual.","Empréstimos":"Consulte quem retirou cada livro e em qual data.","Devoluções":"Acompanhe a data prevista de devolução de cada empréstimo ativo.","Avisos":"Somente alunos com devolução vencida aparecem aqui. Registre quando o aviso for enviado."};
 if(title==="Alunos"&&current)return <div className={styles.roleContent}><SectionTitle eyebrow="FICHA INDIVIDUAL DO ALUNO" title={current.name} description="Dados escolares e histórico de empréstimos."/><div className={styles.studentProfile}><div><small>NOME COMPLETO</small><strong>{current.name}</strong></div><div><small>ANO / SÉRIE</small><strong>{current.year}</strong></div><div><small>TURMA</small><strong>{current.className}</strong></div></div><section className={styles.panel}><div className={styles.tableHeading}><div><strong>Histórico de empréstimos</strong><small>Livro informado no momento da retirada.</small></div></div><div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>LIVRO</th><th>DATA DO EMPRÉSTIMO</th><th>DEVOLUÇÃO PREVISTA</th></tr></thead><tbody>{records.filter(r=>r.name===current.name&&r.className===current.className).map(r=><tr key={r.book+r.loanDate}><td><strong>{r.book}</strong></td><td>{r.loanDate}</td><td>{r.dueDate}{libraryCancellations.some(c=>c.name===r.name&&c.book===r.book&&c.loanDate===r.loanDate)&&<small>Empréstimo cancelado</small>}</td></tr>)}</tbody></table></div></section><button type="button" className={styles.secondaryAction} onClick={()=>setSelected(null)}><Icon name="arrowLeft" size={15}/> Voltar aos alunos</button></div>;
 const rows=title==="Alunos"?filtered:title==="Empréstimos"?filtered: title==="Devoluções"?activeRecords:overdue;
 return <div className={styles.roleContent}><SectionTitle eyebrow="GESTÃO DA BIBLIOTECA" title={title} description={description[title]}/>
 {title==="Alunos"&&<div className={styles.gradeTabs}><button type="button" className={selectedYearTab==="Ensino Fundamental"?styles.gradeTabActive:styles.gradeTab} onClick={()=>{setSelectedYearTab("Ensino Fundamental");setGrade("Todos os anos");setClassName("Todas as turmas");}}>Ensino Fundamental · 6º ao 9º</button><button type="button" className={selectedYearTab==="Ensino Médio"?styles.gradeTabActive:styles.gradeTab} onClick={()=>{setSelectedYearTab("Ensino Médio");setGrade("Todos os anos");setClassName("Todas as turmas");}}>Ensino Médio · 1º ao 3º</button></div>}
 {(title==="Alunos"||title==="Empréstimos")&&<div className={styles.filterRow}><div className={styles.searchBox}><Icon name="users" size={16}/><input placeholder={title==="Alunos"?"Pesquisar aluno por nome":"Pesquisar aluno ou livro"} value={search} onChange={e=>setSearch(e.target.value)}/></div>{title==="Alunos"&&<><select className={styles.inlineSelect} value={grade} onChange={e=>{setGrade(e.target.value);setClassName("Todas as turmas");}}><option>Todos os anos</option>{["6º ano","7º ano","8º ano","9º ano","1º ano","2º ano","3º ano"].map(y=><option key={y}>{y}</option>)}</select><select className={styles.inlineSelect} value={className} onChange={e=>setClassName(e.target.value)}><option>Todas as turmas</option>{classes.map(c=><option key={c}>{c}</option>)}</select></>}</div>}
 
 
 <div className={styles.panel}><div className={styles.tableHeading}><div><strong>{title==="Alunos"?"Alunos cadastrados":title==="Empréstimos"?"Empréstimos realizados":title==="Devoluções"?"Devoluções previstas":"Alunos em atraso"}</strong><small>{title==="Avisos"?overdue.length+" aluno(s) com prazo vencido":""}</small></div><span className={styles.chartBadge}>Protótipo</span></div>
 {title==="Avisos"?overdue.length===0?<div className={styles.emptyState}><h3>Nenhum atraso identificado</h3></div>:<div className={styles.overdueList}>{overdue.map(r=><div className={styles.overdueRow} key={r.name}><div><strong>{r.name}</strong><small>{r.className} · {r.year} · {r.book} · Venceu em {r.dueDate}</small></div><button type="button" className={styles.primaryAction} onClick={()=>setSent(old=>old.includes(r.name)?old:[...old,r.name])}>{sent.includes(r.name)?"Avisado":"Avisar"}</button></div>)}</div>:<div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr>{(title==="Alunos"?["ALUNO","ANO / SÉRIE","TURMA","FICHA"]:title==="Empréstimos"?["ALUNO","ANO / SÉRIE","TURMA","LIVRO","DATA DO EMPRÉSTIMO"]:["ALUNO","ANO / SÉRIE","TURMA","LIVRO","DEVOLUÇÃO PREVISTA"]).map(h=><th key={h}>{h}</th>)}{title==="Empréstimos"&&<th>AÇÕES</th>}</tr></thead><tbody>{rows.map(r=><tr key={r.name}>{title==="Alunos"?<><td><strong>{r.name}</strong></td><td>{r.year}</td><td>{r.className}</td><td><button type="button" className={styles.tableAction} onClick={()=>setSelected(r.className+"|"+r.name)}>Abrir ficha</button></td></>:<><td><strong>{r.name}</strong></td><td>{r.year}</td><td>{r.className}</td><td>{r.book}</td><td>{title==="Empréstimos"?r.loanDate:r.dueDate}</td>{title==="Empréstimos"&&<td><button type="button" className={styles.dangerAction} onClick={()=>{setCancelLoan(r);loanDialog.current?.showModal();}}>Cancelar registro</button></td>}</>}</tr>)}</tbody></table></div>}
 </div><dialog ref={loanDialog} className={styles.cancelDialog} aria-labelledby="loan-cancel-title" onClose={()=>setCancelLoan(null)}>{cancelLoan&&<div className={styles.cancelDialogBody}><h2 id="loan-cancel-title">Cancelar registro de empréstimo?</h2><p>Use esta opção para corrigir um registro indevido. Não equivale à devolução do livro.</p><div className={styles.cancelDialogDetails}><strong>{cancelLoan.book}</strong><span>{cancelLoan.name} · {cancelLoan.loanDate}</span></div><div className={styles.cancelDialogActions}><button type="button" className={styles.secondaryAction} onClick={()=>loanDialog.current?.close()}>Manter registro</button><button type="button" className={styles.primaryAction} onClick={()=>{onLibraryCancel({id:crypto.randomUUID(),name:cancelLoan.name,book:cancelLoan.book,loanDate:cancelLoan.loanDate,by:username.trim(),at:new Date().toISOString()});loanDialog.current?.close();}}>Cancelar registro</button></div></div>}</dialog></div>;
}

function ActiveRoleContent({ role, menu, setActiveMenu, ...reservation }: ReservationProps & { role: RoleKey; menu: string; setActiveMenu:(menu:string)=>void }) {
  if(menu==="Histórico"){
    if(role==="librarian"){const items=reservation.libraryCancellations.filter(c=>sameTeacher(c.by,reservation.username));return <div className={styles.roleContent}><SectionTitle eyebrow="BIBLIOTECA" title="Cancelamentos" description="Registros de empréstimo cancelados por você."/><div className={styles.panel}>{items.length===0?<div className={styles.emptyState}><h3>Nenhum cancelamento registrado</h3></div>:<div className={styles.tableScroll}><table className={styles.dataTable}><thead><tr><th>ALUNO</th><th>LIVRO</th><th>EMPRÉSTIMO</th><th>CANCELADO EM</th><th>RESPONSÁVEL</th></tr></thead><tbody>{items.map(c=><tr key={c.id}><td>{c.name}</td><td>{c.book}</td><td>{c.loanDate}</td><td>{new Date(c.at).toLocaleString("pt-BR")}</td><td>{c.by}</td></tr>)}</tbody></table></div>}</div></div>;}
    const items=reservation.bookings.filter(b=>(b.status==="Cancelada"||b.status==="Recusada")&&(role==="admin"?(b.cancelledBy?.role==="admin"||!b.cancelledBy):sameTeacher(b.teacher,reservation.username)));
    return <div className={styles.roleContent}><SectionTitle eyebrow="AGENDA ESCOLAR" title="Histórico" description={role==="admin"?"Cancelamentos e recusas da direção.":"Suas reservas canceladas ou recusadas."}/><BookingTable items={items} onStatus={reservation.onStatus} admin={role==="admin"} history/></div>;
  }
  if (role === "admin") {
    if (menu === "Visão geral") return <AdminOverview setActiveMenu={setActiveMenu}/>;
    if (menu === "Usuários") return <AdminUsers {...reservation}/>;
    if (menu === "Turmas") return <AdminClasses {...reservation}/>;
    if (menu === "Espaços") return <AdminSpaces {...reservation}/>;
    if (menu === "Reservas") return <AdminReservations {...reservation}/>;
    if (menu === "Biblioteca") return <AdminLibrary/>;
    return <AdminSettings/>;
  }
  if (role === "teacher") {
    if (menu === "Visão geral") return <TeacherOverview {...reservation} setActiveMenu={setActiveMenu}/>;
    if (menu === "Disponibilidade") return <TeacherAvailability {...reservation}/>;
    return <TeacherReservations {...reservation} title={menu} setActiveMenu={setActiveMenu}/>;
  }
  if (menu === "Visão geral") return <LibrarianOverview {...reservation} setActiveMenu={setActiveMenu}/>;
  return <LibrarianSection {...reservation} title={menu}/>;
}

export default function Home() {
  const [selectedRole, setSelectedRole] = useState<RoleKey | null>(null);
  const [activeMenu, setActiveMenu] = useState("Visão geral");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isDemoLoggedIn, setIsDemoLoggedIn] = useState(false);
  const [bookings,setBookings]=useState<Booking[]>(initialBookings);
  const [loans,setLoans]=useState(initialLoans);
  const [users,setUsers]=useState(initialStaff),[classes,setClasses]=useState(initialClasses),[students,setStudents]=useState(initialStudents),[spaces,setSpaces]=useState(initialSpaces);
  type Notice={id:string;teacher:string;text:string;read:boolean};
  const [notices,setNotices]=useState<Notice[]>([]);
  const [libraryCancellations,setLibraryCancellations]=useState<LibraryCancellation[]>([]);
  function cancelLibraryLoan(item:LibraryCancellation){if(selectedRole!=="librarian")return;setLibraryCancellations(old=>old.some(c=>c.name===item.name&&c.book===item.book&&c.loanDate===item.loanDate)?old:[item,...old]);setFeedback("Registro de empréstimo cancelado.");}
  const [loaded,setLoaded]=useState(false);
  const [storageError,setStorageError]=useState(false);
  const [showNotices,setShowNotices]=useState(false);
  const [feedback,setFeedback]=useState("");
  useEffect(()=>{
    try {
      const raw=localStorage.getItem("kaavora-reservas-v1");
      if(raw){const saved=JSON.parse(raw);if(Array.isArray(saved.bookings)&&Array.isArray(saved.notices)){setBookings(saved.bookings);setNotices(saved.notices);if(Array.isArray(saved.users))setUsers(saved.users);if(saved.classes&&typeof saved.classes==="object")setClasses(saved.classes);if(saved.students&&typeof saved.students==="object")setStudents(saved.students);if(Array.isArray(saved.loans))setLoans(saved.loans);if(Array.isArray(saved.spaces))setSpaces(saved.spaces);if(Array.isArray(saved.libraryCancellations))setLibraryCancellations(saved.libraryCancellations);}}
    } catch {setStorageError(true);}
    setLoaded(true);
  },[]);
  useEffect(()=>{
    if(!loaded)return;
    try {localStorage.setItem("kaavora-reservas-v1",JSON.stringify({bookings,notices,libraryCancellations,users,classes,students,spaces,loans}));}
    catch {setStorageError(true);}
  },[bookings,notices,libraryCancellations,users,classes,students,spaces,loans,loaded]);
  useEffect(()=>{if(!feedback)return;const timer=setTimeout(()=>setFeedback(""),4500);return()=>clearTimeout(timer);},[feedback]);
  const myNotices=selectedRole==="teacher"?notices.filter(n=>sameTeacher(n.teacher,username)):[];
  const unread=myNotices.filter(n=>!n.read).length;
  function createBookings(items:Booking[]) {
    if((selectedRole!=="teacher"&&selectedRole!=="admin")||items.some(item=>!item.teacher.trim()||!spaces.some(x=>x.name===item.space)||!schoolSlots.includes(item.time)||slotPassed(item.date,item.time)||bookings.some(b=>blocksSlot(b)&&b.date===item.date&&b.time===item.time&&(b.space===item.space||sameTeacher(b.teacher,item.teacher)))))return false;
    setBookings(old=>[...old,...items]);if(selectedRole==="admin"){setNotices(old=>[...items.map(b=>({id:crypto.randomUUID(),teacher:b.teacher,text:"Reserva confirmada pela direção · "+b.space+" · "+displayDate(b.date)+" · "+b.time,read:false})),...old]);setFeedback("Reserva confirmada.");}else setFeedback("Solicitação enviada. Aguarde a análise da direção.");return true;
  }
  function changeBookingStatus(id:string,status:BookingStatus,reason?:string) {
    const booking=bookings.find(b=>b.id===id);
    if(!booking)return;
    const admin=selectedRole==="admin";
    const owner=selectedRole==="teacher"&&sameTeacher(booking.teacher,username);
    if(!admin&&!owner)return;
    const allowed=(admin&&booking.status==="Pendente"&&(status==="Confirmada"||status==="Recusada"))||
      ((booking.status==="Pendente"||booking.status==="Confirmada")&&status==="Cancelada"&&booking.date>=todayKey())||
      (booking.status==="Confirmada"&&booking.date<todayKey()&&(status==="Utilizada"||status==="Não utilizada"));
    if(!allowed||((status==="Recusada"||status==="Cancelada")&&(!reason?.trim()||reason.trim().length>500)))return;
    setBookings(old=>old.map(b=>b.id===id?{...b,status,...(status==="Recusada"?{rejectionReason:reason?.trim()}:status==="Cancelada"?{cancellationReason:reason?.trim()}: {}),...((status==="Cancelada"||status==="Recusada")&&selectedRole?{cancelledBy:{role:selectedRole,name:username.trim()},closedAt:new Date().toISOString()}:{})}:b));
    const label=status==="Confirmada"?"Reserva aprovada":status==="Recusada"?"Solicitação recusada":status==="Cancelada"?"Reserva cancelada":"Utilização registrada";
    setFeedback(label+".");
    if(admin)setNotices(old=>[{id:crypto.randomUUID(),teacher:booking.teacher,text:label+" · "+booking.space+" · "+displayDate(booking.date)+" · "+booking.time+((status==="Recusada"||status==="Cancelada")?" · Motivo: "+reason?.trim():""),read:false},...old]);
  }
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
    setShowNotices(false);
    setFeedback("");
    setSelectedRole(null);
    setUsername("");
    setPassword("");
  }

  if (currentRole && activeItem && isDemoLoggedIn) {
    return (
      <main className={styles.workspace}>
        <aside className={styles.sidebar}>
          <div className={styles.brandButton}>
            <span className={styles.brandMark} role="img" aria-label="Logo Kaavora" />
            <span className={styles.brandText}><strong>Kaavora</strong></span>
          </div>
          <div className={styles.sidebarLabel}>ÁREA DE TRABALHO</div>
          <nav className={styles.navigation} aria-label="Navegação principal">
            {currentRole.menu.map((item) => (
              <button key={item.label} className={`${styles.navItem} ${activeMenu === item.label ? styles.navActive : ""}`} aria-current={activeMenu === item.label ? "page" : undefined} onClick={() => setActiveMenu(item.label)}>
                <Icon name={item.icon} size={18} /><span>{item.label}</span><Icon name="chevron" size={15} />
              </button>
            ))}
          </nav>
          <div className={styles.sidebarBottom}>
            
            <button className={styles.backButton} onClick={logout}><Icon name="arrowLeft" size={17} /> Sair</button>
          </div>
        </aside>

        <section className={styles.dashboard}>
          <header className={styles.topbar}>
            <div className={styles.breadcrumb}>Kaavora <Icon name="chevron" size={14} /> <strong>{currentRole.shortName}</strong></div>
            <div className={styles.topbarRight}>
              <span className={styles.demoPill}><span /> AMBIENTE DE TESTE</span>
              {selectedRole==="teacher"&&<button type="button" className={styles.secondaryAction} aria-expanded={showNotices} onClick={()=>setShowNotices(v=>!v)}><Icon name="bell" size={17}/> Notificações{unread>0?" ("+unread+")":""}</button>}
              <div className={styles.avatar}>{username.trim().charAt(0).toUpperCase()}</div>
            </div>
          </header>

          <div className={styles.dashboardContent}>
            {feedback&&<div role="status" className={styles.infoStrip}><Icon name="check" size={18}/><span>{feedback}</span><button type="button" className={styles.tableAction} onClick={()=>setFeedback("")}>Fechar</button></div>}
            {storageError&&<div role="alert" className={styles.infoStrip}>Não foi possível acessar o armazenamento local. Os registros podem não ser mantidos ao recarregar.</div>}
            {showNotices&&selectedRole==="teacher"&&<section className={styles.panel}><div className={styles.tableHeading}><strong>Notificações de reservas</strong><button className={styles.tableAction} type="button" onClick={()=>setNotices(old=>old.map(n=>sameTeacher(n.teacher,username)?{...n,read:true}:n))}>Marcar como lidas</button></div>{myNotices.length===0?<p>Nenhuma notificação.</p>:myNotices.map(n=><div className={styles.infoStrip} key={n.id}><span>{n.read?"Lida":"Nova"} · {n.text}</span></div>)}</section>}
            <div className={styles.demoNotice}><Icon name="bell" size={17} /><span>Dados fictícios. Não insira dados pessoais reais.</span></div>
            <div className={styles.dashboardHeading}>
              <div><span className={styles.eyebrow}>{currentRole.eyebrow}</span><h1>{activeMenu === "Visão geral" ? `Olá, ${username.trim()}` : activeMenu}</h1></div>
              <span className={styles.roleTag}><Icon name={currentRole.icon} size={16} /> {currentRole.name}</span>
            </div>

            <ActiveRoleContent role={selectedRole!} menu={activeMenu} setActiveMenu={setActiveMenu} bookings={bookings} loans={loans} setLoans={setLoans} users={users} setUsers={setUsers} classes={classes} setClasses={setClasses} students={students} setStudents={setStudents} spaces={spaces} setSpaces={setSpaces} username={username} libraryCancellations={libraryCancellations} onLibraryCancel={cancelLibraryLoan} onCreate={createBookings} onStatus={changeBookingStatus} />
            <footer className={styles.dashboardFooter}>Kaavora · Escola Estadual Felício Pereira de Araújo</footer>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.loginPage}>
      <section className={styles.loginBrandPanel}>
        <div className={styles.loginBrand}>
          <span className={styles.brandMark} role="img" aria-label="Logo Kaavora" />
          <span><strong>Kaavora</strong></span>
        </div>
        <div className={styles.loginIntro}>
          <span className={styles.loginEyebrow}>GESTÃO ESCOLAR</span>
          <h1>Reservas e biblioteca escolar</h1>
          
        </div>
        <div className={styles.profileChooser}>
          <span className={styles.profileLabel}>PERFIL DE ACESSO</span>
          <button type="button" className={`${styles.profileOption} ${selectedRole === "admin" ? styles.profileOptionActive : ""}`} aria-pressed={selectedRole === "admin"} onClick={() => { setSelectedRole("admin"); setActiveMenu("Visão geral"); }}>
            <span className={styles.profileIcon}><Icon name="settings" size={21} /></span><span><strong>Administrador</strong><small>Direção escolar</small></span><Icon name="chevron" size={17} />
          </button>
          <button type="button" className={`${styles.profileOption} ${selectedRole === "librarian" ? styles.profileOptionActive : ""}`} aria-pressed={selectedRole === "librarian"} onClick={() => { setSelectedRole("librarian"); setActiveMenu("Visão geral"); }}>
            <span className={styles.profileIcon}><Icon name="book" size={21} /></span><span><strong>Bibliotecário</strong><small>Gestão da biblioteca</small></span><Icon name="chevron" size={17} />
          </button>
          <button type="button" className={`${styles.profileOption} ${selectedRole === "teacher" ? styles.profileOptionActive : ""}`} aria-pressed={selectedRole === "teacher"} onClick={() => { setSelectedRole("teacher"); setActiveMenu("Visão geral"); }}>
            <span className={styles.profileIcon}><Icon name="notebook" size={21} /></span><span><strong>Professor</strong><small>Agendamento de espaços</small></span><Icon name="chevron" size={17} />
          </button>
        </div>
        <div className={styles.loginBrandFooter}>Escola Estadual Felício Pereira de Araújo</div>
      </section>

      <section className={styles.loginFormPanel}>
        <div className={styles.loginFormWrap}>
          <span className={styles.loginFormIcon}><Icon name="lock" size={22} /></span>
          <span className={styles.eyebrow}>ACESSO</span>
          <h2>Entrar</h2>
          <p className={styles.loginFormDescription}>{selectedRole ? `Acesso: ${roles[selectedRole].name}` : "Selecione seu perfil para continuar."}</p>
          <form className={styles.loginForm} onSubmit={handleLogin}>
            <label htmlFor="username">Usuário</label>
            <input id="username" autoComplete="username" placeholder="Digite seu usuário" value={username} onChange={(event) => setUsername(event.target.value)} required />
            <label htmlFor="password">Senha</label>
            <input id="password" type="password" autoComplete="current-password" placeholder="Digite sua senha" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button className={styles.loginSubmit} type="submit" disabled={!loaded || !selectedRole || !username.trim() || !password.trim()}>Entrar <Icon name="chevron" size={17} /></button>
          </form>
          <div className={styles.loginHint}><Icon name="info" size={16} /><span>Ambiente de teste. Use usuário e senha fictícios.</span></div>
          {selectedRole && <button className={styles.changeProfile} type="button" onClick={() => setSelectedRole(null)}>Trocar perfil</button>}
        </div>
        <div className={styles.loginCopyright}>Kaavora <span>·</span> Ambiente de teste</div>
      </section>
    </main>
  );
}
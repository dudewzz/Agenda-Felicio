import { createHash } from 'node:crypto';

const base = 'http://127.0.0.1:3000';
const endpoint = 'https://edzngzgqpchvdltwwgaa.supabase.co';
const fixture = {id:'00000000-0000-4000-8000-000000000001',name:'Professor Teste CI',role:'teacher',active:true,must_change_password:false};
export async function mockAuth(page, options={}) {
  let profile={...fixture,...options.profile};
  let signedOut=false;
  const requests=[];
  const reservations=[];
  const staff=(options.staff||[]).map(account=>({...account}));
  const staffActions=[];
  const loans=[
    {id:'overdue',student_id:'ana',book:'Dom Casmurro',borrowed_at:'2026-11-29T12:00:00Z',due_date:'2026-12-02',created_by:profile.id},
    {id:'graduate',student_id:'mariana',book:'O Pequeno Príncipe',borrowed_at:'2026-12-02T12:00:00Z',due_date:'2026-12-10',created_by:profile.id},
  ];
  const warnings=[];
  const notices=(options.notices||[]).map(n=>({...n}));
  await page.route(endpoint+'/**',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    requests.push(path);
    const json=(body,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)});
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, PUT, OPTIONS','access-control-allow-headers':'*'}});
    if(path==='/auth/v1/token'){
      const body=req.postDataJSON();
      const hash=createHash('sha256').update('professor teste ci').digest('hex').slice(0,48);
      if(options.reject||body.email!==hash+'@accounts.agenda-felicio.invalid')return json({error:'invalid_credentials'},400);
      return json({access_token:'fake-ci-token',expires_in:3600});
    }
    if(path==='/auth/v1/user'&&req.method()==='PUT'){profile={...profile,must_change_password:false};return json({id:profile.id});}
    if(path==='/auth/v1/user')return json({id:profile.id});
    if(path==='/rest/v1/staff_profiles')return json(url.searchParams.has('id')?[profile]:[profile,...staff]);
    if(path==='/functions/v1/staff-manage'){
      const body=req.postDataJSON();
      staffActions.push(body);
      const target=staff.find(account=>account.id===body.id);
      if(profile.role!=='director'||!target?.active)return json({error:'Acesso negado.'},403);
      if(options.rejectStaffAction)return json({error:'Não foi possível alterar a conta.'},409);
      if(body.action==='reset_password'){
        target.must_change_password=true;
        return json({name:target.name,key:'AF!FicticiaSomenteNoTeste-a9'});
      }
      if(body.action==='deactivate'){
        target.active=false;
        return json({name:target.name});
      }
      return json({error:'Ação inválida.'},400);
    }
    if(path==='/rest/v1/spaces')return json([{id:'room',name:'Sala de informática',active:true,space_type:'Sala',capacity:'30'}]);
    if(path==='/rest/v1/rpc/reservation_closing_actors')return json(reservations.filter(r=>r.closed_at).map(r=>({reservation_id:r.id,actor_name:profile.name,actor_role:profile.role})));
    if(path==='/rest/v1/school_slots')return json([{id:1,starts:'07:00',ends:'07:50',enabled:true}]);
    if(path==='/rest/v1/school_settings')return json([{opens:'07:00',closes:'17:30',saturday:false,loan_days:7}]);
    if(path==='/rest/v1/reservations')return json(reservations);
    if(path==='/rest/v1/rpc/reservation_calendar')return json(reservations.filter(r=>['pending','confirmed'].includes(r.status)).map(r=>({...r,teacher_name:profile.name})));
    if(path==='/rest/v1/classes')return json([{id:'6a',grade:6,label:'A'},{id:'2a',grade:11,label:'A'},{id:'3a',grade:12,label:'A'}]);
    if(path==='/rest/v1/students')return json([{id:'lucas',class_id:'6a',name:'Lucas Almeida'},{id:'ana',class_id:'2a',name:'Ana Souza'},{id:'mariana',class_id:'3a',name:'Mariana Alves'}]);
    if(path==='/rest/v1/loans')return json(loans);
    if(path==='/rest/v1/loan_warnings')return json(warnings);
    if(path==='/rest/v1/notifications'){
      const recipient=url.searchParams.get('recipient_id');
      return json(notices.filter(n=>recipient==='eq.'+profile.id&&n.recipient_id===profile.id));
    }
    if(path==='/rest/v1/rpc/mark_school_notices_read'){
      const {p_ids}=req.postDataJSON();
      for(const n of notices)if(n.recipient_id===profile.id&&p_ids.includes(n.id))n.read_at='2026-12-03T12:00:00Z';
      return json(null);
    }
    if(path==='/rest/v1/rpc/create_reservation'){
      const {p_space,p_day,p_teacher,p_slots,p_purpose}=req.postDataJSON();
      const rows=p_slots.map(slot=>({id:'booking-'+slot,space_id:p_space,teacher_id:p_teacher,day:p_day,slot_id:slot,purpose:p_purpose,status:'pending'}));
      reservations.push(...rows);return json(rows.map(r=>r.id));
    }
    if(path==='/rest/v1/rpc/change_reservation'){
      const {p_id,p_status,p_reason}=req.postDataJSON(),row=reservations.find(r=>r.id===p_id);
      Object.assign(row,{status:p_status,reason:p_reason,closed_at:'2026-12-03T15:00:00Z'});return json(null);
    }
    if(path==='/rest/v1/rpc/create_loan'){
      const {p_student,p_book,p_due}=req.postDataJSON();
      loans.push({id:'new-loan',student_id:p_student,book:p_book,borrowed_at:'2026-12-03T12:00:00Z',due_date:p_due,created_by:profile.id});return json('new-loan');
    }
    if(path==='/rest/v1/rpc/change_loan'){
      const {p_ids,p_action}=req.postDataJSON();
      for(const id of p_ids){
        if(p_action==='warn')warnings.push({loan_id:id,actor_id:profile.id,created_at:'2026-12-03T12:00:00Z'});
        if(p_action==='return')Object.assign(loans.find(l=>l.id===id),{returned_at:'2026-12-03T12:00:00Z',returned_by:profile.id});
      }
      return json(null);
    }
    if(path==='/auth/v1/logout'){signedOut=true;return json({});}
    return json({error:'blocked by CI'},403);
  });
  return {requests, staffActions, reservations, signedOut:()=>signedOut};
}
export async function login(page,password='Fixture-123456!'){
 await page.getByLabel('Nome cadastrado').fill('Professor Teste CI');
 await page.getByLabel('Chave de acesso ou senha pessoal').fill(password);
 await page.getByRole('button',{name:'Entrar',exact:true}).click();
}

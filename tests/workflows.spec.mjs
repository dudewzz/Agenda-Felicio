import {test,expect} from '@playwright/test';
import {mockAuth,login} from './mock-auth.mjs';
const base='http://127.0.0.1:3000';
test.beforeEach(async({page})=>{
 await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
 await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
});
async function enter(page,role){
 await mockAuth(page,{profile:{role}});await page.goto(base);await login(page);
 await expect(page.getByRole('button',{name:'Sair',exact:true})).toBeVisible();
}
const nav=(page,name)=>page.getByRole('navigation',{name:'Navegação principal'}).getByRole('button',{name,exact:true});
test('professor cria reserva pendente, bloqueia conflito e cancela com justificativa',async({page})=>{
 await enter(page,'teacher');await nav(page,'Nova reserva').click();
 await page.getByLabel('Espaço escolar').selectOption('Sala de informática');
 await page.getByLabel('Data',{exact:true}).fill('2026-12-07');
 await page.getByRole('checkbox',{name:'07:00–07:50',exact:true}).check();
 await page.getByLabel('Finalidade').fill('Atividade CI');
 await page.getByRole('button',{name:'Enviar solicitação'}).click();
 const row=page.getByRole('row').filter({hasText:'Atividade CI'});
 await expect(row).toContainText('Pendente');
 await nav(page,'Nova reserva').click();
 await page.getByLabel('Espaço escolar').selectOption('Sala de informática');
 await page.getByLabel('Data',{exact:true}).fill('2026-12-07');
 await expect(page.getByRole('checkbox',{name:/07:00–07:50/})).toBeDisabled();
 await nav(page,'Minhas reservas').click();
 await row.getByRole('button',{name:'Cancelar',exact:true}).click();
 const dialog=page.getByRole('dialog');
 await expect(dialog.getByRole('button',{name:'Cancelar reserva'})).toBeDisabled();
 await dialog.getByLabel(/Justificativa do cancelamento/).fill('Teste de cancelamento CI');
 await dialog.getByRole('button',{name:'Cancelar reserva'}).click();
 await expect(row).toHaveCount(0);
 await nav(page,'Histórico').click();
 await expect(page.getByRole('row').filter({hasText:'Atividade CI'})).toContainText('Teste de cancelamento CI');
});
test('bibliotecário registra empréstimo e devolução com responsável',async({page})=>{
 await enter(page,'librarian');await nav(page,'Alunos').click();
 await page.getByRole('row').filter({hasText:'Lucas Almeida'}).getByRole('button',{name:'Abrir ficha'}).click();
 await page.getByRole('button',{name:'Novo empréstimo'}).click();
 await page.getByLabel('Título do livro').fill('Livro fictício CI');
 await page.getByRole('button',{name:'Registrar empréstimo'}).click();
 const row=page.getByRole('row').filter({hasText:'Livro fictício CI'});
 await expect(row).toContainText('Registrado por: Professor Teste CI');
 await row.getByRole('button',{name:'Registrar devolução'}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Registrar devolução',exact:true}).click();
 await nav(page,'Histórico').click();
 await page.getByRole('button',{name:/Empréstimos registrados/}).click();
 await expect(page.getByRole('row').filter({hasText:'Livro fictício CI'})).toContainText('Professor Teste CI');
});
test('bibliotecário registra avisos repetidos de atraso',async({page})=>{
 await enter(page,'librarian');await nav(page,'Avisos').click();
 const row=page.getByRole('row').filter({hasText:'Dom Casmurro'});
 await row.getByRole('button',{name:'Registrar aviso',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Registrar aviso',exact:true}).click();
 await row.getByRole('button',{name:'Registrar novo aviso'}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Registrar aviso',exact:true}).click();
 await expect(row.getByText(/Aviso:/)).toHaveCount(2);
});
test('bibliotecário não recebe menu de administração',async({page})=>{
 await enter(page,'librarian');await expect(nav(page,'Usuários')).toHaveCount(0);await expect(nav(page,'Ano letivo')).toHaveCount(0);
});
test('diretor pode selecionar os quatro perfis',async({page})=>{
 await enter(page,'director');await nav(page,'Usuários').click();await page.getByRole('button',{name:'Novo usuário'}).click();
 await expect(page.getByLabel('Perfil').locator('option')).toHaveCount(4);
});
test('vice-diretor não pode selecionar cargos administrativos',async({page})=>{
 await enter(page,'deputy');await nav(page,'Usuários').click();await page.getByRole('button',{name:'Novo usuário'}).click();
 await expect(page.getByLabel('Perfil').locator('option')).toHaveCount(2);
});
test('encerramento exige revisão e bloqueia formando com empréstimo',async({page})=>{
 await enter(page,'director');await nav(page,'Ano letivo').click();
 const close=page.getByRole('button',{name:'Encerrar ano letivo'});
 await expect(close).toBeDisabled();await page.getByLabel(/Revisei todos/).check();
 await page.getByLabel(/Digite o ano 2026/).fill('2026');await expect(close).toBeDisabled();
 await expect(page.locator('p[role="alert"]')).toContainText('empréstimos pendentes');
});

test('agenda atualiza disponibilidade após reserva registrada em outra sessão',async({page})=>{
 const mock=await mockAuth(page,{profile:{role:'teacher'}});
 await page.goto(base);await login(page);
 await expect(page.getByRole('button',{name:'Sair',exact:true})).toBeVisible();
 await nav(page,'Nova reserva').click();
 await page.getByLabel('Espaço escolar').selectOption('Sala de informática');
 await page.getByLabel('Data',{exact:true}).fill('2026-12-07');
 const slot=page.getByRole('checkbox',{name:/07:00–07:50/});
 await expect(slot).toBeEnabled();
 mock.reservations.push({id:'external-booking',space_id:'room',teacher_id:'other-teacher',day:'2026-12-07',slot_id:1,purpose:'Reserva externa CI',status:'pending'});
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(slot).toBeDisabled();
 mock.reservations.length=0;
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(slot).toBeEnabled();
});

for(const role of ['director','deputy','librarian','teacher']){
 test('notificações pessoais disponíveis para '+role,async({page})=>{
  const id='00000000-0000-4000-8000-000000000001';
  await mockAuth(page,{profile:{role},notices:[
    {id:'own-notice',recipient_id:id,message:'Aviso individual de teste',created_at:'2026-12-07T01:00:00Z',read_at:null},
    {id:'other-notice',recipient_id:'other',message:'Aviso de outra conta',created_at:'2026-12-07T02:00:00Z',read_at:null}
  ]});
  await page.goto(base);await login(page);
  await page.getByRole('button',{name:'Notificações (1)',exact:true}).click();
  await expect(page.getByText('06/12/2026 · Nova · Aviso individual de teste')).toBeVisible();
  await expect(page.getByText('Aviso de outra conta')).toHaveCount(0);
  await page.getByRole('button',{name:'Marcar como lidas'}).click();
  await expect(page.getByText('06/12/2026 · Lida · Aviso individual de teste')).toBeVisible();
  await expect(page.getByRole('button',{name:'Notificações',exact:true})).toBeVisible();
 });
}

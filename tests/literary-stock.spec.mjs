import {expect,test} from '@playwright/test';
import {login,mockAuth} from './mock-auth.mjs';

const origin = 'https://edzngzgqpchvdltwwgaa.supabase.co';
const nav = (page, name) => page.getByRole('navigation', {name:'Navegação principal'})
  .getByRole('button', {name,exact:true});
const catalog = {
  id:'catalog-book', title:'Contos do acervo', author:'Cecília Silva', publisher:'Editora',
  genre:'Conto', copies:10, location:'Estante A', revision:1,
};

test('empréstimo literário atualiza outra sessão pela notificação Realtime', async ({browser,page}) => {
  const loans = [];
  const subscribers = [];
  const quantity = () => loans.filter(loan => !loan.returned_at && !loan.cancelled_at)
    .reduce((total, loan) => total + loan.quantity, 0);
  function notify() {
    for (const send of subscribers) send();
  }
  async function setup(tab, realtime) {
    await tab.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
    const id = realtime ? '00000000-0000-4000-8000-000000000025' : '00000000-0000-4000-8000-000000000024';
    await mockAuth(tab,{profile:{role:'librarian',id}});
    if (realtime) {
      const token = 'test.' + Buffer.from(JSON.stringify({exp:2147483647})).toString('base64url') + '.sig';
      await tab.route(origin+'/auth/v1/token?*', route => route.fulfill({json:{access_token:token,expires_in:3600}}));
      await tab.routeWebSocket(/\/realtime\/v1\/websocket/, socket => {
        socket.onMessage(message => {
          if (typeof message !== 'string') return;
          const [joinRef,ref,topic,event,payload] = JSON.parse(message);
          if (event !== 'phx_join' && event !== 'heartbeat' && event !== 'phx_leave') return;
          const bindings = payload?.config?.postgres_changes?.map((binding,index) => ({...binding,id:index+1}));
          socket.send(JSON.stringify([joinRef,ref,topic,'phx_reply',{status:'ok',response:{postgres_changes:bindings}}]));
          if (bindings) subscribers.push(() => socket.send(JSON.stringify([joinRef,null,topic,'postgres_changes',{
            ids:[1],data:{type:'UPDATE',schema:'public',table:'library_books',commit_timestamp:'2026-12-03T15:00:00Z',
              columns:[],record:{},old_record:{},errors:null},
          }])));
        });
      });
    }
    await tab.route(origin+'/rest/v1/library_books?*', route => route.fulfill({json:[{...catalog,literary_checked_out:quantity()}]}));
    await tab.route(origin+'/rest/v1/literary_loan_movements?*', route => route.fulfill({json:[]}));
    await tab.route(origin+'/rest/v1/loans?*', route => {
      const details = new URL(route.request().url()).searchParams.has('book_id');
      return route.fulfill({json:details ? loans.filter(x => !x.returned_at && !x.cancelled_at) : loans});
    });
    await tab.route(origin+'/rest/v1/rpc/create_literary_loan', route => {
      const {p_student,p_book_id,p_quantity,p_due} = route.request().postDataJSON();
      expect(p_book_id).toBe(catalog.id);
      loans.push({id:'literary-loan',student_id:p_student,students:{name:'Lucas Almeida'},book:catalog.title,
        book_id:p_book_id,quantity:p_quantity,revision:1,due_date:p_due,borrowed_at:'2026-12-03T15:00:00Z',created_by:id});
      notify();
      return route.fulfill({json:'literary-loan'});
    });
    await tab.route(origin+'/rest/v1/rpc/edit_literary_loan', route => {
      const {p_quantity,p_revision} = route.request().postDataJSON();
      expect(p_revision).toBe(1);
      Object.assign(loans[0],{quantity:p_quantity,revision:2});
      notify();
      return route.fulfill({json:null});
    });
    await tab.route(origin+'/rest/v1/rpc/change_loan', route => {
      const {p_action} = route.request().postDataJSON();
      expect(p_action).toBe('return');
      Object.assign(loans[0],{returned_at:'2026-12-03T16:00:00Z',returned_by:id});
      notify();
      return route.fulfill({json:null});
    });
    await tab.goto('http://127.0.0.1:3000');
    await login(tab);
  }

  const context = await browser.newContext();
  try {
    const peer = await context.newPage();
    await setup(peer,true);
    await nav(peer,'Livros Literários').click();
    const stockRow = peer.getByRole('row').filter({hasText:catalog.title});
    await expect(stockRow.getByRole('cell').nth(4)).toHaveText('10');
    await expect.poll(() => subscribers.length).toBe(1);

    await setup(page,false);
    await nav(page,'Alunos').click();
    await page.getByRole('row').filter({hasText:'Lucas Almeida'}).getByRole('button',{name:'Abrir ficha'}).click();
    await page.getByRole('button',{name:'Novo empréstimo'}).click();
    await page.getByRole('combobox',{name:'Livro literário do acervo'}).selectOption(catalog.id);
    await page.getByLabel('Quantidade de exemplares').fill('1');
    await page.getByRole('button',{name:'Registrar empréstimo',exact:true}).click();
    await expect(stockRow.getByRole('cell').nth(3)).toHaveText('10');
    await expect(stockRow.getByRole('cell').nth(4)).toHaveText('9');
    await expect(stockRow.getByRole('cell').nth(5)).toHaveText('1');
    await peer.getByRole('button',{name:'Consultar empréstimos de '+catalog.title}).click();
    await expect(peer.getByText('Lucas Almeida',{exact:true})).toBeVisible();

    await page.getByRole('button',{name:'Editar empréstimo'}).click();
    const editing = page.getByRole('form',{name:'Editar empréstimo literário'});
    await editing.getByLabel('Quantidade de exemplares').fill('3');
    await editing.getByRole('button',{name:'Salvar alterações do empréstimo'}).click();
    await expect(stockRow.getByRole('cell').nth(4)).toHaveText('7');
    await page.getByRole('row').filter({hasText:catalog.title}).getByRole('button',{name:'Registrar devolução'}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Registrar devolução',exact:true}).click();
    await expect(stockRow.getByRole('cell').nth(4)).toHaveText('10');
    await expect(peer.getByText('Nenhum exemplar emprestado.')).toBeVisible();
  } finally {
    await context.close();
  }
});

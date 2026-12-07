import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFixture} from './isolated-role-fixture.mjs';

test('papéis e fluxos escolares com SQL real e identidades fictícias', async t => {
  const {db, as, actors} = await createFixture();
  t.after(()=>db.close());
  const count = async (alias, table) => (await as(alias,'select count(*)::int as n from public.'+table)).rows[0].n;
  const field = async (alias, query, params=[]) => (await as(alias,query,params)).rows[0].value;
  const all = ['director','deputy','teacher','librarian'];
  const denied = {code:'42501'};
  const day=(await db.query(`
    select d::date::text as value from generate_series(
      (now() at time zone 'America/Sao_Paulo')::date+2,
      (now() at time zone 'America/Sao_Paulo')::date+10,
      interval '1 day') d where extract(isodow from d)<=5 order by d limit 1
  `)).rows[0].value;

  await t.test('quatro sessões reconhecem o perfil individual',async()=>{
    for (const alias of all)
      assert.equal(await field(alias,'select public.staff_session_role() as value'),alias);
  });

  const structure = 'select public.manage_school_structure($1,null,$2,$3,$4,$5)';
  await t.test('direção e vice podem cadastrar estruturas; professor e biblioteca não',async()=>{
    await as('director',structure,['create_space','QA Sala',null,'Informática','20']);
    await as('deputy',structure,['create_class','QA',6,null,null]);
    for(const alias of ['teacher','librarian'])
      await assert.rejects(as(alias,structure,['create_space','Ação indisponível',null,'QA','10']),denied);
    for(const alias of all) assert.equal(await count(alias,'spaces'),1);
    assert.equal(await count('teacher','classes'),0);
    for(const alias of ['director','deputy','librarian']) assert.equal(await count(alias,'classes'),1);
  });

  await t.test('biblioteca registra aluno e empréstimo; direção consulta e professor não vê',async()=>{
    const group=await field('librarian','select id as value from public.classes');
    const student=await field('librarian','select public.create_student($1,$2) as value',['QA Aluno',group]);
    const lend='select public.create_loan($1,$2,$3) as value';
    await assert.rejects(as('teacher',lend,[student,'QA Livro',day]),denied);
    await assert.rejects(as('director',lend,[student,'QA Livro',day]),denied);
    const loan=await field('librarian',lend,[student,'QA Livro',day]);
    for(const alias of ['director','deputy','librarian']){
      assert.equal(await count(alias,'students'),1);
      assert.equal(await count(alias,'loans'),1);
    }
    assert.equal(await count('teacher','students'),0);
    assert.equal(await count('teacher','loans'),0);
    await as('librarian',"select public.change_loan(array[$1]::uuid[],'return')",[loan]);
    assert.equal(await field('deputy','select returned_at is not null as value from public.loans'),true);
  });

  await t.test('reserva propaga ao calendário sem expor detalhes a colega',async()=>{
    const room=await field('teacher','select id as value from public.spaces');
    const reserve='select public.create_reservation($1,$2,$3,array[$4]::smallint[],$5) as value';
    const ids=await field('teacher',reserve,[room,actors.teacher.id,day,1,'QA Planejamento']);
    assert.equal(ids.length,1);
    await assert.rejects(as('peer',reserve,[room,actors.peer.id,day,1,'QA Outro']),{code:'23505'});
    assert.equal(await field('teacher','select status as value from public.reservations'),'pending');
    assert.equal(await count('peer','reservations'),0);
    for(const alias of ['director','deputy','librarian']) assert.equal(await count(alias,'reservations'),1);
    const calendar=(await as('peer','select * from public.reservation_calendar($1,$1)',[day])).rows;
    assert.equal(calendar.length,1);
    assert.equal(calendar[0].teacher_name,'QA teacher');
    assert.equal(Object.hasOwn(calendar[0],'purpose'),false);
    await as('teacher',"select public.change_reservation($1,'confirmed')",[ids[0]]);
    assert.equal(await field('deputy','select status as value from public.reservations'),'confirmed');
  });

  await t.test('notificações respeitam audiência e leitura na própria sessão',async()=>{
    const sample=(await db.query("insert into public.notifications(recipient_id,message) values ($1,'QA Aviso pessoal') returning id",[actors.librarian.id])).rows[0].id;
    const get="select count(*)::int as value from public.notifications where id=$1";
    assert.equal(await field('teacher',get,[sample]),0);
    assert.equal(await field('librarian',get,[sample]),1);
    assert.equal(await field('director',get,[sample]),1);
    await as('librarian','select public.mark_school_notices_read(array[$1]::uuid[])',[sample]);
    assert.equal(await field('deputy','select read_at is not null as value from public.notifications where id=$1',[sample]),true);
  });
});

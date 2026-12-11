import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createFixture} from './isolated-role-fixture.mjs';

test('acervo literário mantém estoque e histórico com devolução, edição, cancelamento e disputa de exemplar', async () => {
  const {db, as, actors} = await createFixture();
  try {
    for (const migration of ['library-catalog', 'textbook-loans', 'literary-loan-stock']) {
      await db.exec(await readFile(new URL('../' + migration + '.sql', import.meta.url), 'utf8'));
    }
    const id = crypto.randomUUID(), session = crypto.randomUUID();
    await db.query('insert into auth.users(id) values ($1)', [id]);
    await db.query("insert into auth.sessions(id,user_id,aal) values ($1,$2,'aal1')", [session, id]);
    await db.query("insert into public.staff_profiles(id,role,name,must_change_password) values ($1,'librarian','QA Biblioteca 2',false)", [id]);
    actors.secondLibrarian = {id, session};
    const {rows: [pupil]} = await db.query("insert into public.students(name,class_id) select 'QA leitura',id from public.classes limit 1 returning id");
    const student = pupil?.id ?? (await db.query(`
      with room as (insert into public.classes(grade,label) values (6,'Leitura QA') returning id)
      insert into public.students(name,class_id) select 'QA leitura',id from room returning id
    `)).rows[0].id;
    const save = 'select * from public.save_library_book($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)';
    const makeBook = async (title, copies) => (await as('librarian', save,
      ['literature',title,'Autora','Editora',null,null,'Conto',copies,'Estante',null,null])).rows[0];
    const first = await makeBook('Contos', 10);
    const second = await makeBook('Crônicas', 5);
    const last = await makeBook('Exemplar único', 1);
    const due = (await db.query("select (timezone('America/Sao_Paulo',now())::date + 10)::text as day")).rows[0].day;
    const borrow = 'select public.create_literary_loan($1,$2,$3,$4) as id';
    const edit = 'select public.edit_literary_loan($1,$2,$3,$4,$5)';
    const change = 'select public.change_loan($1::uuid[],$2,$3)';
    const stock = async book => (await as('secondLibrarian',
      'select copies, literary_checked_out as borrowed, copies-literary_checked_out as available from public.library_books where id=$1',
      [book.id])).rows[0];
    assert.deepEqual(await stock(first), {copies:10, borrowed:0, available:10});
    await assert.rejects(as('teacher', borrow, [student, first.id, 1, due]), {code:'42501'});
    await assert.rejects(as('librarian', borrow, [student, first.id, -1, due]), {code:'23514'});
    const loan = (await as('librarian', borrow, [student, first.id, 2, due])).rows[0].id;
    const oldEndpointLoan = (await as('librarian', 'select public.create_loan($1,$2,$3) as id', [student,'contos',due])).rows[0].id;
    assert.deepEqual(await stock(first), {copies:10, borrowed:3, available:7});
    await assert.rejects(as('librarian', borrow, [student, first.id, 8, due]), {code:'PT409'});
    await assert.rejects(as('librarian', edit, [loan,1,second.id,6,due]), {code:'PT409'});
    assert.equal((await stock(first)).borrowed, 3);
    await as('librarian', edit, [loan,1,second.id,4,due]);
    await assert.rejects(as('secondLibrarian', edit, [loan,1,second.id,1,due]), {code:'PT409'});
    assert.equal((await stock(first)).borrowed, 1);
    assert.equal((await stock(second)).borrowed, 4);
    await as('secondLibrarian', change, [[oldEndpointLoan],'return',null]);
    await assert.rejects(as('librarian', change, [[oldEndpointLoan],'return',null]));
    assert.equal((await stock(first)).borrowed, 0);
    const cancelled = (await as('librarian', borrow, [student, first.id, 2, due])).rows[0].id;
    await as('secondLibrarian', change, [[cancelled],'cancel','Registro de teste']);
    assert.equal((await stock(first)).borrowed, 0);
    const next = (await as('librarian', borrow, [student, first.id, 1, due])).rows[0].id;
    await as('secondLibrarian', change, [[loan,next,next],'return',null]);
    assert.equal((await stock(first)).available, 10);
    assert.equal((await stock(second)).available, 5);

    const competing = await Promise.allSettled([
      as('librarian', borrow, [student,last.id,1,due]),
      as('secondLibrarian', borrow, [student,last.id,1,due]),
    ]);
    assert.equal(competing.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(competing.find(result => result.status === 'rejected').reason.code, 'PT409');
    assert.deepEqual(await stock(last), {copies:1, borrowed:1, available:0});
    const borrowers = await as('secondLibrarian', `
      select name,due_date::text as due from public.loans join public.students on students.id=loans.student_id
      where book_id=$1 and returned_at is null and cancelled_at is null`, [last.id]);
    assert.deepEqual(borrowers.rows, [{name:'QA leitura',due}]);
    const history = await as('librarian', 'select distinct action from public.literary_loan_movements order by action');
    assert.deepEqual(history.rows.map(x => x.action), ['borrow','cancel','edit','return']);
    assert.deepEqual((await as('teacher', 'select id from public.literary_loan_movements')).rows, []);
  } finally {
    await db.close();
  }
});

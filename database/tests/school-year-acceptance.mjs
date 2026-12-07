import { createFixture } from './isolated-role-fixture.mjs';
import assert from 'node:assert/strict';

const {db, as, actors} = await createFixture();
const uuid = i => '00000000-0000-4000-8000-' + i.toString().padStart(12, '0');
const [class6, class7, class12, promote, retain, graduate, loan] = Array.from({length:7}, (_,i)=>uuid(i+1));
const librarian = actors.librarian.id;
const review = {
  [promote]: {from:class6,action:'promote',target:class7},
  [retain]: {from:class6,action:'retain'},
  [graduate]: {from:class12,action:'graduate'}
};
const checks = [];
async function same(actual, expected, name) {
  assert.deepEqual(await actual,expected,name);
  checks.push(name);
}
async function denied(fn, state, name) {
  await assert.rejects(fn,{code:state},name);
  checks.push(name);
}
const close = (actor, details) => as(actor,'select public.close_school_year(2026,$1::jsonb)',[JSON.stringify(details)]);
const schoolYear = async () => (await db.query('select school_year from public.school_settings')).rows[0].school_year;
try {
  for(const [id,grade] of [[class6,6],[class7,7],[class12,12]]) await db.query("insert into public.classes (id,grade,label) values($1,$2,'A')",[id,grade]);
  for(const [id,group,name] of [[promote,class6,'Aluno Fictício A'],[retain,class6,'Aluno Fictício B'],[graduate,class12,'Aluno Fictício C']]) {
    await db.query('insert into public.students (id,class_id,name) values($1,$2,$3)',[id,group,name]);
  }
  await db.query("insert into public.loans (id,student_id,book,due_date,created_by) values($1,$2,'Livro fictício',current_date+7,$3)",[loan,graduate,librarian]);
  await denied(()=>close('librarian',review),'42501','Biblioteca não encerra o ano');
  await denied(()=>close('director',{[promote]:review[promote]}),'22023','Revisão parcial não é aceita');
  await denied(()=>close('director',review),'22023','Empréstimo pendente bloqueia a conclusão');
  await same(schoolYear(),2026,'Operação rejeitada não muda o ano');
  await same(db.query('select class_id from public.students where id=$1',[promote]).then(result=>result.rows[0].class_id),class6,'Rollback não promove parcialmente');
  await db.query('update public.loans set returned_at=now(),returned_by=$1 where id=$2',[librarian,loan]);
  await close('director',review);
  await same(schoolYear(),2027,'Ano avançou');
  const readInSecondSession = await as('librarian','select id,class_id from public.students order by id');
  await same(readInSecondSession.rows,[{id:promote,class_id:class7},{id:retain,class_id:class6}],'Outra sessão vê promoção, retenção e remoção do formando');
  await same(db.query('select count(*)::int as total from public.loans where student_id=$1',[graduate]).then(({rows})=>rows[0].total),0,'Empréstimo do formando removido após devolução');
  await same(db.query('select promoted,retained,graduated from public.year_closures where school_year=2026').then(({rows})=>rows),[{promoted:1,retained:1,graduated:1}],'Histórico registra as três decisões');
  await denied(()=>close('director',review),'22023','Ano anterior não pode ser encerrado novamente');
  for(const line of checks) console.log('PASS: '+line);
  console.log(checks.length+' verificações de ano letivo aprovadas.');
} finally {
  await db.close();
}

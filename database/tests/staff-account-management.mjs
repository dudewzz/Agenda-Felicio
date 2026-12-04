import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const database = new PGlite();
await database.exec(`
create role anon; create role authenticated; create role service_role;
create schema auth; create schema kaavora_private;
create table auth.users(id uuid primary key, encrypted_password text, raw_app_meta_data jsonb);
create table auth.sessions(id uuid primary key, user_id uuid references auth.users, not_after timestamptz);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;
create table public.staff_profiles(id uuid primary key references auth.users, name text, role text, active boolean, must_change_password boolean);
create table public.audit_events(actor_id uuid, action text, entity_type text, entity_id uuid);
`);
for (const path of ['session-password-guard.sql','staff-account-management.sql']) await database.exec(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const ids=Array.from({length:7},(_,i)=>'00000000-0000-4000-8000-00000000000'+(i+1));
const [director,deputy,teacher,librarian,otherDirector,expiredDirector,unreadyDirector]=ids;
const sessions=Object.fromEntries(ids.map((id,i)=>[id,'10000000-0000-4000-8000-00000000000'+(i+1)]));
for(const [i,id] of ids.entries()){
  await database.query("insert into auth.users values ($1,'hash-old','{}')",[id]);
  await database.query('insert into public.staff_profiles values($1,$2,$3,true,$4)',[id,'Fixture '+i,['director','deputy','teacher','librarian','director','director','director'][i],id===unreadyDirector]);
  await database.query("insert into auth.sessions values($1,$2,case when $3 then now()-interval '1 day' end)",[sessions[id],id,id===expiredDirector]);
}
const state=async (id)=> (await database.query('select active,must_change_password,(select count(*)::int from auth.sessions where user_id=$1) as sessions from public.staff_profiles where id=$1',[id])).rows[0];
const op=(actor, action)=>({agenda_staff_operation:{actor,session:sessions[actor],action,nonce:crypto.randomUUID()}});
async function update(actor,target,action,password=false) {
  try{
    await database.exec('begin');
    if(password)await database.query("update auth.users set encrypted_password='hash-temp' where id=$1",[target]);
    await database.query('update auth.users set raw_app_meta_data=$1 where id=$2',[JSON.stringify(op(actor,action)),target]);
    await database.exec('commit');
  }catch(e){await database.exec('rollback');throw e;}
}
await database.exec('set role service_role');
assert.equal((await database.query('select public.staff_management_ready() as ready')).rows[0].ready,true);
await database.exec('reset role');
assert.deepEqual((await database.query("select has_function_privilege('authenticated','public.staff_management_ready()','execute') as auth, has_function_privilege('service_role','public.staff_management_ready()','execute') as service")).rows[0],{auth:false,service:true});
for(const [actor,target] of [[deputy,teacher],[teacher,librarian],[director,director],[director,otherDirector],[expiredDirector,teacher],[unreadyDirector,teacher]]) {
  await assert.rejects(update(actor,target,'reset_password',true),{code:'42501'});
  assert.equal((await database.query('select encrypted_password from auth.users where id=$1',[target])).rows[0].encrypted_password,'hash-old');
}
await update(director,teacher,'reset_password',true);
assert.deepEqual(await state(teacher),{active:true,must_change_password:true,sessions:0});
assert.deepEqual((await database.query('select raw_app_meta_data from auth.users where id=$1',[teacher])).rows[0].raw_app_meta_data,{});
await database.query("update auth.users set encrypted_password='hash-new' where id=$1",[teacher]);
assert.equal((await state(teacher)).must_change_password,false);
await update(director,deputy,'deactivate');
assert.deepEqual(await state(deputy),{active:false,must_change_password:false,sessions:0});
await assert.rejects(update(director,deputy,'reset_password',true),{code:'42501'});
assert.deepEqual((await database.query('select action,entity_id from public.audit_events order by action')).rows,[{action:'staff_deactivated',entity_id:deputy},{action:'staff_password_reset',entity_id:teacher}]);
await database.close();
console.log('SQL isolado: reset, troca pessoal, desativação, revogação de sessões, auditoria, bloqueios e rollback passaram.');

 // Independent full-schema year closure regression suite. No external connections.
 const yearDb=new PGlite();
 await yearDb.exec(`
 create role anon; create role authenticated; create role service_role;
 create schema auth; create schema kaavora_private;
 create table auth.users(id uuid primary key, encrypted_password text);
 create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
 create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql as $$ select jsonb_build_object('session_id',current_setting('test.session',true)) $$;
 `);
 for(const path of ['initial-schema.sql','session-password-guard.sql','private-workflows.sql','school-year-and-access-history.sql'])await yearDb.exec(await readFile(new URL('../'+path,import.meta.url),'utf8'));
 const directorId=ids[0], teacherId=ids[2];
 for(const [id,role] of [[directorId,'director'],[teacherId,'teacher']]){
   await yearDb.query("insert into auth.users values($1,'fixture')",[id]);
   await yearDb.query("insert into public.staff_profiles(id,name,role,must_change_password) values($1,'Fixture', $2,false)",[id,role]);
   await yearDb.query("insert into auth.sessions values($1,$2,null)",[sessions[id],id]);
 }
 const identity=async id=>{await yearDb.query("select set_config('test.uid',$1,false),set_config('test.session',$2,false)",[id,sessions[id]]);};
 const cls={};
 for(const grade of [6,7,12])cls[grade]=(await yearDb.query("insert into public.classes(grade,label) values($1,'A') returning id",[grade])).rows[0].id;
 const students=[];
 for(const [name,grade] of [['Promover',6],['Reter',6],['Formar',12]])students.push((await yearDb.query("insert into public.students(name,class_id) values($1,$2) returning id",[name,cls[grade]])).rows[0].id);
 const [promote,retain,graduate]=students;
 const review={[promote]:{from:cls[6],action:'promote',target:cls[7]},[retain]:{from:cls[6],action:'retain'},[graduate]:{from:cls[12],action:'graduate'}};
 const close=(year,choices)=>yearDb.query("select public.close_school_year($1,$2::jsonb)",[year,JSON.stringify(choices)]);
 await identity(teacherId);
 await assert.rejects(close(2026,review),{code:'42501'});
 await identity(directorId);
 await assert.rejects(close(2025,review),{code:'22023'});
 await assert.rejects(close(2026,{}),{code:'22023'});
 await assert.rejects(close(2026,{...review,[promote]:{...review[promote],target:cls[12]}}),{code:'22023'});
 const loan=(await yearDb.query("insert into public.loans(student_id,book,due_date,created_by) values($1,'Fixture',current_date+2,$2) returning id",[graduate,directorId])).rows[0].id;
 await assert.rejects(close(2026,review),{code:'22023'});
 assert.equal((await yearDb.query("select school_year from public.school_settings")).rows[0].school_year,2026);
 assert.equal((await yearDb.query("select class_id from public.students where id=$1",[promote])).rows[0].class_id,cls[6]);
 await yearDb.query("update public.loans set returned_at=now(),returned_by=$1 where id=$2",[directorId,loan]);
 await close(2026,review);
 assert.equal((await yearDb.query("select school_year from public.school_settings")).rows[0].school_year,2027);
 assert.equal((await yearDb.query("select class_id from public.students where id=$1",[promote])).rows[0].class_id,cls[7]);
 assert.equal((await yearDb.query("select class_id from public.students where id=$1",[retain])).rows[0].class_id,cls[6]);
 assert.equal((await yearDb.query("select count(*)::int as n from public.students where id=$1",[graduate])).rows[0].n,0);
 assert.deepEqual((await yearDb.query("select promoted,retained,graduated from public.year_closures")).rows[0],{promoted:1,retained:1,graduated:1});
 await assert.rejects(close(2026,review),{code:'22023'});
 await yearDb.close();
 console.log('Ano letivo isolado: autorização, revisão, pendência, rollback, promoção, retenção, formatura e repetição validados.');

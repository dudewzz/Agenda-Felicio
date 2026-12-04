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

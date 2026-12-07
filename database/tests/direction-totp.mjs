import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const director=id(1),deputy=id(2),teacher=id(3),factor=id(4);
const principal=async (actor, session, aal)=>db.transaction(async tx=>{
  await tx.exec('set local role authenticated');
  await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:actor,session_id:session,aal})]);
  return (await tx.query('select public.staff_session_role() as role, (select count(*)::int from public.staff_profiles where id=auth.uid()) as profile')).rows[0];
});
try{
  await db.exec(`
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users (id uuid primary key, encrypted_password text);
create table auth.sessions (id uuid primary key, user_id uuid references auth.users, not_after timestamptz, aal text);
create table auth.mfa_factors (id uuid primary key, user_id uuid references auth.users, factor_type text, status text);
grant usage on schema auth to authenticated;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
`);
  for(const f of ['initial-schema','staff-read-permissions','session-password-guard','staff-registration-guard','staff-own-profile-session-validation','direction-totp']){
    await db.exec(await readFile(new URL('../'+f+'.sql',import.meta.url),'utf8'));
  }
  for(const [actor,role] of [[director,'director'],[deputy,'deputy'],[teacher,'teacher']]){
    await db.query('insert into auth.users(id) values($1)',[actor]);
    await db.query("insert into auth.sessions(id,user_id,aal) values($1,$1,'aal1')",[actor]);
    await db.query('insert into public.staff_profiles(id,name,role,must_change_password) values($1,$2,$2,false)',[actor,role]);
  }
  assert.deepEqual(await principal(director,director,'aal1'),{role:'director',profile:1});
  assert.deepEqual(await principal(deputy,deputy,'aal1'),{role:'deputy',profile:1});
  await db.query("insert into auth.mfa_factors values($1,$2,'totp','unverified')",[factor,director]);
  assert.deepEqual(await principal(director,director,'aal1'),{role:'director',profile:1});
  await db.query("update auth.mfa_factors set status='verified' where id=$1",[factor]);
  assert.deepEqual(await principal(director,director,'aal1'),{role:null,profile:1});
  await db.query("update auth.sessions set aal='aal2' where id=$1",[director]);
  assert.deepEqual(await principal(director,director,'aal2'),{role:'director',profile:1});
  assert.deepEqual(await principal(teacher,teacher,'aal1'),{role:'teacher',profile:1});
  assert.deepEqual(await principal(deputy,deputy,'aal1'),{role:'deputy',profile:1});
  await db.query("delete from auth.sessions where id=$1",[director]);
  assert.deepEqual(await principal(director,director,'aal2'),{role:null,profile:0});
  console.log('MFA da direção: adesão opcional, fator pendente, níveis de sessão, leitura mínima e revogação passaram.');
}finally{await db.close();}

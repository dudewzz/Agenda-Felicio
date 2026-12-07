import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
export async function createFixture() {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key, encrypted_password text, raw_app_meta_data jsonb);
    create table auth.sessions(id uuid primary key, user_id uuid references auth.users, not_after timestamptz, aal text);
    create table auth.mfa_factors(id uuid primary key, user_id uuid references auth.users, factor_type text, status text);
    grant usage on schema auth to authenticated;
    create function auth.jwt() returns jsonb language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
    $$;
    create function auth.uid() returns uuid language sql stable as $$
      select (auth.jwt()->>'sub')::uuid
    $$;
  `);
  // The production migration ledger uses the combined reservation migration; the
  // repository splits that same content into calendar and teacher approval files.
  for (const migration of [
    'initial-schema', 'staff-read-permissions', 'private-workflows',
    'session-password-guard', 'staff-registration-guard', 'staff-registration-director-roles',
    'staff-own-profile-session-validation', 'authenticated-workflow-rpc',
    'reservation-calendar-rpc', 'teacher-reservation-approval', 'admin-school-structure',
    'shared-school-preferences', 'admin-student-records', 'school-year-and-access-history',
    'staff-account-management', 'direction-totp',
  ]) {
    await db.exec(await readFile(new URL('../'+migration+'.sql', import.meta.url), 'utf8'));
  }
  const actors = {};
  for (const [alias, role] of Object.entries({director:'director', deputy:'deputy', teacher:'teacher', peer:'teacher', librarian:'librarian'})) {
    const id = crypto.randomUUID(), session = crypto.randomUUID();
    await db.query('insert into auth.users(id) values ($1)', [id]);
    await db.query("insert into auth.sessions(id,user_id,aal) values ($1,$2,'aal1')", [session,id]);
    await db.query('insert into public.staff_profiles(id,role,name,must_change_password) values ($1,$2,$3,false)', [id,role,'QA '+alias]);
    actors[alias] = {id, session, role};
  }
  async function as(alias, query, params=[]) {
    const actor = actors[alias];
    return db.transaction(async transaction=>{
      await transaction.exec('set local role authenticated');
      await transaction.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({sub:actor.id,session_id:actor.session,aal:'aal1'})]);
      return transaction.query(query, params);
    });
  }
  return {db, actors, as};
}

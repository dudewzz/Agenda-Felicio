import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createFixture} from './isolated-role-fixture.mjs';

const save = 'select * from public.save_library_book($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)';
const textbook = ['textbook', 'Matemática', 'Autora A', 'Editora A', 'Matemática', '6º ano', null, 12, 'Estante A', null, null];
const literature = ['literature', 'Contos', 'Autor B', 'Editora B', null, null, 'Conto', 0, 'Estante B', null, null];

test('catálogo compartilhado preserva categorias, dados e permissões da biblioteca', async () => {
  const {db, as, actors} = await createFixture();
  try {
    await db.exec(await readFile(new URL('../library-catalog.sql', import.meta.url), 'utf8'));
    const id = crypto.randomUUID(), session = crypto.randomUUID();
    await db.query('insert into auth.users(id) values ($1)', [id]);
    await db.query("insert into auth.sessions(id,user_id,aal) values ($1,$2,'aal1')", [session, id]);
    await db.query("insert into public.staff_profiles(id,role,name,must_change_password) values ($1,'librarian','QA biblioteca 2',false)", [id]);
    actors.secondLibrarian = {id, session};

    const {rows: [registered]} = await as('librarian', save, textbook);
    await as('librarian', save, literature);
    const didactic = await as('secondLibrarian', "select * from public.library_books where category='textbook'");
    assert.equal(didactic.rows.length, 1);
    assert.equal(didactic.rows[0].id, registered.id);
    const literary = await as('secondLibrarian', "select title, copies from public.library_books where category='literature'");
    assert.deepEqual(literary.rows, [{title: 'Contos', copies: 0}]);

    const changed = [...textbook];
    changed.splice(8, 3, 'Estante C', registered.id, registered.revision);
    const {rows: [updated]} = await as('secondLibrarian', save, changed);
    assert.equal(updated.location, 'Estante C');
    await assert.rejects(as('librarian', save, changed), {code: 'PT409'});
    await assert.rejects(as('librarian', save, [...literature.slice(0, 9), registered.id, updated.revision]), {code: 'PT409'});

    for (const unprivileged of ['teacher', 'director', 'deputy']) {
      assert.deepEqual((await as(unprivileged, 'select id from public.library_books')).rows, []);
      await assert.rejects(as(unprivileged, save, textbook), {code: '42501'});
    }
    await assert.rejects(db.transaction(async transaction => {
      await transaction.exec('set local role anon');
      await transaction.query('select id from public.library_books');
    }), {code: '42501'});
    await assert.rejects(as('librarian', save, textbook.map((value, index) => index === 4 ? null : value)), {code: '23514'});
    await assert.rejects(as('librarian', save, literature.map((value, index) => index === 7 ? -1 : value)), {code: '23514'});
    await db.query('update public.staff_profiles set active=false where id=$1', [id]);
    await assert.rejects(as('secondLibrarian', save, literature), {code: '42501'});
  } finally {
    await db.close();
  }
});

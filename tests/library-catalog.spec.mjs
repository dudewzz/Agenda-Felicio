import { expect, test } from '@playwright/test';
import { login, mockAuth } from './mock-auth.mjs';

const api = 'https://edzngzgqpchvdltwwgaa.supabase.co/rest/v1';
const menu = (page, name) => page.getByRole('navigation', {name: 'Navegação principal'})
  .getByRole('button', {name, exact: true});
const table = page => page.getByRole('table', {name: 'Livros cadastrados'});

async function connect(page, books, id, hooks = {}) {
  await mockAuth(page, {profile: {id, role: 'librarian'}});
  const loans = [];
  await page.route(api + '/textbook_loans?*', route => route.fulfill({json: loans}));
  await page.route(api + '/rpc/textbook_teachers', route => route.fulfill({json: [{id: 't1', name: 'Professora Joana'}]}));
  await page.route(api + '/rpc/borrow_textbooks', route => {
    const {p_book_id, p_teacher_id, p_quantity} = route.request().postDataJSON();
    expect(p_teacher_id).toBe('t1');
    loans.push({id: 'loan', book_id: p_book_id, book_title: books.find(book => book.id === p_book_id).title,
      teacher_name: 'Professora Joana', borrowed: p_quantity, returned: 0, created_at: '2026-12-11T12:00:00Z'});
    return route.fulfill({json: null});
  });
  await page.route(api + '/rpc/return_textbooks', route => {
    const {p_loan_id, p_quantity} = route.request().postDataJSON();
    loans.find(loan => loan.id === p_loan_id).returned += p_quantity;
    return route.fulfill({json: null});
  });
  await page.route(api + '/rpc/archive_library_book', route => {
    const {p_book_id} = route.request().postDataJSON();
    books.splice(books.findIndex(book => book.id === p_book_id), 1);
    return route.fulfill({json: null});
  });
  await page.route(api + '/library_books?*', route => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    const category = new URL(route.request().url()).searchParams.get('category').slice(3);
    return route.fulfill({json: books.filter(book => book.category === category)});
  });
  await page.route(api + '/rpc/save_library_book', async route => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    if (hooks.reject?.()) return route.fulfill({status: 500, json: {}});
    const {p_id, p_revision, ...fields} = route.request().postDataJSON();
    const values = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key.slice(2), value]));
    const index = books.findIndex(book => book.id === p_id && book.category === values.category);
    const saved = {...values, id: p_id ?? String(books.length + 1), revision: (p_revision ?? 0) + 1};
    if (index < 0) books.push(saved);
    else books[index] = saved;
    return route.fulfill({json: saved});
  });
  await page.goto('/');
  await login(page);
}

async function add(page, fields) {
  await page.getByRole('button', {name: 'Cadastrar livro', exact: true}).click();
  const form = page.getByRole('form', {name: 'Cadastro de livro'});
  for (const [label, value] of Object.entries(fields)) {
    await form.getByLabel(label, {exact: true}).fill(value);
  }
  return form;
}

test('bibliotecárias compartilham o catálogo e cada aba mantém sua própria categoria e filtros', async ({browser, page}) => {
  const books = [];
  let reject = true;
  await connect(page, books, '00000000-0000-4000-8000-000000000024', {reject: () => reject});
  await menu(page, 'Livros Didáticos').click();
  const textbook = await add(page, {
    Título: 'Ciências em prática', Autor: 'Cláudia Martins', Editora: 'Editora Sul',
    Disciplina: 'Ciências', 'Ano ou série escolar': '6º ano',
    'Quantidade de exemplares': '12', 'Localização na biblioteca': 'Estante A',
  });
  await textbook.getByRole('button', {name: 'Salvar livro'}).click();
  await expect(textbook.getByRole('alert')).toHaveText('Não foi possível cadastrar o livro. Tente novamente.');
  reject = false;
  await textbook.getByRole('button', {name: 'Salvar livro'}).click();
  await expect(page.getByText('Livro cadastrado.', {exact: true})).toBeVisible();
  await expect(table(page).getByRole('row').filter({hasText: 'Ciências em prática'})).toContainText('Estante A');

  await menu(page, 'Livros Literários').click();
  await expect(page.getByText('Nenhum livro cadastrado nesta categoria.')).toBeVisible();
  const literature = await add(page, {
    Título: 'Contos da escola', Autor: 'João Santos', Editora: 'Editora Norte',
    Gênero: 'Conto', 'Quantidade de exemplares': '0', 'Localização na biblioteca': 'Estante B',
  });
  await literature.getByRole('button', {name: 'Salvar livro'}).click();
  await expect(table(page).getByText('Contos da escola')).toBeVisible();
  await expect(table(page).getByText('Ciências em prática')).toHaveCount(0);
  await page.getByRole('combobox', {name: 'Filtrar por gênero'}).selectOption('conto');
  await page.getByRole('searchbox', {name: 'Buscar por título ou autor'}).fill('joao');
  await expect(table(page).getByText('Contos da escola')).toBeVisible();

  const second = await browser.newContext({baseURL: 'http://127.0.0.1:3000'});
  try {
    const peer = await second.newPage();
    await connect(peer, books, '00000000-0000-4000-8000-000000000025');
    await menu(peer, 'Livros Didáticos').click();
    await expect(table(peer).getByText('Ciências em prática')).toBeVisible();
    await expect(table(peer).getByText('Contos da escola')).toHaveCount(0);
    await peer.getByRole('combobox', {name: 'Filtrar por disciplina'}).selectOption('ciencias');
    await peer.getByRole('combobox', {name: 'Filtrar por ano ou série escolar'}).selectOption('6º ano');
    await peer.getByRole('searchbox').fill('ciencias em');
    await peer.getByRole('button', {name: 'Editar Ciências em prática'}).click();
    const editor = peer.getByRole('form', {name: 'Editar livro'});
    await editor.getByLabel('Localização na biblioteca').fill('Estante C');
    await editor.getByRole('button', {name: 'Salvar livro'}).click();
    await expect(peer.getByText('Alterações salvas.', {exact: true})).toBeVisible();
    await menu(page, 'Livros Didáticos').click();
    await expect(table(page).getByText('Estante C')).toBeVisible();
  } finally {
    await second.close();
  }
});

test('registra lote por professor, devolve em etapas e exclui do catálogo sem apagar o histórico', async ({page}) => {
  const books = [
    {id: 'didatico', category: 'textbook', title: 'Matemática na escola', author: 'Autora A', publisher: 'Editora A',
      subject: 'Matemática', school_grade: '6º ano', genre: null, copies: 12, location: 'Estante A', revision: 1},
    {id: 'literario', category: 'literature', title: 'Contos', author: 'Autor B', publisher: 'Editora B',
      subject: null, school_grade: null, genre: 'Conto', copies: 4, location: 'Estante B', revision: 1},
  ];
  await connect(page, books, '00000000-0000-4000-8000-000000000024');
  await menu(page, 'Livros Didáticos').click();
  await page.getByRole('button', {name: 'Registrar empréstimo de didáticos'}).click();
  const borrow = page.getByRole('form', {name: 'Novo empréstimo de didáticos'});
  await borrow.getByRole('combobox', {name: 'Livro didático'}).selectOption('didatico');
  await borrow.getByRole('combobox', {name: 'Professor solicitante'}).selectOption('t1');
  await borrow.getByLabel('Quantidade emprestada').fill('10');
  await borrow.getByRole('button', {name: 'Salvar empréstimo'}).click();
  const history = page.getByRole('table', {name: 'Histórico de empréstimos de didáticos'});
  const row = history.getByRole('row').filter({hasText: 'Professora Joana'});
  await expect(row.getByRole('cell').nth(3)).toHaveText('10');
  for (const [amount, returned, pending] of [['4', '4', '6'], ['6', '10', '0']]) {
    await row.getByRole('button', {name: 'Registrar devolução'}).click();
    const form = page.getByRole('form', {name: 'Devolução de didáticos'});
    await form.getByLabel('Quantidade devolvida nesta entrega').fill(amount);
    await form.getByRole('button', {name: 'Salvar devolução'}).click();
    await expect(row.getByRole('cell').nth(4)).toHaveText(returned);
    await expect(row.getByRole('cell').nth(5)).toHaveText(pending);
  }
  for (const [name, title] of [['Livros Didáticos', 'Matemática na escola'], ['Livros Literários', 'Contos']]) {
    await menu(page, name).click();
    await page.getByRole('button', {name: 'Editar ' + title, exact: true}).click();
    await page.getByRole('button', {name: 'Excluir livro', exact: true}).click();
    await page.getByRole('button', {name: 'Confirmar exclusão'}).click();
    await expect(page.getByText('Livro excluído do catálogo.', {exact: true})).toBeVisible();
    await expect(page.getByText('Nenhum livro cadastrado nesta categoria.')).toBeVisible();
    if (name === 'Livros Didáticos') await expect(row).toBeVisible();
  }
});

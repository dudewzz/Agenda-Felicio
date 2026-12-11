import { expect, test } from '@playwright/test';
import { login, mockAuth } from './mock-auth.mjs';

const teacher = { id: 'teacher-1', name: 'João Silva', role: 'teacher', active: true };
const endpoint = 'https://edzngzgqpchvdltwwgaa.supabase.co/rest/v1';
const menu = page => page.getByRole('navigation', { name: 'Navegação principal' })
  .getByRole('button', { name: 'Horários dos professores', exact: true });

test('direção salva, filtra, edita e remove um horário semanal', async ({ page }) => {
  await mockAuth(page, { profile: { role: 'deputy' } });
  await page.route(endpoint + '/staff_profiles?*', route => {
    if (new URL(route.request().url()).searchParams.has('id')) return route.fallback();
    return route.fulfill({ json: [teacher] });
  });
  await page.route(endpoint + '/school_slots?*', route => route.fulfill({ json: [
    { id: 1, starts: '07:00', ends: '07:50', enabled: true },
    { id: 2, starts: '07:50', ends: '08:40', enabled: true },
  ] }));
  let entries = [{ id: 'existing', weekday: 1, slot_id: 1, room: 'Sala 1',
    teacher_id: 'teacher-2', staff_profiles: {name: 'Maria Souza'} }];
  await page.route(endpoint + '/teacher_weekly_schedule?*', route => {
    const request = route.request();
    const method = request.method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: {
      'access-control-allow-origin': '*', 'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    } });
    if (method === 'GET') return route.fulfill({ json: entries });
    expect(request.headers().prefer).toBe('return=representation');
    const id = new URL(request.url()).searchParams.get('id')?.slice(3) ?? 'new-entry';
    if (method === 'DELETE') {
      entries = entries.filter(entry => entry.id !== id);
      return route.fulfill({ json: [{id}] });
    }
    const row = { ...request.postDataJSON(), id, staff_profiles: {name: teacher.name} };
    entries = [...entries.filter(entry => entry.id !== id), row];
    return route.fulfill({ json: [row] });
  });
  await page.goto('/');
  await login(page);
  await menu(page).click();
  await page.getByRole('button', { name: 'Adicionar horário' }).click();
  await page.getByRole('combobox', { name: 'Professor', exact: true }).selectOption(teacher.id);
  await page.getByRole('combobox', { name: 'Dia da semana' }).selectOption('3');
  await page.getByRole('combobox', { name: 'Horário da aula' }).selectOption('2');
  await page.getByLabel('Sala', { exact: true }).fill('Sala 12');
  await page.getByRole('button', { name: 'Salvar horário' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Horário salvo na grade semanal.' })).toBeVisible();
  await expect(page.getByRole('button', { name: /João Silva, Quarta-feira, 2º horário/ })).toContainText('Sala 12');

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('table', { name: 'Horários por dia da semana' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Quarta-feira', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('combobox', { name: 'Filtrar por horário' }).selectOption('2');
  await expect(page.getByRole('button', { name: /Maria Souza/ })).toHaveCount(0);
  await page.getByLabel('Buscar professor').fill('maria');
  await expect(page.getByText('Nenhum horário encontrado com esses filtros.')).toBeVisible();
  await page.getByLabel('Buscar professor').fill('joao');
  await page.getByRole('button', { name: /João Silva/ }).click();
  await page.getByLabel('Sala', { exact: true }).fill('Laboratório');
  await page.getByRole('button', { name: 'Salvar horário' }).click();
  await expect(page.getByRole('button', { name: /João Silva/ })).toContainText('Laboratório');

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('navigation').getByRole('button', { name: 'Visão geral', exact: true }).click();
  await menu(page).click();
  await expect(page.getByRole('button', { name: /João Silva/ })).toContainText('Laboratório');
  await page.getByRole('button', { name: /João Silva/ }).click();
  await page.getByRole('button', { name: 'Remover horário' }).click();
  await page.getByRole('button', { name: 'Confirmar remoção' }).click();
  await expect(page.getByRole('button', { name: /João Silva/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Maria Souza/ })).toBeVisible();
});

test('professor não vê o menu da grade administrativa', async ({ page }) => {
  await mockAuth(page);
  await page.goto('/');
  await login(page);
  await expect(page.getByRole('button', { name: 'Sair', exact: true })).toBeVisible();
  await expect(menu(page)).toHaveCount(0);
});

import { test, expect } from '@playwright/test';
import { mockAuth, login } from './mock-auth.mjs';

const base = 'http://127.0.0.1:3000';
test.beforeEach(async({page})=>{
 // Intercept all external requests, never contact production.
 await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
});
test('login exige campos e não permite escolher o cargo',async({page})=>{
 await page.goto(base);await expect(page.getByRole('button',{name:'Entrar',exact:true})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Administrador',exact:true})).toHaveCount(0);
});
test('credenciais inválidas não abrem painel',async({page})=>{
 await mockAuth(page,{reject:true});await page.goto(base);await login(page);
 await expect(page.locator('p[role="alert"]')).toContainText('Não foi possível entrar');
 await expect(page.getByRole('button',{name:'Sair',exact:true})).toHaveCount(0);
});
test('conta inativa não abre painel',async({page})=>{
 await mockAuth(page,{profile:{active:false}});await page.goto(base);await login(page);
 await expect(page.locator('p[role="alert"]')).toContainText('Não foi possível entrar');
});
test('primeiro acesso exige troca de senha',async({page})=>{
 await mockAuth(page,{profile:{must_change_password:true}});await page.goto(base);await login(page);
 await expect(page.getByRole('heading',{name:'Alterar senha inicial'})).toBeVisible();
 await page.getByLabel('Nova senha',{exact:true}).fill('Fixture-Nova-123456!');
 await page.getByLabel('Confirme a senha').fill('Diferente-123456!');
 await page.getByRole('button',{name:'Alterar senha',exact:true}).click();
 await expect(page.locator('p[role="alert"]')).toContainText('confirme corretamente');
 await page.getByLabel('Confirme a senha').fill('Fixture-Nova-123456!');
 await page.getByRole('button',{name:'Alterar senha',exact:true}).click();
 await expect(page.locator('p[role="alert"]')).toContainText('Senha alterada');
});
test('professor não recebe menu administrativo e pode sair',async({page})=>{
 const mock=await mockAuth(page);await page.goto(base);await login(page);
 await expect(page.getByRole('button',{name:'Sair',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Usuários',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Sair',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Entrar',exact:true})).toBeVisible();
 await expect.poll(mock.signedOut).toBe(true);
});
test('tela de acesso em dispositivo móvel',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(base);
 await expect(page.getByLabel('Nome cadastrado')).toBeVisible();
 await expect(page.getByLabel('Chave de acesso ou senha pessoal')).toBeVisible();
});

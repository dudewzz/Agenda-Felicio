import { test, expect } from '@playwright/test';
import {createHash} from 'node:crypto';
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
 await mockAuth(page,{profile:{must_change_password:true}});await mockBreachCheck(page);await page.goto(base);await login(page);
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

async function mockBreachCheck(page,mode='clean'){
 await page.route('https://api.pwnedpasswords.com/range/**',async route=>{
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'add-padding'};
  if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
  const hash=createHash('sha1').update('Fixture-Nova-123456!').digest('hex').toUpperCase();
  const suffix=hash.slice(5);
  expect(new URL(route.request().url()).pathname).toBe('/range/'+hash.slice(0,5));
  return route.fulfill({status:mode==='unavailable'?503:200,headers,contentType:'text/plain',body:mode==='leaked'?suffix+':50':suffix+':0'});
 });
}
for(const mode of ['leaked','unavailable']){
 test('troca inicial bloqueada quando consulta de vazamento está '+mode,async({page})=>{
  await mockAuth(page,{profile:{must_change_password:true}});
  await mockBreachCheck(page,mode);await page.goto(base);await login(page);
  await page.getByLabel('Nova senha',{exact:true}).fill('Fixture-Nova-123456!');
  await page.getByLabel('Confirme a senha').fill('Fixture-Nova-123456!');
  await page.getByRole('button',{name:'Alterar senha',exact:true}).click();
  await expect(page.locator('p[role="alert"]')).toContainText(mode==='leaked'?'apareceu em vazamentos':'Não foi possível verificar');
  await expect(page.getByRole('heading',{name:'Alterar senha inicial'})).toBeVisible();
 });
}

test('direção navega e volta ao login no celular', async ({page}) => {
  await page.setViewportSize({width:320,height:720});
  const mock = await mockAuth(page,{profile:{role:'director'}});
  await page.goto(base);
  await login(page);
  const menu = page.getByRole('button',{name:'Menu',exact:true});
  const navigation = page.getByRole('navigation',{name:'Navegação principal'});
  await expect(menu).toHaveAttribute('aria-expanded','false');

  for (const width of [320,390,640]) {
    await page.setViewportSize({width,height:720});
    await menu.click();
    await navigation.getByRole('button',{name:'Usuários',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Usuários',exact:true,level:1})).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded','false');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  await page.getByLabel('Opções da conta').click();
  await page.getByRole('button',{name:'Sair da conta',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Entrar',exact:true})).toBeVisible();
  await expect.poll(mock.signedOut).toBe(true);
});

import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';

const base = 'http://127.0.0.1:3000';
const endpoint = 'https://edzngzgqpchvdltwwgaa.supabase.co';
const fixture = {id:'00000000-0000-4000-8000-000000000001',name:'Professor Teste CI',role:'teacher',active:true,must_change_password:false};
async function mockAuth(page, options={}) {
  let profile={...fixture,...options.profile};
  let signedOut=false;
  const requests=[];
  await page.route(endpoint+'/**',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    requests.push(path);
    const json=(body,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)});
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, PUT, OPTIONS','access-control-allow-headers':'*'}});
    if(path==='/auth/v1/token'){
      const body=req.postDataJSON();
      const hash=createHash('sha256').update('professor teste ci').digest('hex').slice(0,48);
      if(options.reject||body.email!==hash+'@accounts.agenda-felicio.invalid')return json({error:'invalid_credentials'},400);
      return json({access_token:'fake-ci-token',expires_in:3600});
    }
    if(path==='/auth/v1/user'&&req.method()==='PUT'){profile={...profile,must_change_password:false};return json({id:profile.id});}
    if(path==='/auth/v1/user')return json({id:profile.id});
    if(path==='/rest/v1/staff_profiles')return json([profile]);
    if(path==='/auth/v1/logout'){signedOut=true;return json({});}
    return json({error:'blocked by CI'},403);
  });
  return {requests, signedOut:()=>signedOut};
}
async function login(page,password='Fixture-123456!'){
 await page.getByLabel('Nome cadastrado').fill('Professor Teste CI');
 await page.getByLabel('Chave de acesso ou senha pessoal').fill(password);
 await page.getByRole('button',{name:'Entrar',exact:true}).click();
}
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

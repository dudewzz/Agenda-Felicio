import {test,expect} from '@playwright/test';
import {mockAuth,login} from './mock-auth.mjs';

const api='https://edzngzgqpchvdltwwgaa.supabase.co';
const app='http://127.0.0.1:3000';
const loggedIn=(page)=>page.getByRole('button',{name:'Sair',exact:true});
const factor={id:'test-qa-factor',factor_type:'totp',status:'verified',friendly_name:'Teste local'};
function session(aal) {
  return {access_token:'mock.'+Buffer.from(JSON.stringify({aal})).toString('base64url')+'.signed',refresh_token:'fake-refresh',expires_in:3600};
}
async function rig(page, enrolled){
  let verified=enrolled;
  const state={calls:0,refreshes:0};
  await page.route('**/*',route=>new URL(route.request().url()).origin===app?route.continue():route.abort());
  await mockAuth(page,{profile:{role:'director'}});
  await page.route(api+'/auth/v1/**',async route=>{
    const request=route.request();
    const {pathname,searchParams}=new URL(request.url());
    if(request.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, DELETE','access-control-allow-headers':'*'}});
    const json=(data,status=200)=>route.fulfill({json:data,status,headers:{'access-control-allow-origin':'*'}});
    if(pathname==='/auth/v1/token'){
      if(searchParams.get('grant_type')==='refresh_token'){
        state.refreshes++;
        return json(session('aal2'));
      }
      return json(session('aal1'));
    }
    if(pathname==='/auth/v1/user')return json({id:'00000000-0000-4000-8000-000000000001',factors:verified?[factor]:[]});
    if(pathname==='/auth/v1/factors')return json({id:factor.id,totp:{qr_code:'<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"></svg>',secret:'FICTICIOSOMENTENOTESTE'}});
    if(pathname.endsWith('/challenge'))return json({id:'challenge'});
    if(pathname.endsWith('/verify')){
      state.calls++;
      if(request.postDataJSON().code!=='123456')return json({message:'Código inválido'},400);
      verified=true;
      return json(session('aal2'));
    }
    return route.fallback();
  });
  return state;
}

test('direção com autenticador não abre o painel até confirmar o código, nem após recarregar',async({page})=>{
  const state=await rig(page,true);
  await page.goto(app);await login(page);
  const challenge=page.getByRole('heading',{name:'Verificação em duas etapas'});
  await expect(challenge).toBeVisible();
  await expect(loggedIn(page)).toHaveCount(0);
  await page.reload();
  await expect(challenge).toBeVisible();
  await page.getByLabel('Código de 6 dígitos').fill('654321');
  await page.getByRole('button',{name:'Verificar código'}).click();
  await expect(page.locator('p[role=alert]')).toContainText('Não foi possível confirmar o código');
  await expect(loggedIn(page)).toHaveCount(0);
  await page.getByLabel('Código de 6 dígitos').fill('123456');
  await page.getByRole('button',{name:'Verificar código'}).click();
  await expect(loggedIn(page)).toBeVisible();
  expect(state.calls).toBe(2);
  await page.reload();
  await expect(loggedIn(page)).toBeVisible();
});

test('conta ainda não cadastrada mantém acesso e só ativa proteção após confirmar',async({page})=>{
  await rig(page,false);
  await page.goto(app);await login(page);
  await expect(loggedIn(page)).toBeVisible();
  await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('button',{name:'Configurações',exact:true}).click();
  await page.getByRole('button',{name:'Ativar verificação em duas etapas'}).click();
  const qr=page.getByRole('img',{name:'QR de configuração do autenticador'});
  await expect(qr).toBeVisible();
  await expect.poll(()=>qr.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText('FICTICIOSOMENTENOTESTE')).toBeVisible();
  await expect(page.getByRole('button',{name:'Confirmar ativação'})).toBeDisabled();
  await page.getByLabel('Código de 6 dígitos').fill('123456');
  await page.getByRole('button',{name:'Confirmar ativação'}).click();
  await expect(page.getByText('Ativada nesta conta.')).toBeVisible();
  await expect(page.getByText('FICTICIOSOMENTENOTESTE')).toHaveCount(0);
});

test('sessão lembrada sobrevive ao fechamento e pede código após sair',async({page,context})=>{
  await rig(page,true);
  await page.goto(app);
  await login(page);
  await page.getByLabel('Manter sessão neste dispositivo').check();
  await page.getByLabel('Código de 6 dígitos').fill('123456');
  await page.getByRole('button',{name:'Verificar código'}).click();
  await expect(loggedIn(page)).toBeVisible();
  await page.evaluate(()=>{
    const key='agenda-felicio:session';
    const saved=JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify({...saved,expiresAt:0}));
  });
  await page.close();

  const reopened=await context.newPage();
  const state=await rig(reopened,true);
  await reopened.goto(app);
  await expect(loggedIn(reopened)).toBeVisible();
  expect(state.refreshes).toBe(1);
  expect(state.calls).toBe(0);

  const otherTab=await context.newPage();
  await rig(otherTab,true);
  await otherTab.goto(app);
  await expect(loggedIn(otherTab)).toBeVisible();
  await loggedIn(reopened).click();
  await expect(otherTab.getByRole('heading',{name:'Entrar',exact:true})).toBeVisible();
  await login(reopened);
  await expect(reopened.getByRole('heading',{name:'Verificação em duas etapas'})).toBeVisible();
});

test('Manter sessão substitui a sessão antiga pela confirmação em duas etapas',async({page,context})=>{
  await rig(page,true);
  await page.goto(app);
  await login(page);
  await expect(page.getByRole('heading',{name:'Verificação em duas etapas'})).toBeVisible();
  await page.evaluate(()=>{
    localStorage.setItem('agenda-felicio:session',JSON.stringify({
      access:'sessao-antiga',refresh:'refresh-antigo',expiresAt:0,
    }));
  });
  await page.getByLabel('Manter sessão neste dispositivo').check();
  await page.getByLabel('Código de 6 dígitos').fill('123456');
  await page.getByRole('button',{name:'Verificar código'}).click();
  await expect(loggedIn(page)).toBeVisible();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('agenda-felicio:session')).refresh))
    .toBe('fake-refresh');
  await page.close();

  const reopened=await context.newPage();
  const state=await rig(reopened,true);
  await reopened.goto(app);
  await expect(loggedIn(reopened)).toBeVisible();
  expect(state.calls).toBe(0);
});

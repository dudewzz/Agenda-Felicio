import {test,expect} from '@playwright/test';
import {mockAuth,login} from './mock-auth.mjs';

const teacher={id:'00000000-0000-4000-8000-000000000002',name:'Docente Fictícia',role:'teacher',active:true,must_change_password:false};
async function open(page, role='director', options={}){
  await page.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:3000'?route.continue():route.abort());
  const mock=await mockAuth(page,{profile:{role},staff:[teacher],...options});
  await page.goto('/');
  await login(page);
  await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('button',{name:'Usuários',exact:true}).click();
  const row=page.getByRole('row').filter({hasText:teacher.name});
  await expect(row).toBeVisible();
  return {row,mock};
}

test('diretora confirma a redefinição e pode ocultar a senha temporária',async({page})=>{
  const {row,mock}=await open(page);
  await expect(page.getByRole('row').filter({hasText:'Professor Teste CI'}).getByRole('button',{name:'Redefinir senha'})).toHaveCount(0);
  await row.getByRole('button',{name:'Redefinir senha'}).click();
  expect(mock.staffActions).toHaveLength(0);
  await page.getByRole('button',{name:'Gerar senha temporária'}).click();
  await expect(page.getByText('Senha temporária para '+teacher.name)).toBeVisible();
  await expect(row).toContainText('Aguardando primeiro acesso');
  expect(mock.staffActions).toEqual([{id:teacher.id,action:'reset_password'}]);
  await page.getByRole('button',{name:'Ocultar chave'}).click();
  await expect(page.getByText('AF!FicticiaSomenteNoTeste-a9')).toHaveCount(0);
});

test('diretora pode cancelar e depois confirmar a desativação',async({page})=>{
  const {row,mock}=await open(page);
  await row.getByRole('button',{name:'Desativar conta'}).click();
  await page.getByRole('region',{name:'Desativar conta: '+teacher.name}).getByRole('button',{name:'Cancelar'}).click();
  expect(mock.staffActions).toHaveLength(0);
  await row.getByRole('button',{name:'Desativar conta'}).click();
  await page.getByRole('button',{name:'Confirmar desativação'}).click();
  await expect(row).toContainText('Desativado');
  await expect(row.getByRole('button',{name:'Redefinir senha'})).toHaveCount(0);
  expect(mock.staffActions).toEqual([{id:teacher.id,action:'deactivate'}]);
});

test('vice-diretora não recebe ações de redefinição ou desativação',async({page})=>{
  const {row}=await open(page,'deputy');
  await expect(row.getByRole('button',{name:'Redefinir senha'})).toHaveCount(0);
  await expect(row.getByRole('button',{name:'Desativar conta'})).toHaveCount(0);
});

test('falha do servidor mantém a conta ativa',async({page})=>{
  const {row}=await open(page,'director',{rejectStaffAction:true});
  await row.getByRole('button',{name:'Desativar conta'}).click();
  await page.getByRole('button',{name:'Confirmar desativação'}).click();
  await expect(page.getByRole('alert').filter({hasText:'Não foi possível alterar a conta.'})).toBeVisible();
  await expect(row).toContainText('Ativo');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';

const id = {actor:'00000000-0000-4000-8000-000000000001',target:'00000000-0000-4000-8000-000000000002',session:'00000000-0000-4000-8000-000000000003'};
const token = "header." + Buffer.from(JSON.stringify({session_id:id.session})).toString("base64url") + ".signature";
const origin = 'https://agenda-felicio.vercel.app';
let serve;
globalThis.Deno = { serve: callback => {serve=callback;},env:{get:key=>({SUPABASE_URL:'https://fake.invalid',SUPABASE_SERVICE_ROLE_KEY:'mock-admin',SUPABASE_ANON_KEY:'mock-anon'})[key]} };
await import('../supabase/functions/staff-manage/index.ts');
delete globalThis.Deno;
async function request(t, {role='director', active=true, targetRole='teacher', ready=true, action='reset_password', target=id.target}={}){
  const writes=[];
  let check;
  const deno={env:{get:key=>({SUPABASE_URL:'https://fake.invalid',SUPABASE_SERVICE_ROLE_KEY:'mock-admin',SUPABASE_ANON_KEY:'mock-anon'})[key]}};
  t.mock.method(globalThis,'fetch',async (url, options)=>{
    const {pathname}=new URL(url);
    if(pathname==='/auth/v1/user')return Response.json({id:id.actor});
    if(pathname.endsWith('/staff_session_role'))return Response.json(role);
    if(pathname.endsWith('/staff_management_ready'))return Response.json(ready);
    if(pathname.endsWith('/staff_profiles')){
      return Response.json(options.headers.apikey==='mock-admin'?[check]:[{name:'Funcionário fictício',active,role:targetRole}]);
    }
    if(pathname.startsWith('/auth/v1/admin/users/')){
      assert.equal(options.headers.Authorization,'Bearer mock-admin');
      writes.push(JSON.parse(options.body));
      check={active:action==='reset_password',must_change_password:action==='reset_password'};
      return Response.json({});
    }
    throw new Error('Unexpected call: '+url);
  });
  globalThis.Deno=deno;
  try{
    const response=await serve(new Request('https://fake.invalid',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token},body:JSON.stringify({id:target,action})}));
    return {response,result:await response.json(),writes};
  }finally{delete globalThis.Deno;}
}
test('reset uses admin Auth and returns a fresh password only in the response',async t=>{
  const {response,result,writes}=await request(t);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.match(result.key,/^AF![0-9a-f]{48}a9$/);
  assert.equal(writes[0].password,result.key);
  assert.deepEqual({...writes[0].app_metadata.agenda_staff_operation,nonce:null},{nonce:null,actor:id.actor,session:id.session,action:'reset_password'});
});
test('deactivation bans login and returns no password',async t=>{
  const {response,result,writes}=await request(t,{action:'deactivate'});
  assert.equal(response.status,200);
  assert.equal(typeof result.key,'undefined');
  assert.match(writes[0].ban_duration,/h$/);
  assert.equal(writes[0].password,undefined);
});
for (const [name,fixture,status] of [
  ['deputy', {role:'deputy'},403],
  ['teacher', {role:'teacher'},403],
  ['self', {target:id.actor},400],
  ['director target', {targetRole:'director'},403],
  ['inactive account', {active:false},403],
  ['missing migration', {ready:false},503],
]){
  test(name+' cannot write to Auth',async t=>{
    const {response,writes}=await request(t,fixture);
    assert.equal(response.status,status);
    assert.deepEqual(writes,[]);
  });
}

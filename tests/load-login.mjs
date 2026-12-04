import http from 'node:http';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';

const target = new URL('http://127.0.0.1:3000/');
const users=1500;
const agent=new http.Agent({keepAlive:true,maxSockets:users});
const start=performance.now();
const results=await Promise.all(Array.from({length:users},(_,id)=>new Promise(resolve=>{
 const t=performance.now();
 const req=http.get(target,{agent,headers:{'user-agent':'AgendaFelicio-CI-'+id}},res=>{
 let bytes=0;res.on('data',chunk=>bytes+=chunk.length);
 res.on('end',()=>resolve({status:res.statusCode,ms:performance.now()-t,bytes}));
 res.on('error',()=>resolve({status:0,ms:performance.now()-t,bytes:0}));
 });
 req.setTimeout(30000,()=>req.destroy(new Error('timeout')));
 req.on('error',()=>resolve({status:0,ms:performance.now()-t,bytes:0}));
})));
agent.destroy();
const duration=(performance.now()-start)/1000;
const times=results.map(r=>r.ms).sort((a,b)=>a-b);
const percentile=p=>Math.round(times[Math.ceil(p*times.length)-1]);
const ok=results.filter(r=>r.status===200&&r.bytes>0).length;
const report={scenario:'1500 concurrent HTTP requests to login page, local production build',users,successful:ok,failed:users-ok,duration_seconds:+duration.toFixed(2),requests_per_second:+(users/duration).toFixed(1),p50_ms:percentile(.5),p95_ms:percentile(.95),p99_ms:percentile(.99),max_ms:Math.round(times.at(-1))};
console.log(JSON.stringify(report,null,2));
assert.equal(ok,users,'All requests must return a nonempty HTTP 200');
assert.ok(report.p95_ms<=5000,'Initial CI target: p95 <= 5 seconds');

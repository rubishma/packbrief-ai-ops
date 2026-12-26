const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {randomBytes}=require('node:crypto'),{once}=require('node:events'),{createApp}=require('../server/main.cjs');
const {readFileSync,mkdtempSync,unlinkSync,rmdirSync}=require('node:fs');
const path=require('node:path'),os=require('node:os');
const credentials=Object.fromEntries(['manager','viewer','operator'].map(k=>[k,randomBytes(12).toString('hex')]));
async function start(opts={}){
 const app=createApp({credentials,...opts});app.listen(0,'127.0.0.1');await once(app,'listening');
 const origin='http://127.0.0.1:'+app.address().port;
 async function request(endpoint,body,cookie='',from=origin){
   const r=await fetch(origin+'/api/'+endpoint,{method:body?'POST':'GET',headers:{origin:from,cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
   return {code:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}
 }
 async function login(role){const r=await request('login',{role,password:credentials[role]});assert.equal(r.code,200);return r.cookie}
 return {origin,login,request,stop:()=>new Promise(resolve=>app.close(resolve))}
}
test('登录、只读、同源与退出',async t=>{
 const {login,request,stop,origin}=await start();t.after(stop);
 assert.equal((await request('state')).code,401);
 assert.equal((await request('login',{role:'viewer',password:'invalid'})).code,401);
 let session=await login('viewer');
 assert.equal((await request('state',null,session)).data.role,'viewer');
 assert.equal((await request('commands',{rev:0,type:'start',id:2},session)).code,403);
 assert.equal((await request('logout',{},session,'https://example.org')).code,403);
 assert.equal((await request('logout',{},session)).code,200);
 assert.equal((await request('state',null,session)).code,401);
 assert.match(await (await fetch(origin)).text(),/data-engine="service"/);
 assert.equal((await fetch(origin+'/server/main.cjs')).status,404)
});
test('两人提交同一版本一次成功，重启后仍可读并保留审核日志',async t=>{
 const dir=mkdtempSync(path.join(os.tmpdir(),'packbrief-test-')),filename=path.join(dir,'test.sqlite');
 let s=await start({filename});
 t.after(async()=>{await s.stop();unlinkSync(filename);rmdirSync(dir)});
 const manager=await s.login('manager'),operator=await s.login('operator');
 const approve={rev:0,type:'approve',id:1,text:'核对无误'};
 assert.equal((await s.request('commands',approve,operator)).code,422);
 let results=await Promise.all([s.request('commands',approve,manager),s.request('commands',approve,manager)]);
 assert.deepEqual(results.map(r=>r.code).sort(),[200,409]);
 await s.stop();s=await start({filename});const cookie=await s.login('manager');
 let old=(await s.request('state',null,cookie)).data.state;assert.equal(old.rev,1);assert.equal(old.tasks[0].status,'done');
 assert.equal((await s.request('events',null,cookie)).data.length,1);
 assert.equal((await s.request('title',{sku:'PB-01'},cookie)).code,503)
});
test('可选模型适配器使用替身，失败时不产生审核记录',async t=>{
 const {login,request,stop}=await start({model:'unit-test',generate:async(_,p)=>p.includes('Ocean blue')?'Ocean Blue Cable Organizer':null});t.after(stop);
 const cookie=await login('operator');
 assert.equal((await request('title',{sku:'PB-02'},cookie)).data.title,'Ocean Blue Cable Organizer');
 assert.equal((await request('title',{sku:'PB-01'},cookie)).code,502);
 assert.equal((await request('state',null,cookie)).data.state.rev,0)
});
test('整套文案接口只读有效事实，错误模型响应不保存，访客与过期请求被拒',async t=>{
 const S=require('../docs/ops/studio.js');
 let broken=false;
 const {login,request,stop}=await start({model:'fixture',generate:async(_,p,budget)=>{
   if(!p.includes('PB-01')||budget<500||broken)return '{}';
   return JSON.stringify(S.sample(1))
 }});
 t.after(stop);
 const op=await login('operator'),reader=await login('viewer');
 assert.equal((await request('listing',{rev:0},reader)).code,403);
 assert.equal((await request('listing',{rev:1},op)).code,409);
 const r=await request('listing',{rev:0},op);
 assert.equal(r.code,200);assert.deepEqual(r.data.data,S.sample(1));
 broken=true;assert.equal((await request('listing',{rev:0},op)).code,502);
 assert.equal((await request('state',null,op)).data.state.rev,0)
});
test('周报仅向模型发送行动项和状态，拒绝额外输出与过期请求',async t=>{
 let bad=false,received='';
 const {login,request,stop}=await start({model:'fixture',generate:async(_,prompt)=>{
   received=prompt;return JSON.stringify(bad?['提高 20%']:['campaign','repeat','content'])
 }});
 t.after(stop);
 const op=await login('operator'),viewer=await login('viewer');
 const p={key:'DEMO',rev:0};
   assert.equal((await request('weekly',p,viewer)).code,403);
   assert.equal((await request('weekly',{...p,rev:1},op)).code,409);
   const sorted=await request('weekly',p,op);
   assert.deepEqual(sorted.data.order,['campaign','repeat','content']);
   assert.doesNotMatch(received,/T-1|D-1|B0DEMO|SIM-1108|CAP-DEMO/);
   bad=true;assert.equal((await request('weekly',p,op)).code,502)
});
test('作品集报表下载和媒体类型',async t=>{
 const {origin,stop}=await start();t.after(stop);
 for(const [name,type] of [['PackBrief.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],['brief.pdf','application/pdf'],['detail.webp','image/webp'],['desk.html','text/html']]){
  const resp=await fetch(origin+'/portfolio/'+name);
  assert.equal(resp.status,200);
  assert.equal(resp.headers.get('content-type').split(';')[0],type);
  assert.deepEqual(Buffer.from(await resp.arrayBuffer()),readFileSync(path.resolve(__dirname,'../docs/portfolio',name)))
 }
});

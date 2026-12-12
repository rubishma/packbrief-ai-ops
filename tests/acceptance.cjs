const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),assert=require('assert/strict'),fs=require('fs'),{randomBytes,createHash}=require('crypto'),{once}=require('events');
const base=path.resolve(__dirname,'..'),root=base+'/docs/', {createApp}=require(base+'/server/main.cjs');
const auth=Object.fromEntries(['viewer','manager','operator'].map(x=>[x,randomBytes(15).toString('hex')]));
const app=createApp({credentials:auth,model:'fixture',generate:async()=>JSON.stringify(['repeat','campaign','content'])}),errors=[];
(async()=>{
 const b=await chromium.launch({channel:process.env.PB_BROWSER||'msedge',headless:true});const p=await b.newPage({viewport:{width:1440,height:1020},acceptDownloads:true});
 p.on('pageerror',e=>{console.log(e);errors.push(e.message)});p.on('response',r=>{if(r.status()>=400&&r.status()!==401)errors.push(r.url())});
 p.setDefaultTimeout(4500);
 const $=s=>p.locator(s).first(),click=async s=>$(s).click(),op=k=>click('[data-op="'+k+'"]'),tab=n=>op('stTab:'+n);
 const login=async role=>{await p.selectOption('#authRole',role);await p.fill('#password',auth[role]);await click('#loginForm button');await p.waitForSelector('#nav a.active')};
 const offline=pathToFileURL(root+'index.html').href+'#studio';
 const close=()=>click('dialog [data-do=close]'),role=async r=>{await op('account');await op('role:'+r)};
 const closed=()=>p.waitForSelector('dialog',{state:'hidden'});
 const checks=async()=>{for(const el of await p.locator('dialog [data-st-check]').all())await el.check()};
 const download=async k=>{let [d]=await Promise.all([p.waitForEvent('download',{timeout:18000}),op(k)]);return fs.readFileSync(await d.path())};
 const body=()=>$('#main').innerText();
 const submit=async()=>{await op('stSubmit');await checks();await op('stDoSubmit');await closed()};
 const approve=async()=>{await op('stReview');await checks();await p.fill('#stNote','核对清单、用词和配件');await op('stDecide:approved');await closed()};
 const logout=async()=>{await op('account');await op('logout');await p.waitForSelector('#authRole')};
 const snap=async()=>{await p.waitForSelector('main h1')};

 const nav=async n=>op('ipTab:'+n);
 const file=async data=>p.setInputFiles('#ipFile',{name:'sim.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 const read=buf=>JSON.parse(buf.toString().replace(/^\uFEFF/,''));
 try{
 await p.goto(offline.replace('#studio','#home'));await p.waitForSelector('#opPlot');await snap('home23');
 await p.goto(offline.replace('studio','retail'));await p.waitForSelector('.ip-country');await p.reload();await p.waitForSelector('.ip-country');assert.match(await body(),/19,960/);await p.goto(offline.replace('studio','impact'));await p.waitForSelector('.ip-hero');await snap('impact23');assert.match(await body(),/5.65%/);
 await op('ipEvents');assert.match(await $('dialog').innerText(),/T-3/);await close();
 await op('ipDaily');await close();await p.selectOption('#ipMetric','ctr');
 await op('ipBrief');const demo=read(await download('ipRaw'));const report=await download('ipReport');assert.match(report.toString(),/7 \/ 124/);assert.match(report.toString(),/T-1/);await close();
 await nav(1);await op('ipPropose');await p.fill('#ipNote','核对促销和单价');await op('ipSend');await closed();await role('manager');await op('ipDecide');await p.fill('#ipNote','等下一周观察');await op('ipDecision:通过');await closed();
 await op('ipLoad');await file({...demo,sku:'PB-03'});await op('ipRead');await p.waitForSelector('#failure:not(:empty)');await close();
 demo.days.forEach(d=>{d.promo=false;d.price=2499});await op('ipLoad');await file(demo);await op('ipRead');await op('ipConfirm');await closed();await nav(0);assert.match(await body(),/可描述趋势/);
 await nav(3);const tools=read(await download('ipToolTemplate'));
 for(const q of tools)for(const k of ['a','b'])Object.assign(q[k],{tool:'QA',version:'TEST',prompt:k,raw:'Test '+k,editMs:2000,generationMs:300,costCents:1});
 await op('ipToolLoad');await file(tools);await op('ipReadTools');await op('ipToolConfirm');await closed();await role('operator');
 await op('ipBlind');await p.selectOption('#ib0','通过');await p.selectOption('#ib1','退回');await p.fill('#ipNote','核查');await op('ipVote:0');await closed();assert.match(await body(),/1 \/ 10/);
 await nav(2);await p.check('#ixRandom');await p.check('#ixSingle');await p.fill('#ixy','420');await op('ipCompute');assert.match(await body(),/B 转化较高/);await op('ipTrialSave');
 await nav(4);await snap('uci23');await op('ipMarket:2');assert.match(await body(),/Germany · 2011/);const ret=read(await download('ipRetail'));assert.equal(ret.all.orders,19960);
 for(const w of [360,390,768,1024,1440]){
   await p.setViewportSize({width:w,height:930});for(let i=0;i<5;i++){
    await nav(i);const diff=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    if(diff>2)errors.push([w,i,diff]);if(w===390&&i===0)await snap('mobile23')
   }
 }
 await p.goto(offline);await p.waitForSelector('.st-art');await submit();await role('manager');await approve();await role('operator');await op('stReceipt');await p.fill('#stRef','SIM-UI');await p.fill('#stNote','模拟提交');await op('stPost');await closed();await op('ipFromStudio');await op('ipVerify');await p.fill('#ipAsin','B0DEMO9999');await p.fill('#ipProof','CAP-01');await p.check('#ipMatch');await op('ipSaveVerify');await closed();assert.match(await body(),/CAP-01/);
 console.log('PASS five tabs, role review, evidence, issue handling, JSON, pricing, blind tool import, UCI, A/B, studio page linkage');
 app.listen(0,'127.0.0.1');await once(app,'listening');await p.goto('http://127.0.0.1:'+app.address().port+'/#impact');await login('operator');
 await op('ipBrief');await op('ipAI');await p.waitForFunction(()=>document.getElementById('ipText').value.includes('本机模型仅排序'));await close();await nav(1);await op('ipPropose');await p.fill('#ipNote','核实');await op('ipSend');await closed();await logout();await login('manager');await nav(1);await op('ipDecide');await p.fill('#ipNote','补充证据');await op('ipDecision:退回');await closed();await logout();await login('viewer');await nav(1);assert.match(await body(),/补充证据/);
 assert.deepEqual(errors,[]);console.log('PASS 5 widths, model stub, SQLite approval rejection, viewer')
 }catch(e){console.error(errors,(await p.locator('dialog').innerText().catch(()=>'')).slice(-280));throw e}
 finally{await b.close();app.close()}
})().catch(e=>{console.error(e);process.exit(1)})
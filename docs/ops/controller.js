function importPage(){
 const mgr=role==='manager';
 return head('数据中心','日报导入、批次版本与操作记录。只接收固定结构的经营数据。',action('refresh','刷新状态','chart')+action('current','导出当前 CSV','save'))+
 `<div class="stack"><div class="pair">${block('当前经营日报',`<div class="notice">${esc(state.batch)}<br>${spanOf(state.data)}　/　${state.data.length} 条　/　3 款商品</div>
 ${kv('存储位置',service?'服务端 SQLite':volatileMode?'浏览器临时会话':'本地浏览器')}${kv('工作区修订号','v'+state.rev)}
 <p>批次切换会重算经营模块，库存快照与 PB-01 专题不受影响。任务保留创建来源。</p>
 ${state.previous?footerActions('上个批次 · '+esc(state.previous.batch),mgr?action('revert','回退批次'):'仅主管可操作'):''}`)}
 ${block('导入 CSV',`<div class="stack"><p>按模板提供连续 14 至 90 天、每天三款商品的完整数据。美金额最多两位小数。先预览差异，确认后整批替换。</p><div class="controls">${dl('samples/operations.csv','预置模板')}${dl('samples/scenario.csv','演练批次')}</div><small>演练批次只修改 PB-03 最近 7 天的泛词花费，便于验证数据变化。请勿上传个人或敏感信息。</small>${mgr?action('upload','选择文件并预览','book','btn primary'):'<div class="notice">仅主管可导入和回退。可从右上角切换身份。</div>'}</div>`)}
 </div>${block('操作记录',state.events.length?table(['版本','时间','身份','操作','对象','摘要'],state.events.map(e=>[e.rev,new Date(e.at).toLocaleString('zh-CN'),D.roles[e.actor],F.commands[e.type],e.id?action('task:'+e.id,'#'+e.id,'','text'):e.type.startsWith('impact')?'上线复盘':e.type.startsWith('studio')?'上架工作台':e.type.startsWith('research')?'市场洞察':e.type==='inventory'?'库存快照':'经营日报','<div class="eventText">'+esc(e.detail)+'</div>'])):'<p>尚未发生变更。开始处理任务或导入演练批次后，变更会记录在此。</p>',action('log','导出记录','save'))}
 <small>页面保留最近 300 条事件。服务版主管可导出完整事件。演示版在同一浏览器保存，清除站点数据会移除本地更改。</small></div>`
}
function importCSV(){
 const pick=document.createElement('input');pick.type='file';pick.accept='.csv,text/csv';
 pick.onchange=async()=>{
  const f=pick.files[0];if(!f)return;
  try{
   if(f.size>120000)throw Error('文件超过 120 KB');
   const csv=await f.text(),data=D.parseCSV(csv);
   if(D.csv(data)===D.csv(state.data))throw Error('文件与当前批次相同，未写入。可使用演练批次测试。');
   pendingCSV={name:f.name,csv,rev:state.rev};
   const a=D.aggregate(state.data),b=D.aggregate(data);
   modal('导入预览 · 尚未写入',`<div class="stack"><p>${esc(f.name)}　/　${data.length} 条　/　${spanOf(data)}</p>
   ${table(['整批合计','当前批次','待导入','差额'],['net','orders','spend','profit'].map((k,i)=>{let f=k==='orders'?num:dollars;return [['净销售额','订单','广告费','贡献利润'][i],f(a[k]),f(b[k]),f(b[k]-a[k])]}),'num')}
   <div class="notice">${spanOf(state.data)!==spanOf(data)?'两批日期不同，差额不可直接解释为环比。':''}现有日报将作为可回退版本，旧的回退点会被替换。任务和日志保留。</div>
   <div id="failure"></div>${footerActions(action('dismiss','取消'),action('applyBatch','确认整批导入','arrow','btn primary'))}</div>`)
  }catch(e){modal('未导入日报','<p>'+esc(e.message)+'</p><small>当前批次未更改。</small>')}
 };pick.click()
}
function glossary(){
 modal('经营口径 · 美元',`<div class="stack"><p>每笔订单按 1 件及固定单价计算。按点击日期汇总 7 天归因订单，每次点击最多一单。自然订单与广告归因订单互斥，退款按原订单日抵减。</p>
 <div class="notice">净销售额 = 订单 × 售价 − 全额退款<br>贡献利润 = 净销售额 − 全部订单的到岸成本、佣金、配送费 − 广告费<br>贡献率 = 贡献利润 ÷ 净销售额</div>
 <p>本案例假设退款后不收回成本与费用。贡献利润不包含固定人工、仓储、税费等，不等于财务净利润。</p>
 <div class="notice">ACOS = 广告费 ÷ 广告销售额<br>TACOS = 广告费 ÷ 所选商品销售总额<br>广告回报 ROAS = 广告销售额 ÷ 广告费<br>保本 CPC = 分组转化率 × 单件广告前贡献</div><small>广告口径使用退款前销售额。环比金额以基期绝对值为分母，pp 为百分点，零分母显示横线。库存采用近 14 天单量，目标库存向上取整。</small></div>`)
}
function brief(){
 const r=getRows(),s=D.aggregate(r);
 const content=['# PackBrief 经营简报',spanOf(r)+' · '+(selected||'全部商品')+' · 批次 '+state.batch.replace(/[<>\[\]]/g,'')+' · v'+state.rev,
 '虚拟商品与成本参数，内部演练。贡献利润不等于净利润。',
 '## 本期经营','净销售额 '+dollars(s.net)+'，订单 '+s.orders+'，广告费 '+dollars(s.spend)+'，ACOS '+ratio(s.acos)+'，贡献利润 '+dollars(s.profit)+'。','## 逐款商品',
 ...scoped().map(p=>{let g=D.aggregate(r.filter(q=>q[1]===p.id)),inv=D.inventory(state.data,p);return '- '+p.id+' '+p.name+'　净销售额 '+dollars(g.net)+'，贡献 '+dollars(g.profit)+'，建议补货 '+inv.buy+' 件。'}),
 '## 需要关注',options().map(a=>'- '+a.sku+' '+a.title+'　'+a.why).join('\n')||'当前范围无预警。',
 '## 跟进任务',state.tasks.filter(t=>!selected||t.sku===selected).map(t=>'    #'+t.id+' '+t.sku+' '+t.title.replace(/[\r\n]/g,' ')+'　'+F.statuses[t.status]+'　'+t.owner.replace(/[\r\n]/g,' ')+'　'+t.due).join('\n')||'暂无任务',
 '贡献利润按净销售额扣除商品、平台、配送和广告支出。补货测算按最新 14 天销量和演练库存计算。指标预警不替代人工复核。'];
 download('PackBrief-经营简报.md',content.join('\n\n'),'text/markdown')
}
function exportAds(){
 const lines=[['SKU','代表词','点击','订单','广告费USD','CPC_USD','ACOS','保本ACOS','广告直接贡献USD'],...D.targets(getRows(),selected).filter(t=>!wordFilter||t.level==='复核出价').map(t=>[t.sku,t.word,t.clicks,t.orders,(t.spend/100).toFixed(2),t.cpc==null?'':(t.cpc/100).toFixed(2),ratio(t.acos),ratio(t.threshold),(t.balance/100).toFixed(2)])];
 download('广告分组.csv',lines.map(r=>r.join(',')).join('\r\n'),'text/csv')
}
async function api(endpoint,payload){
 const res=await fetch('api/'+endpoint,payload===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
 const value=await res.json();
 if(!res.ok){
   if(res.status===401&&endpoint!=='login')loginScreen();
   throw Error(value.error||'请求未完成')
 }
 return value
}
function loginScreen(){
 state=null;closeModal();document.body.classList.add('locked');
 $('#auth').innerHTML=`<form class="card stack" id="loginForm"><div class="brand"><img src="assets/mark.svg" alt="">PackBrief</div><h1>登录本机工作台</h1><p>使用启动终端显示的临时密码或管理员配置的角色密码。</p>
 <label>角色${selectField('authRole',Object.entries(D.roles),'operator','角色')}</label>
 <label>密码<input type="password" id="password" required autocomplete="current-password" maxlength="200"></label><div role="alert" id="loginError"></div><button class="btn primary">登录</button><small>本机服务 · 数据写入 SQLite</small></form>`;
 $('#loginForm').onsubmit=async e=>{
  e.preventDefault();
  try{await api('login',{role:$('#authRole').value,password:$('#password').value});await initOps()}
  catch(err){$('#loginError').textContent=err.message}
 }
}
function localRead(){
 if(volatileMode)return state??F.init();
 try{const text=localStorage.getItem(storeKey);return text?JSON.parse(text):F.init()}
 catch{volatileMode=true;return state??F.init()}
}
async function initOps(){
 if(service){
  try{const r=await api('state');state=r.state;role=r.role;aiEnabled=r.ai}
  catch(e){if(!$('#loginForm'))loginScreen();if($('#loginError')&&!e.message.includes('请登录'))$('#loginError').textContent=e.message;return}
 }else state=localRead();
 document.body.classList.remove('locked');$('#auth').innerHTML='';route()
}
function failure(e){
 const el=$('#failure');if(el)el.textContent=e.message;else if($('#dialog').open)$('#dialog').insertAdjacentHTML('beforeend','<div class="issue" id="failure">'+esc(e.message)+'</div>');else toast(e.message)
}
async function commit(cmd){
 if(busy)return false;
 busy=true;
 try{
  const body={rev:state.rev,...cmd};
  if(service)state=(await api('commands',body)).state;
  else{
   const next=F.apply(localRead(),role,body);
   if(!volatileMode){
     try{localStorage.setItem(storeKey,JSON.stringify(next))}
     catch{throw Error('浏览器无法保存，原批次未变。请缩小文件或使用本机服务。')}
   }
   state=next
  }
  closeModal();renderOps();toast('已保存 · v'+state.rev);return true
 }catch(e){failure(e);return false}finally{busy=false}
}
function account(){
 modal('工作区身份',service?`<p>当前登录为${D.roles[role]}。服务端验证权限。退出后可使用另一角色重新登录。</p>${footerActions(action('dismiss','取消'),action('logout','退出登录'))}`:
 `<div class="stack"><p>浏览器内角色仅用于体验流程。需要真实身份验证时，请启动本机服务版。</p>${Object.entries(D.roles).map(([r,name],i)=>action('role:'+r,name+'　'+['建任务、送审','审核、导入和回退','仅浏览与导出'][i],'',r===role?'btn primary':'btn')).join('')}</div>`)
}
const operations={
 dismiss:closeModal,guide:briefIntro,glossary,account,refresh:initOps,download:brief,adCsv:exportAds,detail,calc,bid,
 chart:i=>{tabMetric=+i;renderOps()},wordfilter:i=>{wordFilter=+i;renderOps()},
 alert:alertDetail,adSku:id=>{selected=id;closeModal();location.hash='ads';renderOps()},
 role:r=>{if(service)return;role=r;closeModal();renderOps()},
 logout:async()=>{await api('logout',{});location.reload()},
 filter:i=>{qFilter=+i;if(!qFilter)qSku='';renderOps()},
 new:()=>editor(),task:taskInfo,
 saveStock:async id=>{
  if(!calcResult())return;
  const [stock,inbound,lead,buffer]=$$('#calc input').map(i=>+i.value);
  await commit({type:'inventory',sku:id,stock,inbound,lead,buffer,reason:$('#stockReason').value})
 },
 fromAlert:i=>{const a=options()[i];editor({...a,kind:a.type,priority:'P'+a.weight,brief:a.why+'。请复核原始信息后提交处理建议。'})},
 stockTask:id=>{let brief=calcResult();if(brief)editor({sku:id,kind:'stock',title:skuBy(id).name+' · 补货计划',priority:'P0',owner:'库存运营',brief,key:id+'-stock'})},
 adTask:(id,i)=>{const word=skuBy(id).terms[i];editor({sku:id,kind:'ads',title:'复核 '+word,owner:'投放运营',brief:$('#simulation').textContent+' 需核对搜索意图和可用库存。',key:id+'-'+word})},
 start:id=>commit({type:'start',id:+id}),
 submit:id=>commit({type:'submit',id:+id,text:$('#resultText').value}),
 reject:id=>commit({type:'reject',id:+id,text:$('#resultText').value}),
 approve:id=>commit({type:'approve',id:+id,text:$('#resultText').value}),
 bridge:()=>{copySku='PB-01';localDrafts[copySku]=currentCopy().titles[version===1?1:0];location.hash='content'},
 baseCopy:()=>titleInput(skuBy(copySku).title),risk:()=>titleInput('Best Waterproof Travel Organizer with Charger'),
 copyAI:()=>copy(D.prompt(copySku)),
 generate:async()=>{
  const id=copySku,src=$('#titleSource'),input=$('#titleDraft'),before=input.value;
  src.textContent='正在请求本地模型…';
  try{const result=await api('title',{sku:id});if(input.isConnected&&input.value===before){titleInput(result.title);src.textContent='本地生成 · '+result.model}}
  catch(e){src.textContent=e.message}
 },
 sendCopy:async()=>{
  const title=$('#titleDraft').value;
  if(!$('#confirmCopy').checked||D.checks(copySku,title).length)return;
  if(await commit({type:'propose',sku:copySku,text:title,confirmed:true})){qFilter=3;qSku=copySku;location.hash='tasks'}
 },
 current:()=>download('经营日报.csv',D.csv(state.data),'text/csv'),
 log:async()=>download('操作记录.json',JSON.stringify(service&&role==='manager'?await api('events'):state.events,null,2),'application/json'),
 upload:importCSV,applyBatch:()=>commit({type:'import',...pendingCSV}),
 revert:()=>modal('确认回退日报',`<p>将切换至 ${esc(state.previous.batch)}。当前批次将作为下一次回退点，任务和审批记录不删除。</p>${footerActions(action('dismiss','取消'),action('confirmRevert','确认回退','arrow','btn primary'))}`),
 confirmRevert:()=>commit({type:'rollback'}),
 menu:()=>$('#rail').classList.toggle('opened')
};
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-op]');
 if(!b)return;
 const [k,...args]=b.dataset.op.split(':');
 try{await operations[k](...args)}catch(err){failure(err)}
});
document.addEventListener('change',e=>{
 const k=e.target.id,v=e.target.value;
 if(k==='scope')selected=v;
 else if(k==='range')daysRange=+v;
 else if(k==='queueSku')qSku=v;
 else if(k==='copySku')copySku=v;
 else if(k==='confirmCopy'){checkTitle();return}
 else return;
 renderOps()
});
document.addEventListener('input',e=>{
 if(e.target.closest('#calc'))calcResult();
 if(e.target.id==='titleDraft'){localDrafts[copySku]=e.target.value;$('#confirmCopy').checked=false;checkTitle()}
});
document.addEventListener('click',e=>{
 if(e.target.closest('#nav a')||(!e.target.closest('#rail')&&!e.target.closest('.menu')))$('#rail').classList.remove('opened')
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#rail').classList.remove('opened')});
Object.assign(operations,ResearchUI.actions,StudioUI.actions,ImpactUI.actions);
window.addEventListener('hashchange',()=>{if(state)route()});
initOps();
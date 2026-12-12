function adsPage(){
 const data=getRows(),s=D.aggregate(data);
 const list=D.targets(data,selected).filter(t=>!wordFilter||t.level==='复核出价').sort((a,b)=>a.balance-b.balance);
 return pageTitle('广告诊断',action('adCsv','导出词表','save'))+
 `<div class="stack"><div class="statsRow">${summary('广告花费',dollars(s.spend),'按点击归因')}${summary('广告销售额',dollars(s.adSales),s.paid+' 单')}${summary('ACOS',ratio(s.acos),'花费 ÷ 广告销售额')}${summary('TACOS',ratio(s.tacos),'花费 ÷ 全店所选销售额')}${summary('点击后转化率',ratio(s.cvr),num(s.clicks)+' 次点击')}</div>
 ${block('搜索意图分组',list.length?table(['代表词 / 商品','点击','订单','CPC','转化率','ACOS','保本 ACOS','直接贡献','操作'],list.map(t=>[t.word+'<small>'+t.sku+'</small>',num(t.clicks),num(t.orders),dollars(t.cpc),ratio(t.cvr),ratio(t.acos),ratio(t.threshold),cash(t.balance),action('bid:'+t.sku+':'+skuBy(t.sku).terms.indexOf(t.word),t.level,'arrow',t.level==='复核出价'?'text loss':'text')]),'num'):'<p>没有达到复核条件的分组。</p>',seg('wordfilter',['全部分组','仅需复核'],wordFilter))}
 <div class="pair">${block('判断依据','<p>每款商品按两个搜索意图分组。代表词为演练标签，同组数据不等于单个词的真实搜索量。未满 25 次点击先观察，达到样本阈值且广告直接贡献为负时提醒复核。</p>') }
 ${block('调价之前','<p>直接贡献按广告订单扣除单件变动成本与广告费，尚未扣除无法分摊到词组的退款。优先排查低意图流量和库存，再决定是否调整出价。</p>',action('glossary','查看公式','help','text'))}</div></div>`
}
function bid(id,i){
 const t=D.targets(D.period(state.data,id,daysRange),id)[i],p=skuBy(id);
 modal('出价情景测算',`<h2>${t.word}</h2><small>${id}　/　${t.clicks} 次点击　/　${t.orders} 单</small>${kv('单件广告前贡献',dollars(p.price-p.landed-p.fee-p.ship))}${kv('当前平均点击成本',dollars(t.cpc))}${kv('按当前转化率估算的保本 CPC',dollars(t.safe))}
 <label class="range">模拟平均点击成本变化 <b id="pct"></b><input type="range" min="-80" max="50" step="5" value="-20" id="adjust"></label>
 <div class="notice" id="simulation"></div><p>固定点击与转化，估算成本变化影响。调整竞价会改变真实流量，测算结果不等同于盈利预测。</p>${footerActions(action('dismiss','返回'),role==='viewer'?'':action('adTask:'+id+':'+i,'创建投放任务','pen','btn primary'))}`);
 $('#adjust').oninput=()=>{
  let change=+$('#adjust').value,spend=Math.round(t.spend*(1+change/100));
  $('#pct').textContent=change+'%';
  $('#simulation').textContent='假设平均点击成本变化 '+change+'%，预计花费 '+dollars(spend)+'，直接贡献从 '+dollars(t.balance)+' 变为 '+dollars(t.balance+t.spend-spend)+'。'
 };$('#adjust').oninput()
}
function alertDetail(i){
 const a=options()[i],task=state.tasks.find(t=>t.key===a.key&&t.status!=='done');
 let dest=a.type==='stock'?'calc:'+a.sku:a.type==='profit'?'detail:'+a.sku:'bid:'+a.sku+':'+skuBy(a.sku).terms.indexOf(a.word);
 modal('预警明细 · '+a.sku,`<h2>${a.title}</h2><p>${a.why}</p><div class="notice">${a.type==='stock'?'建议先核实在途到货日期、供应商交期及调拨能力。':'检查近期广告成本与转化变化，核对退款和商品费用，不自动调整预算。'}<br>${task?'已关联任务 #'+task.id+' · '+F.statuses[task.status]:'尚未关联处理中任务'}</div>${footerActions(action(dest,'查看测算','chart'),task?action('task:'+task.id,'打开任务','arrow','btn primary'):role==='viewer'?'':action('fromAlert:'+i,'转为任务','pen','btn primary'))}`)
}
function contentPage(){
 const p=skuBy(copySku),ts=state.tasks.filter(t=>t.kind==='copy'&&t.sku===p.id);
 return head('AI 内容审校','按商品事实检查英文标题，保留版本和审核意见。',selectField('copySku',skuList,p.id,'选择文案商品')+'<a class="btn" href="#studio">PB-01 完整上架包</a>')+`<div class="stack"><div class="grid"><div class="stack">
 ${block('标题工作区',`<div class="stack"><textarea id="titleDraft" rows="3" aria-label="标题草稿">${esc(localDrafts[copySku]??p.title)}</textarea>
 <div class="spread"><small id="titleLength"></small><span id="titleSource">${aiEnabled?'本地模型已配置':'预置稿 / 手工编辑'}</span></div>
 <div class="controls">${action('baseCopy','恢复预置稿')}${action('risk','试用风险样例')}${action('copyAI','复制提示词','copy')}${aiEnabled&&role!=='viewer'?action('generate','本地 AI 生成','sparkle','btn primary'):''}</div>
 <div id="copyFlags" aria-live="polite"></div><label class="ack"><input type="checkbox" id="confirmCopy"> 我已核对商品事实、颜色和包装范围</label>
 ${role==='viewer'?'<p>访客可试用检查，不可提交。</p>':action('sendCopy','提交文案审批','pen','btn primary')}</div>`,tag('规则预检'))}
 ${block('审核历史',ts.length?ts.map(t=>`<button data-op="task:${t.id}" class="alertRow"><span><b>#${t.id}　${esc(t.evidence||t.title)}</b><small>${esc(t.note||t.owner)}</small></span>${taskTag(t.status)}</button>`).join(''):'<p>尚无该商品的标题审核记录。</p>')}
 </div><div class="stack">${block('商品事实卡',`<img class="bigimg" alt="商品概念图" src="assets/${p.img}.png"><h3>${p.name}</h3><p>${p.facts}</p><div class="notice">仅售 1 个空包。面料、防水与兼容性未验证。商品为虚拟样品。</div>`,tag(p.id))}${block('模型与审核边界','<p>可复制提示词到自选模型后粘贴结果。可选本机模型需在服务端配置。规则只检查已知风险，最终判断由主管完成。审批不会自动发布。</p>',p.id==='PB-01'?go('listing','查看完整文案'):'')}</div></div></div>`
}
let localDrafts={};
function checkTitle(){
 const t=$('#titleDraft').value,errors=D.checks(copySku,t);
 $('#titleLength').textContent=t.length+' / 120 字符 · 内部规范';
 $('#copyFlags').innerHTML=errors.length?errors.map(x=>'<div class="issue">●　'+x+'</div>').join(''):'<div class="notice">未触发当前规则。请检查与实物的一致性，确认后提交。</div>';
 const btn=$('[data-op="sendCopy"]');if(btn)btn.disabled=!!errors.length||!$('#confirmCopy').checked||role!=='operator';
 if(role==='manager')$('#copyFlags').innerHTML+='<small>请使用运营身份送审，主管通过任务中心审核。</small>'
}
function titleInput(v){localDrafts[copySku]=v;$('#titleDraft').value=v;$('#confirmCopy').checked=false;checkTitle()}
const queueKeys=['','open','active','review','returned','done'];
function queuePage(){
 const stage=Studio.phase(Studio.get(state));
 const tasks=state.tasks.filter(t=>(!qSku||qSku===t.sku)&&(!qFilter||t.status===queueKeys[qFilter]));
 return head('任务与审批','运营提交处理结果，主管复核。审批记录不触发外部操作。',selectField('queueSku',[...allSkus,['调研','调研任务']],qSku,'任务范围')+(role==='viewer'?'':action('new','新建任务','pen','btn primary')))+`<div class="stack">
 ${ImpactUI.inbox()}
 ${['pending','executed','stale','returned'].includes(stage)&&(!qSku||qSku==='PB-01')?'<div class="notice">PB-01 上架包 · '+Studio.labels[stage]+'　<a href="#studio">前往独立审核 →</a></div>':''}
 <div class="statsRow">${queueKeys.slice(1).map((k,i)=>`<button class="summary ${qFilter===i+1?'picked':''}" data-op="filter:${i+1}"><small>${F.statuses[k]}</small><b>${state.tasks.filter(t=>(!qSku||qSku===t.sku)&&t.status===k).length}</b></button>`).join('')}</div>
 ${block('任务清单 · '+tasks.length,tasks.length?table(['编号','任务 / SKU','优先级','跟进人','截止日','状态','详情'],tasks.map(t=>['#'+t.id,`<div class="clip">${esc(t.title)}</div><small>${t.sku} · ${F.kinds[t.kind]}</small>`,tag(t.priority,t.priority==='P0'?'warn':'gray'),esc(t.owner),t.due,taskTag(t.status),action('task:'+t.id,'处理','arrow','text')])):'<p>当前条件下没有任务，切换筛选查看其他状态。</p>',action('filter:0','显示全部','','text'))}
 <div class="notice">点击状态数字筛选。任务可退回并再次提交。当前账户为${D.roles[role]}，跟进人仅用于任务分工。演练流程使用三个角色账户。</div></div>`
}
function editor(cfg={}){

 modal('创建运营任务',`<form id="createForm" class="stack"><label>任务标题<input id="taskTitle" required maxlength="100" value="${esc(cfg.title||'')}"></label>
 <div class="pair"><label>商品${selectField('taskSku',cfg.sku==='调研'?[['调研','调研 · 不分配 SKU']]:skuList,cfg.sku||selected||'PB-01','商品')}</label>
 <label>类型${selectField('kind',Object.entries(F.kinds),cfg.kind||'other','任务类型')}</label>
 <label>跟进人<input id="owner" required maxlength="40" value="${esc(cfg.owner||'运营组')}"></label>
 <label>优先级${selectField('priority',[['P0','P0 · 紧急'],['P1','P1 · 重要'],['P2','P2 · 常规']],cfg.priority||'P1','优先级')}</label></div>
 <label>截止日<input type="date" id="due" value="${D.iso(Date.parse(today())+2*86400000)}" required></label>
 <label>背景与处理要求<textarea rows="4" required id="brief" maxlength="1200">${esc(cfg.brief||'')}</textarea></label>
 <div id="failure" role="alert"></div><button class="btn primary">保存到任务中心</button></form>`);
 if(cfg.key){$('#taskSku').disabled=true;$('#kind').disabled=true}
 $('#createForm').onsubmit=async e=>{
   e.preventDefault();let values={};for(let k of ['owner','priority','due','kind','brief'])values[k]=$('#'+k).value;
   if(await commit({type:'create',...values,title:$('#taskTitle').value,sku:$('#taskSku').value,key:cfg.key||''})){qFilter=0;qSku='';location.hash='tasks';renderOps()}
 }
}
function taskInfo(id){
 const t=state.tasks.find(t=>t.id===+id);
 let controls='';
 if(role==='operator'&&['open','returned'].includes(t.status))controls=action('start:'+id,t.status==='returned'?'重新处理':'开始处理','arrow','btn primary');
 if(role==='operator'&&t.status==='active')controls=`<label>${t.kind==='copy'?'待审英文标题':'处理结果及核对依据'}<textarea id="resultText" rows="3" maxlength="1200">${esc(t.evidence)}</textarea></label>${action('submit:'+id,'提交主管审核','arrow','btn primary')}`;
 if(role==='manager'&&t.status==='review')controls=`<label>审核意见（必填）<textarea id="resultText" rows="2" maxlength="500"></textarea></label><div class="spread">${action('reject:'+id,'退回修改')}${action('approve:'+id,'批准归档','arrow','btn primary')}</div>`;
 const events=state.events.filter(e=>e.id===t.id);
 modal('任务 #'+id+' · '+t.sku,`<div class="stack"><div class="spread"><h2>${esc(t.title)}</h2>${taskTag(t.status)}</div><small>${t.priority}　/　${esc(t.owner)}　/　截止 ${t.due}　/　${esc(t.source)}</small>${t.sku==='调研'&&t.submitBatch?'<small>提交时依据 · '+esc(t.submitBatch)+'</small>':''}
 <div class="notice">${esc(t.brief)}</div>${t.evidence?'<h3>最近提交的内容</h3><p>'+esc(t.evidence)+'</p>':''}${t.note?'<p>最近审核意见　'+esc(t.note)+'</p>':''}
 ${controls||'<small>'+(t.status==='done'?'已归档。未执行任何外部操作。':t.status==='review'?'等待主管审核。':'等待运营处理。')+'</small>'}<div id="failure" role="alert"></div>
 <details><summary>操作记录（${events.length}）</summary>${events.map(e=>`<div class="fact"><b>${F.commands[e.type]}</b>　${esc(e.detail)}<small>${D.roles[e.actor]} · ${new Date(e.at).toLocaleString('zh-CN')}</small></div>`).join('')}</details></div>`)
}
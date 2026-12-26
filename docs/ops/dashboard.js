'use strict';
// 页面共享的选择条件。历史专题保留原始样本，经营模块使用当前日报批次。
const service=document.documentElement.dataset.engine==='service';
const storeKey='packbrief:workspace:2';
const D=Ops, F=Flow, esc=escapeText;
let state, role='operator', aiEnabled=false, daysRange=14, selected='', tabMetric=0, qFilter=0, qSku='', wordFilter=0, copySku='PB-01', pendingCSV, busy=false, volatileMode=false;
// 在每次刷新时从固定产品资料与主管确认的库存快照重建视图。
const defaults=D.catalog.map(p=>({...p}));
const catalog=D.catalog, skuBy=id=>D.item(id);
const dollars=x=>x==null?'—':(x<0?'−':'')+'$'+(Math.abs(x)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const ratio=x=>x==null?'—':(x*100).toFixed(1)+'%';
const action=(key,text,icon='',cls='btn')=>`<button type="button" data-op="${key}" class="${cls}">${ico(icon)}${text}</button>`;
const selectField=(id,items,chosen,label)=>`<select id="${id}" aria-label="${label}">${items.map(([v,t])=>`<option value="${esc(v)}" ${v==chosen?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
const skuList=catalog.map(p=>[p.id,p.id+' · '+p.name]);
const allSkus=[['','全部商品'],...skuList];
const skuSelect=(key,value)=>selectField(key,allSkus,value,'商品范围');
const getRows=(skip=0)=>D.period(state.data,selected,daysRange,skip);
const spanOf=r=>r.length?r[0][0]+' — '+r.at(-1)[0]:'无数据';
const hasPrior=()=>new Set(getRows(daysRange).map(r=>r[0])).size===daysRange;
const opsFilters=()=>skuSelect('scope',selected)+selectField('range',[7,14,28].filter(n=>n*3<=state.data.length).map(n=>[n,'近 '+n+' 天']),daysRange,'日报范围');
const seg=(key,items,sel)=>`<div class="tabs">${items.map((s,i)=>action(key+':'+i,s,'',sel===i?'on':'')).join('')}</div>`;
const block=(title,body,link='')=>`<section class="card"><div class="spread sectionhead"><h2>${title}</h2>${link}</div>${body}</section>`;
const summary=(label,value,sub='')=>`<div class="summary"><small>${label}</small><b>${value}</b><small>${sub}</small></div>`;
const kv=(k,v)=>`<div class="spread detail"><span>${k}</span><strong>${v}</strong></div>`;
const cash=x=>`<b class="${x<0?'loss':'earn'}">${dollars(x)}</b>`;
const productLink=p=>`<button class="skuLink" data-op="detail:${p.id}"><img src="assets/${p.img}.png" alt=""><span>${p.name}<small>${p.id}　${p.color}</small></span></button>`;
const options=()=>D.alerts(state.data,selected,daysRange);
const taskTag=s=>tag(F.statuses[s],s==='review'?'amber':s==='returned'?'warn':s==='done'?'':'gray');
const today=()=>D.iso(Date.now()+8*3600000);
const badge=s=>`<span class="badge">${s}</span>`;
const closeModal=()=>$('#dialog').close();
const footerActions=(left,right)=>`<div class="spread actions">${left}${right}</div>`;
const pageTitle=(t,extra='')=>head(t,spanOf(getRows())+'　 /　 '+esc(state.batch)+'　 /　 USD',opsFilters()+extra);
const briefIntro=()=>modal('从经营数据到审核归档',steps([
 ['查看经营总览','切换商品与周期。双层款利润为负时，点击商品名查看费用拆解，检查广告直接贡献。'],
 ['创建一项任务','在库存页打开迷你款补货测算，调整交期，提交为任务。运营开始处理并填写结果。'],
 ['审核与留痕','点击右上角身份切换至主管。批准或退回后，打开数据中心查看变更记录。服务版需使用不同密码。'],
 ['试一次批次回退','主管下载演练批次，上传预览并核对差额，确认后查看首页，再从数据中心撤回该批次。'],
 ['查看市场洞察','按搜索词核对投放，查看独立商品清单、竞品快照与评论原文。'],
 ['使用上架工作台','查看 PB-01 证据、英文稿和场景副图。由运营送审，主管逐项复核。'],
 ['确认上线与复盘','回执和页面生效分开登记。检查咨询率、同期促销和售后工单，再由主管复核建议。'],
 ['核验 AI 内容','内容审校可核对三款英文标题。单品专题保留 PB-01 原始调研和视觉迭代，不跟随日报切换。']
])+action('dismiss','进入工作台','arrow','btn primary'),false);
function renderFrame(){
 $('#user').innerHTML=`<span class="avatar">${D.roles[role][0]}</span>${D.roles[role]} ${ico('next')}`;
 $('#engine').textContent=service?'本机服务 · SQLite':volatileMode?'临时会话':'本地演示';
 $('#source').textContent=state.batch==='预置演练'?'模拟数据':'导入批次';
 $('#nav').innerHTML=pages.map(([id,title,icon],i)=>{
  let sub=({0:'店铺经营',4:'协作与数据',9:'单品专题　/　PB-01'})[i];
  let mark=id==='studio'&&['pending','executed','stale','returned'].includes(Studio.phase(Studio.get(state)))?badge(1):id==='tasks'?badge(state.tasks.filter(t=>t.status!=='done').length):'';
  return (sub?'<small>'+sub+'</small>':'')+`<a href="#${id}" class="${page===id?'active':''}" ${page===id?'aria-current="page"':''}>${ico(icon)}${title}${mark}</a>`
 }).join('');
 $('#version').textContent='US　/　批次版本 '+state.rev;
 const archive=pages.findIndex(p=>p[0]===page)>=9;
 $('#scopeInfo').hidden=!archive;
 if(archive)$('#source').textContent='专题样本';
 const retail=page==='impact'&&ImpactUI.isRetail();
 $('.store .us').textContent=retail?'GB':'US';
 $('.store b').textContent=retail?'UCI Online Retail':'Amazon 美国站';
 $('.store small').textContent=retail?'独立历史样本':'旅行配件旗舰店';
 if(retail)$('#version').textContent='GBP　/　2010–2011';
 $('#rail').classList.remove('opened');
}
function renderOps(){
 if(!state)return;
 catalog.forEach((p,i)=>Object.assign(p,defaults[i],state.inventory?.[p.id]||{}));
 if(daysRange*3>state.data.length)daysRange=14;
 renderFrame();
 const screens={impact:ImpactUI.page,studio:StudioUI.page,research:ResearchUI.page,home:dashboard,goods:stockPage,ads:adsPage,content:contentPage,tasks:queuePage,imports:importPage};
 if(screens[page]){
  main.innerHTML=screens[page]();
  if(page==='home')chart();
  if(page==='content')checkTitle()
 }else{
  legacyRender();
  if(page==='listing'){
   const controls=main.querySelector('.title .controls');
   if(role!=='viewer')controls.insertAdjacentHTML('beforeend',action('bridge','转入审校','arrow','btn primary'))
  }
 }
}
const moneyMetrics=[
 ['net','净销售额','bag',dollars],['profit','贡献利润','chart',dollars],['orders','总订单','book',num],['spend','广告花费','target',dollars],['acos','广告销售成本比','cursor',ratio]
];
function dashboard(){
 const r=getRows(),s=D.aggregate(r),prev=D.aggregate(getRows(daysRange)),prior=hasPrior();
 const ads=options(),metrics=moneyMetrics.map(([k,title,ic,format],i)=>{
  const d=k==='acos'?(prev[k]!=null&&s[k]!=null?(s[k]-prev[k])*100:null):prev[k]?(s[k]-prev[k])*100/Math.abs(prev[k]):null;
  const trend=!prior||d===null?'无完整基期':(d>0?'↑ ':d<0?'↓ ':'')+Math.abs(d).toFixed(1)+(k==='acos'?' pp':'%');
  const bad=i===4?d>0:i===3?false:d<0;
  return `<button class="card stat" data-op="chart:${i}"><div class="spread"><span>${title}</span>${ico(ic)}</div><strong>${format(s[k])}</strong><small><b class="${bad?'loss':i===3||!prior||d===null?'muted':'earn'}">${trend}</b>　${prior&&d!==null?'较前 '+daysRange+' 天':''}</small></button>`
 }).join('');
 return pageTitle('经营总览','<a class="btn" href="showcase/index.html">运营作品集 · Excel 报表</a><a class="btn" href="#studio">上架工作台</a>'+action('download','导出经营简报','save','btn primary'))+`<div class="stack">
 <div class="statsRow">${metrics}</div>
 <div class="ip-route"><a href="#research"><b>01　看查询</b><small>哪些花费值得排查？</small></a><a href="#studio"><b>02　审文案</b><small>配件是否随包附送？</small></a><a href="#impact"><b>03　做复盘</b><small>咨询减少能归因吗？</small></a><a href="#retail"><b>04　核数据</b><small>54 万行真实交易验证</small></a></div>
 ${ImpactUI.inbox()}<div class="dashgrid">
 <section class="card opchart"><div class="spread sectionhead"><h2>经营趋势</h2>${seg('chart',['销售','利润','订单','花费','ACOS'],tabMetric)}</div>
 <div class="legend"><span>${moneyMetrics[tabMetric][1]}${tabMetric<2||tabMetric===3?'（美元）':''}</span>${prior?'<span>上一周期</span>':''}</div><div id="opPlot" class="plot"></div>
 <div class="spread chartfoot"><span>贡献率 <strong>${ratio(s.margin)}</strong></span><span>广告回报 <strong>${s.roas===null?'—':s.roas.toFixed(2)+'×'}</strong></span>${action('glossary','指标口径','help','text')}</div></section>
 ${block('需要关注 '+badge(ads.length),ads.length?ads.map((a,i)=>`<button class="alertRow" data-op="alert:${i}"><i class="risk risk${a.weight}">${ico(a.type==='stock'?'bag':a.type==='profit'?'chart':'target')}</i><span><b>${a.title}</b><small>${a.why}</small></span>${ico('next')}</button>`).join(''):'<p>当前筛选下未触发阈值，仍需根据样本量检查转化与成本。</p>',go('tasks','任务中心'))}</div>
 ${block('商品经营明细',skuTable(r),go('goods','商品与库存'))}
 <div class="pair">${block('利润拆解',bridge(s),action('glossary','查看口径','help','text'))}${block('订单来源',ordersChart(s),go('ads','广告诊断'))}</div></div>`
}
function chart(){
 const el=$('#opPlot');if(!el)return;
 const [key,label,,fmt]=moneyMetrics[tabMetric];
 const serie=r=>[...new Set(r.map(a=>a[0]))].map(date=>[date,D.aggregate(r.filter(a=>a[0]===date))[key]]);
 const a=serie(getRows()),b=hasPrior()?serie(getRows(daysRange)):[];
 const vals=[...a,...b].map(r=>r[1]).filter(v=>v!=null);
 const vmin=Math.min(...vals,0),vmax=Math.max(0,...vals);
 const step=(vmax-vmin||1)/4;
 const unit=10**Math.floor(Math.log10(step)),tick=Math.ceil(step/unit)*unit;
 const lo=Math.floor(vmin/tick)*tick,hi=Math.ceil(vmax/tick)*tick||(!vmin?tick*4:0);
 const w=el.clientWidth,h=el.clientHeight;
 const ylabel=v=>key==='acos'?ratio(v):key==='orders'?+v.toFixed(2):Number((v/100).toFixed(2));
 const l=15+Math.max(...[hi,lo].map(v=>String(ylabel(v)).length))*7;
 const x=i=>l+(w-l-17)*i/(a.length-1),y=v=>h-28-(h-42)*(v-lo)/(hi-lo);
 let grid='';
 for(let j=0;j<=Math.round((hi-lo)/tick);j++){
   let v=lo+j*tick;
   grid+=`<text text-anchor="end" x="${l-11}" y="${y(v)+4}">${ylabel(v)}</text><path stroke="#dce6e2" stroke-dasharray="${v===0?'0':'3 4'}" d="M${l} ${y(v)} H${w-15}"/>`
 }
 function line(data,prior){
  if(!data.length)return '';
  const pts=data.map((r,i)=>[x(i),y(r[1])]);
  const valid=data.every(d=>d[1]!=null),color=prior?'#d29457':'#087e62';
  let d=valid?smooth(pts):pts.map((p,i)=>i&&data[i][1]!=null&&data[i-1][1]!=null?smooth([pts[i-1],p]):'').join(' ');
  return (!prior&&valid?`<path d="${d} V${y(0)}H${l}Z" fill="url(#opFade)"/>`:'')+`<path d="${d}" stroke="${color}" fill="none" stroke-width="${prior?2:3}" stroke-dasharray="${prior?'5 5':'0'}"/>`+pts.map(([x,y],i)=>data[i][1]==null?'':`<circle cx="${x}" cy="${y}" r="${prior?2:3.3}" fill="white" stroke="${color}" stroke-width="2"/>`).join('')
 }
 const interval=Math.ceil(a.length/Math.max(2,Math.floor((w-l)/45)));
 el.innerHTML=`<svg role="img" aria-label="${label}逐日趋势" style="font-size:11px;fill:#647870"><defs><linearGradient id="opFade" x2="0" y2="1"><stop stop-color="#39bb8e" stop-opacity=".24"/><stop offset="1" stop-color="#39bb8e" stop-opacity=".02"/></linearGradient></defs>${grid}${line(b,true)}${line(a,false)}${a.map(([date],i)=>i%interval?'':`<text x="${x(i)}" y="${h-5}" text-anchor="middle">${date.slice(5).replace('-','/')}</text>`).join('')}</svg><div class="tip" hidden></div>`;
 el.onpointermove=e=>{
   const i=Math.min(a.length-1,Math.max(0,Math.round((e.clientX-el.getBoundingClientRect().left-l)/(x(1)-l))));
   const tip=el.lastElementChild;
   tip.innerHTML=label+'<br>'+[a[i],b[i]].filter(Boolean).map(([date,v])=>date+'　'+fmt(v)).join('<br>');
   tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(i)+6))+'px'
 };el.onpointerleave=()=>el.lastElementChild.hidden=true
}
window.addEventListener('resize',chart);
function bridge(s){
 const fields=[['商品销售额',s.gross],['扣除退款',-s.refunded],['商品、佣金及配送成本',-s.cost],['广告支出',-s.spend]];
 return fields.map(([l,x])=>kv(l,dollars(x))).join('')+kv('贡献利润',cash(s.profit))
}
function ordersChart(s){
 let mix=s.orders?s.paid/s.orders*100:0;
 return `<div class="ringWrap"><div class="ring" style="--share:${mix}%"><div><b>${num(s.orders)}</b><small>订单总量</small></div></div><div>${kv('<span class="key">广告订单</span>',num(s.paid))}${kv('<span class="key orange">自然订单</span>',num(s.organic))}${kv('退款单量',num(s.refunds))}${kv('退款率',ratio(s.orders?s.refunds/s.orders:null))}</div></div>`
}
const scoped=()=>catalog.filter(p=>!selected||selected===p.id);
function skuTable(data){
 const cards=scoped().map(p=>{
  const s=D.aggregate(data.filter(r=>r[1]===p.id)),inv=D.inventory(state.data,p);
  return `<div class="productLine"><div class="spread">${productLink(p)}${action('detail:'+p.id,'分析','arrow','text')}</div>
  <div class="phonevalues"><div><small>净销售额</small>${dollars(s.net)}</div><div><small>贡献利润</small>${cash(s.profit)}</div><div><small>订单</small>${num(s.orders)}</div><div><small>广告费</small>${dollars(s.spend)}</div><div><small>ACOS</small>${ratio(s.acos)}</div><div><small>库存覆盖</small>${inv.days==null?'—':inv.days.toFixed(1)+' 天'}</div></div></div>`
 }).join('');
 return '<div class="phonegoods">'+cards+'</div>'+table(['商品 / SKU','订单','净销售额','广告费','ACOS','贡献利润','贡献率','库存覆盖','操作'],scoped().map(p=>{
  const s=D.aggregate(data.filter(r=>r[1]===p.id)),inv=D.inventory(state.data,p);
  return [productLink(p),num(s.orders),dollars(s.net),dollars(s.spend),ratio(s.acos),cash(s.profit),ratio(s.margin),inv.days==null?'—':tag(inv.days.toFixed(1)+' 天',inv.urgent?'warn':inv.buy?'amber':''),action('detail:'+p.id,'分析','arrow','text')]
 }),'num goods')
}
function detail(id){
 const p=skuBy(id),data=D.period(state.data,id,daysRange),s=D.aggregate(data),inv=D.inventory(state.data,p);
 modal(p.name+' · '+id,`<div class="pair"><div class="stack"><img class="bigimg" src="assets/${p.img}.png" alt="概念样品"><div class="notice">${esc(p.facts)}<br>虚拟样品，配件不含在内。</div></div><div><small>${spanOf(data)}</small>${bridge(s)}${kv('当前库存',p.stock+' 件')}${kv('预计库存覆盖',inv.days===null?'暂无销量':inv.days.toFixed(1)+' 天')}</div></div>${footerActions(action('calc:'+id,'补货测算','bag'),action('adSku:'+id,'分析广告','target','btn primary'))}`,true)
}
function stockPage(){
 return pageTitle('商品与库存')+`<div class="stack"><div class="notice">补货基于当前库存与日报末日往前 14 天的销量。销售周期筛选不改变补货基线。主管可在补货测算中更新库存，销售成本沿用案例假设。</div>
 <div class="stockGrid">${scoped().map(p=>{
 const inv=D.inventory(state.data,p);
 return `<article class="card"><div class="productHero"><img src="assets/${p.img}.png" alt="${p.name} 概念图">${tag(inv.urgent?'即将断货':inv.buy?'需要补货':inv.days==null?'缺少销量':'覆盖充足',inv.urgent?'warn':inv.buy?'amber':'')}</div>
 <div class="spread"><h2>${p.name}</h2><b>${dollars(p.price)}</b></div><small>${p.id}　/　${p.color}　/　概念样品</small>
 ${kv('现货 / 在途',p.stock+' / '+p.inbound+' 件')}${kv('日均订单',inv.velocity.toFixed(1))}${kv('覆盖 / 交期',(inv.days==null?'—':inv.days.toFixed(1))+' / '+p.lead+' 天')}${kv('建议补货',inv.buy+' 件')}${footerActions(action('detail:'+p.id,'查看费用','chart','text'),action('calc:'+p.id,'补货测算','bag'))}</article>`}).join('')}</div>
 ${block('单件成本 · USD',table(['商品','零售价','到岸成本','平台佣金','配送费','广告前贡献','盈亏平衡 ACOS'],scoped().map(p=>{
 let v=p.price-p.landed-p.fee-p.ship;
 return [p.id,...[p.price,p.landed,p.fee,p.ship,v].map(dollars),ratio(v/p.price)]
 }),'num'),action('glossary','口径说明','help','text'))}</div>`
}
function calc(id){
 const p=skuBy(id);
 modal('补货测算 · '+p.name,`<div id="calc" data-sku="${id}" class="pair">${[['可用现货（件）',p.stock],['预计按期到货（件）',p.inbound],['交货周期（天）',p.lead],['安全库存（天）',p.buffer]].map(([l,v])=>`<label>${l}<input type="number" min="0" value="${v}"></label>`).join('')}</div><div class="notice" id="result" aria-live="polite"></div>${role==='manager'?`<details class="stockAdmin"><summary>主管操作 · 更新库存快照</summary><label>更新原因<input id="stockReason" maxlength="200" placeholder="例：盘点确认入库 180 件"></label><p>将保存上方四个参数并重算全店预警。不会写入真实仓库，不随日报回退。</p>${action('saveStock:'+id,'确认保存库存','save')}</details>`:''}<div role="alert" id="failure"></div>${footerActions(action('calc:'+id,'还原假设'),role==='viewer'?'':action('stockTask:'+id,'创建补货任务','pen','btn primary'))}`);
 calcResult()
}
function calcResult(){
 const p=skuBy($('#calc').dataset.sku),v=$$('#calc input').map(x=>x.value),el=$('#result');
 if(v.some((x,i)=>!/^\d{1,6}$/.test(x)||i>1&&+x>365)){el.textContent='数量需为非负整数，天数范围为 0 至 365。';return null}
 const inv=D.inventory(state.data,p,...v.map(Number));
 el.textContent=`日均 ${inv.velocity.toFixed(2)} 单，现货覆盖 ${inv.days==null?'暂无数据':inv.days.toFixed(1)+' 天'}。目标库存 ${inv.target} 件，扣除现货 ${v[0]} 件与预计到货 ${v[1]} 件，建议补 ${inv.buy} 件，预计到岸成本 ${dollars(inv.amount)}。交期 ${v[2]} 天，安全期 ${v[3]} 天。${inv.urgent?'常规补货前可能缺货，请先确认加急或调拨。':''}主管确认更新前不调整库存。`;return el.textContent
}
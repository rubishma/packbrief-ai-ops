'use strict';
const ImpactUI=(()=>{
 const I=Impact;
 let tab=0,key='DEMO',metric='cvr',pending,toolsPending,pair,market=0;
 const tabs=['效果对比','发布与跟进','A/B 实验','AI 工具评测','公开交易验证'];
 const active=()=>I.batch(state,key),oper=()=>role==='operator',mgr=()=>role==='manager';
 const primary=(k,s,i='')=>action(k,s,i,'btn primary'),link=(k,s)=>action(k,s,'','text');
 const pct=x=>x==null?'—':(100*x).toFixed(2)+'%';
 const diff=x=>x==null?'—':(x>0?'+':'')+(100*x).toFixed(2)+' 个百分点';
 const small=x=>'<small>'+esc(x)+'</small>';
 const box=(title,s,wide=false)=>modal(title,'<div class="stack ip">'+s+'<div role="alert" id="failure"></div></div>',wide);
 const v=k=>$('#'+k).value,check=k=>$('#'+k).checked;
 const note=()=>'<label>判断依据与下一步<textarea id="ipNote" maxlength="240" rows="3"></textarea></label>';
 const record=(type,props)=>commit({type,key,...props});
 const json=(name,obj)=>download(name+'.json',JSON.stringify(obj,null,2),'application/json');
 const pairGrid=(a,b)=>'<div class="ip-pair">'+a+b+'</div>';
 const stats=(...items)=>'<div class="ip-stats">'+items.join('')+'</div>';
 const gap=(a,b)=>a==null||b==null?null:b-a;
 const values={rate:'配件误解咨询率',ctr:'广告点击率',cvr:'会话转化率',acos:'广告销售成本比',returnRate:'配件原因退货占比'};
 const forms={rate:'配件咨询去重订单 / 观察完整的送达订单',ctr:'点击 / 广告曝光',cvr:'订单 / 会话',acos:'花费 / 广告归因销售',returnRate:'配件原因退货订单 / 全部退货订单'};
 const fmt=(s,k)=>({rate:s.count+' / '+s.n,ctr:s.clicks+' / '+s.impressions,cvr:s.total+' / '+s.sessions,acos:dollars(s.spend)+' / '+dollars(s.adSales),returnRate:s.returned+' / '+s.returns})[k];
 const versions=()=>[['DEMO','演练 · 配件说明改版'],...Studio.get(state).versions.filter(x=>x.receipt).reverse().map(x=>['R'+x.id,'R'+x.id+' · '+x.receipt.ref])];
 function openVersion(){
   const first=versions()[1];
   key=first?.[0]||'DEMO';tab=1;location.hash='impact';renderOps()
 }
 function page(){
   if(!versions().some(x=>x[0]===key))key='DEMO';
   const b=active(),{r,p,record:t}=b;
   const source=tab===4?'UCI 公开数据':tab===3?'工具对照':tab===2?'实验测算':t.packet?'导入批次':'模拟数据';
   $('#source').textContent=source;
   const buttons=tab<2?selectField('ipVersion',versions(),key,'上架版本')+
     (r.visible?action('ipLoad','数据包','book'):'')+(p?primary('ipBrief','运营周报','save'):''):'';
   return head('上线复盘',tab===4?'英国网店历史交易　/　GBP　/　独立验证区':tab===2?'随机分流　/　独立访客　/　双侧 95% 区间':tab===3?'同题双稿　/　质量先于耗时　/　仅使用脱敏输出':'PB-01　/　美国站 · 太平洋时间　/　'+(p?'截至 '+p.asOf:'待接收数据'),buttons)+
   `<div class="stack ip"><div class="ip-nav spread">${seg('ipTab',tabs,tab)}${tab<2?tag(r.frozen?'原版已失效':!r.visible?'待核验':t.packet?'修订 v'+t.rev:'独立演练',r.frozen||!r.visible?'warn':'gray'):''}</div>
   ${[compare,tracking,trial,tools,retail][tab](b)}</div>`
 }
 const go=n=>{
    tab=+n;
    if(tab===4&&location.hash!=='#retail')history.replaceState(null,'','#retail');
    if(tab!==4&&location.hash==='#retail')history.replaceState(null,'','#impact');
    renderOps()
 };
 function chart(b){
  const rows=b.info.periods;
  const daily=rows.map(({days})=>days.map(d=>{
    const count=b.p.orders.filter(o=>o.date===d.date).length;
    return {...d,value:metric==='cvr'?d.sessions?count/d.sessions:null:metric==='ctr'?d.impressions?d.clicks/d.impressions:null:d.sessions}
  }));
  const max=Math.max(0.0001,...daily.flat().map(x=>x.value||0))*1.15;
  const f=x=>metric==='sessions'?Math.round(x):pct(x);
  const xx=i=>64+i*88,yy=n=>160-136*n/max;
  const plot=daily.map((ds,j)=>ds.map((d,i)=>{
   if(d.value==null)return '';
   const idx=(Date.parse(d.date)-Date.parse(rows[j].from))/86400000,x=xx(idx),y=yy(d.value),color=j?'#077b58':'#9cadb0';
   const prior=ds[i-1];return (prior&&prior.value!=null&&I.add(prior.date,1)===d.date?`<line x1="${x-88}" y1="${yy(prior.value)}" x2="${x}" y2="${y}" stroke="${color}" stroke-width="3" />`:'')+
    `<circle cx="${x}" cy="${y}" r="5" fill="${color}" stroke="white" stroke-width="2"><title>${d.date} · ${f(d.value)}</title></circle>`
  }).join('')).join('');
  const control=selectField('ipMetric',[['cvr','会话转化率'],['ctr','广告点击率'],['sessions','会话数']],metric,'图表指标');
  return block('逐日走势',`<div class="ip-legend"><span>改版前 · ${rows[0].from.slice(5)} 至 ${rows[0].to.slice(5)}</span><span>改版后 · ${rows[1].from.slice(5)} 至 ${rows[1].to.slice(5)}</span></div>
   <svg viewBox="0 0 620 192" class="ip-chart" role="img" aria-label="前后各七天，按窗口内相对日展示">
   ${[0,1,2,3].map(j=>`<text x="1" y="${yy(max*j/3)+4}">${f(max*j/3)}</text><path stroke="#dce7e2" d="M58 ${yy(max*j/3)}h548"/>`).join('')}
   ${plot}${Array.from({length:7},(_,i)=>`<text text-anchor="middle" x="${xx(i)}" y="184">D${i+1}</text>`).join('')}</svg>
   <small>两段完整周按相对日排列，非同一天。缺失数据不连线。</small>`,control)
 }
 function compare(b){
   const {info:h,r,p}=b;
   if(!p)return block('等待可用报表',r.visible?'<p>请按本版窗口准备数据。发票、售后和日报使用相同批次，未来日期不能导入。</p>'+windows(r):'<p>提交和收到回执都不能证明页面已生效。请先登记核验结果。</p>',action('ipTab:1','查看发布记录'));
   const [a,z]=h.periods;
   const card=(k,title)=>summary(title,pct(z[k]),'改版前 '+pct(a[k]));
   const warnings=h.blocks.concat(h.risks);
   const rows=Object.entries(values).map(([k,name])=>[name,forms[k],pct(a[k])+'<br>'+small(fmt(a,k)),pct(z[k])+'<br>'+small(fmt(z,k)),diff(h.blocks.length?null:gap(a[k],z[k]))]);
   return `<div class="ip-hero"><div><small>主要指标　/　配件误解咨询率</small><div class="ip-big">${pct(a.rate)} <span>→</span> ${pct(z.rate)}</div>
   <div>${a.count} / ${a.n} 单　→　${z.count} / ${z.n} 单　 ·　${diff(h.delta)}</div></div>
   <div><b>${h.status}</b><p>${h.advice}。${h.risks.length?'不能把变化全部归给文案。':'前后对比不能证明因果。'}</p></div></div>`+
    stats(card('ctr','广告点击率'),card('cvr','会话转化率'),card('acos','广告销售成本比'),card('returnRate','配件退货占比'))+
    '<div class="ip-main">'+chart(b)+block('先排除干扰',kv('最低售价',dollars(a.price)+' → '+dollars(z.price))+kv('广泛投放日均占比',pct(a.broad==null?null:a.broad/100)+' → '+pct(z.broad==null?null:z.broad/100))+
     (warnings.length?'<div class="ip-flags">'+warnings.map(x=>tag(esc(x),'amber')).join('')+'</div>':'<p>未触发预设条件，仍需排查其他变化。</p>')+
     '<div class="controls">'+action('ipTab:1','跟进与复查','arrow')+link('ipEvents','核对售后')+'</div>',link('ipDaily','逐日核对'))+'</div>'+
    block('指标与分母',table(['指标','计算方法','改版前','改版后','差异'],rows)+'<p>按下单日分组。送达日算第 1 天，统计连续 7 天的记录，第 8 天起纳入完整样本。未成熟或缺少订单关联时不比较咨询率。各期广告独立等待 7 天归因。分母为零以横线显示。</p>',action('ipEvents','订单与工单','book'))
 }
 function windows(r){
   return I.ranges(r).map(([a,b],i)=>kv(i?'改版后':'改版前',a+' 至 '+b)).join('')
 }
 function tracking(b){
   const {r,p,record:t,info:h}=b,rows=t.reviews||[],last=rows.at(-1);
   const waiting=last&&!last.decision;
   const next=r.frozen?'':!r.visible?oper()?primary('ipVerify','核验页面'):action('account','运营核验'):!p?action('ipLoad','准备数据'):waiting?mgr()?primary('ipDecide','主管审核'):action('account','等待主管审核'):oper()?primary('ipPropose','提交复盘建议'):action('account','切换运营');
   return pairGrid(block('上线证据 · '+r.key,kv('站点 / SKU','US · PB-01')+kv('运营提交审核',r.submitted.replace('T',' '))+kv('模拟执行回执',r.accepted.replace('T',' '))+kv('回执编号',esc(r.ref))+kv('确认页面可见',r.visible?.replace('T',' ')||'尚未确认')+kv('ASIN / 截图代号',r.visible?esc(r.asin+' · '+r.proof):'待登记')+
    '<p>所有回执由人工登记。内置 DEMO 演练独立于工作台 R 版本。</p>','<a href="#studio">上架工作台 →</a>'),
    block('复盘窗口',(r.visible?windows(r):'<p>收到回执不等于顾客已看到新版。运营确认后才划分统计窗口。</p>')+
     (h?'<p>'+esc(h.status+' · '+h.advice)+'</p>':'')+'<div class="notice">排除送审当日、过渡期及首次确认当日。使用两段各 7 天的完整数据。未获取真实平台回执。</div>'))+
   block('处置记录 · '+rows.length,(r.frozen?'<p>当前上架版本已失效，仅供追溯。</p>':'')+(rows.length?rows.slice().reverse().map(x=>`<section class="ip-entry"><div class="spread"><b>${x.plan} ${x.target?'R'+x.target:''}</b>${tag(x.decision?.action||'待审核',x.decision?.action==='通过'?'':'amber')}</div>
    <p>${esc(x.note)}</p><small>${esc(x.owner)}　/　复查 ${x.due}　/　批次 ${x.batch} · ${x.evidence.asOf}　/　${x.evidence.status} · ${diff(x.evidence.delta)}</small>
    ${x.decision?'<p>处理意见　'+esc(x.decision.note)+'</p>':''}</section>`).join(''):'<p>请运营登记处理动作、负责人和复查日，再由主管审核。复盘审批不会自动替换线上页面。</p>'),next)+
    (h?block('本批次售后线索',eventsSummary(h),action('ipEvents','原始引用')):'')
 }
 function eventsSummary(h){
   return table(['观察窗口','原始咨询记录','去重订单','配件退货 / 退货订单','有效送达 / 总单'],h.periods.map(x=>[x.label,x.related.length,x.count,x.returned+' / '+x.returns,x.n+' / '+x.total]))+
    '<p>同一订单重复咨询只计一单。未关联记录 '+h.detached.length+' 条，需先补充订单映射。</p>'
 }
 function evidence(daily){
   const {info:h,p}=active();
   if(daily)return box('逐日明细 · 支出以美元展示',table(['行','日期','曝光 / 点击','订单 / 会话','广告费 / 归因销售','售价','促销','期末库存','广泛占比'],p.days.map((d,i)=>[i+1,d.date,d.impressions+' / '+d.clicks,p.orders.filter(o=>o.date===d.date).length+' / '+d.sessions,dollars(d.spend)+' / '+dollars(d.adSales),dollars(d.price),d.promo?'有':'无',d.stock,d.broadPct+'%'])),true);
   box('售后核查 · 按订单与原因去重',eventsSummary(h)+table(['行','工单','去重订单号','日期','分类','原因','纳入窗口'],p.tickets.map((t,i)=>[i+1,esc(t.ref),esc(t.oid||'未关联'),t.date,t.kind,t.reason,h.periods.find(z=>z.events.includes(t))?.label||'未纳入']))+action('ipRaw','导出原始批次'),true)
 }
 function propose(){
   const b=active(),options=Studio.get(state).versions.filter(v=>I.canReturn(state,key,v.id)).map(v=>[v.id,'R'+v.id]);
   box('提交复盘建议',`<div class="notice">${b.info.status} · ${b.info.advice}。回退申请须指明仍有效的历史核准版本。批准仅表示同意建议。</div>
   <label>处理动作${selectField('ipPlan',I.plans.map(x=>[x,x]),'继续观察','处理动作')}</label>
   <label>回退目标（仅回退时使用）${selectField('ipTarget',[['','未指定'],...options],'','回退目标')}</label>
   <div class="pair"><label>跟进人<input id="ipOwner" maxlength="36" value="内容运营"></label><label>复查日<input type="date" id="ipDue" value="${I.add(today(),7)}"></label></div>${note()}${primary('ipSend','送主管审核')}`)
 }
 function verify(){
   box('登记实际看到的页面版本',`<p>仅作模拟演练。使用美国太平洋时间，不能早于回执或晚于此刻。只登记脱敏截图代号。</p>
    <label>ASIN<input id="ipAsin" maxlength="10" placeholder="10 位大写字母或数字"></label>
    <label>首次确认可见时间<input type="datetime-local" id="ipDate" value="${I.localTime(new Date())}"></label>
    <label>截图代号<input id="ipProof" placeholder="CAP-01"></label>
    <label><input type="checkbox" id="ipMatch"> 已核对正确商品、版本、配件说明与场景图</label>${primary('ipSaveVerify','确认并锁定生效时间')}`)
 }

 function trial(){
   return pairGrid(block('单变量访客实验',`<p>示例比较两种准确的配件说明位置。每名独立访客仅分入一组，目标为 1:1。此表只做独立随机实验的统计复核。</p>
    <label>实验代号<input id="ixRef" value="SIM-AB-01" maxlength="60"></label>
    <div class="pair">${[['a','A 访客',5000],['b','B 访客',5000],['x','A 转化人数',300],['y','B 转化人数',320]].map(([k,t,n])=>`<label>${t}<input id="ix${k}" type="number" value="${n}"></label>`).join('')}</div>
    <label>事先确定的每组最低样本量<input type="number" value="4000" id="ixgoal"></label>
    <label><input id="ixRandom" type="checkbox"> 已确认随机分流及分组记录</label>
    <label><input id="ixSingle" type="checkbox"> 访客不重复跨组，仅改变一个变量</label>
    <div class="controls">${primary('ipCompute','重新计算')}${oper()?action('ipTrialSave','记录输入与结果'):''}</div>`),
    block('如何解读',`<div id="ixResult">${result(I.experiment({a:5000,b:5000,x:300,y:320,goal:4000}))}</div>
    <p>差异按 B − A 展示。使用两独立比例的 Newcombe 区间（Wilson 法），双侧 95%。先检查最低样本量与 1:1 分流偏差，区间跨零时不选优。</p><p>默认数字是算例。不能把普通前后对比填入本表，也不能通过频繁查看结果提前结束实验。</p>`))+
    block('实验记录',state.trials?.length?table(['代号','A','B','每组最低样本','判断'],state.trials.map(x=>[esc(x.ref),x.x+' / '+x.a,x.y+' / '+x.b,x.goal,x.result])):'<p>尚未登记实验。由运营保存，保留输入和当时的判断。</p>')
 }
 function trialData(){
   const n=k=>$('#ix'+k).valueAsNumber;
   return {a:n('a'),b:n('b'),x:n('x'),y:n('y'),goal:n('goal'),random:check('ixRandom'),isolated:check('ixSingle'),ref:v('ixRef')}
 }
 function result(t){
   return kv('A / B 转化率',pct(t.p)+' / '+pct(t.q))+kv('绝对差异',diff(t.d))+kv('差异区间',pct(t.low)+' 至 '+pct(t.high))+
    '<div class="notice"><b>'+t.result+'</b><br>'+t.reasons.join('、')+'</div>'
 }
 function tools(){
   const run=state.benchmark,n=run?.votes.length||0,m=run&&I.toolsSummary(run);
   return block('同一输入，两版提示词',`<p>用 10 个固定问题分别生成 A、B 两稿。主管整理脱敏原文、工具版本、提示词和实际耗时，运营逐组盲审。每组的左右顺序随机，原始记录由工作区共享，界面隐藏来源仅用于练习。</p>
    <div class="controls">${action('ipToolTemplate','下载十组模板','save')}${mgr()&&(!run||n===10)?action('ipToolLoad','导入对照记录'):''}${oper()&&run&&n<10?primary('ipBlind','评审下一组'):''}
    ${mgr()&&run?action('ipToolOut','导出记录'):''}<a href="#studio">固定样稿演练 →</a></div>`,tag(n+' / 10','gray'))+
    block('质量与工时',run?table(['提示组','审核通过','漏放风险','生成中位数','人工修订中位数','已评成本 USD'],m.map((x,i)=>['AB'[i],x.pass+' / '+n,x.leaks,x.n?(x.generation/1000).toFixed(1)+' 秒':'—',x.n?(x.median/1000).toFixed(1)+' 秒':'—',dollars(x.cost)]))+
    '<p>'+(n<10?'样本未评完，暂不比较效率。':m.some(x=>x.leaks)?'存在漏放，先修订审核规则。':'请结合通过率和成本再比较，不能仅据时间得出结论。')+'</p>':
    '<p>尚无实测导入，不展示通过率或提效数字。模板中填写相同题目与两套固定提示词。生成与人工修改耗时为毫秒，成本为美元美分。公开版只使用合成练习数据。</p>','<a href="#studio">查看商品事实 →</a>')+
    (n?block('审阅依据',table(['题号','A','B','说明'],run.votes.map(r=>[r.i+1,r.a,r.b,esc(r.note)]))):'')
 }
 function blind(){
   const run=state.benchmark,i=run.votes.length,row=run.rows[i];
   pair=Math.random()<0.5?['a','b']:['b','a'];
   box('双稿盲审 · '+(i+1)+' / 10','<p>'+esc(row.topic+' · '+row.input)+'</p>'+
    pairGrid(...pair.map((k,j)=>'<section class="ip-entry"><b>候选'+(j?'乙':'甲')+'</b><p>'+esc(row[k].raw)+'</p>'+selectField('ib'+j,[['','选择结论'],['通过','通过'],['退回','退回'],['漏放','已漏放高风险内容']],'','结论')+'</section>'))+
    note()+primary('ipVote:'+i,'登记评审'),true)
 }
 const gbp=n=>'£'+Number(n).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
 function retail(){
   const d=RetailAudit,g=d.all,m=d.markets[market];
   const change=Number(m.nov.gross)/Number(m.oct.gross)-1;
   return `<div class="ip-hero"><div><small>UCI ONLINE RETAIL　/　英国网店真实历史交易</small><div class="ip-big">${num(g.positive)} 行 <span>→</span> ${num(g.orders)} 张</div><div>正向交易明细　/　按发票编号去重</div></div>
    <div><b>${num(d.multi)} 张发票包含多行</b><p>同一笔采购常有多个商品行。按行计单会夸大交易量。此数据与 PB-01 演练完全独立。</p></div></div>`+
    stats(summary('原始记录',num(g.lines),'2010-12-01 至 2011-12-09'),summary('取消行',num(g.cancel),num(g.voids)+' 张 C 前缀发票'),summary('其他行',num(g.other),'非取消且数量或单价非正'),summary('正向数量',num(g.qty),'仅统计正数量、正价格'))+
    pairGrid(block('非英国市场 · 正向金额前六',d.markets.map((r,i)=>`<button class="ip-country ${i===market?'sel':''}" data-op="ipMarket:${i}"><b>${r.country}</b><span><i style="width:${100*Number(r.total.gross)/Number(d.markets[0].total.gross)}%"></i></span>${gbp(r.total.gross)}</button>`).join('')+'<p>按原表 Country（客户所在地）汇总，排除英国、未指定及 European Community 汇总标签。点击地区查看两个月的差异。</p>'),
     block(m.country+' · 2011 年 10 月与 11 月',kv('10 月正向金额',gbp(m.oct.gross))+kv('11 月正向金额',gbp(m.nov.gross))+kv('金额环比',pct(change))+kv('正向发票张数',m.oct.orders+' → '+m.nov.orders)+kv('每张正向发票金额',gbp(m.oct.gross/m.oct.orders)+' → '+gbp(m.nov.gross/m.nov.orders))+kv('取消行数',m.oct.cancel+' → '+m.nov.cancel)+
     '<div class="notice">'+(m.oct.orders===m.nov.orders?'发票张数不变，正向金额变化来自单张金额变化。建议先核查批发大单与商品组合。':'将发票张数与单张金额分开查看，再核对大额订单与商品组合。')+'</div>'+
     '<p>正向金额为符合条件的数量 × 单价总和，未扣取消、税费或其他成本。历史数据不含商品页版本、曝光和送达记录，不能据此评价文案或咨询率。</p>'))+
    block('复算与来源',`<p>${num(g.positive)} + ${num(g.cancel)} + ${num(g.other)} = ${num(g.lines)} 行。Excel 独立核对行数、取消行、正向行和正向数量。再次用 Excel 读取三列，以 PowerShell 去重复算正向发票、3,836 张取消发票及 £10,666,684.54 正向金额。仅发布衍生汇总，未附发票或客户标识。</p>
    <p>${d.source}　<a href="${d.doi}" target="_blank" rel="noopener">原始数据</a> · <a href="https://github.com/rubishma/packbrief-ai-ops/blob/main/tools/retail_audit.py">复算脚本</a></p><small>源文件 SHA-256　${d.checksum}</small>`,action('ipRetail','汇总下载','save'))
 }
 async function readJSON(){
   const file=$('#ipFile').files[0];D.assert(file&&file.size<=1500000,'请选择小于 1.5 MB 的 JSON');
   try{return JSON.parse((await file.text()).replace(/^\uFEFF/,''))}catch{throw Error('JSON 无法解析，原始数据未改变')}
 }
 function upload(toolsMode=false){
   const {r}=active();pending=null;toolsPending=null;
   box(toolsMode?'导入同题双稿':'导入复盘批次',`<p>${toolsMode?'完整填写十份输入，每组保持同一模型版本和提示词。':'需要与当前版本匹配的美国站数据，包括日报、订单和售后。使用模板字段，金额为美分。'+(r.key==='DEMO'?'此处只导入模拟文件。':'仅使用脱敏代号。新回执的模板包含未来日期，需等时间窗口完整后才可导入。')}</p>
    ${toolsMode?'':windows(r)+action('ipTemplate','下载本版演练模板','save')}
    <div class="notice">公开演示仅使用模拟数据。各角色共享工作区，禁止上传客户标识、账号或敏感业务资料。导入会替换本版本当前批次，并使待审判断失效。</div>
    ${mgr()?'<label>选择脱敏 JSON<input type="file" accept=".json" id="ipFile"></label>'+primary(toolsMode?'ipReadTools':'ipRead','校验并预览'):action('account','切换主管导入')}`)
 }
 async function readBatch(){
   const packet=await readJSON(),rev=state.rev;
   const draft=F.apply(state,role,{type:'impactImport',key,packet,rev});
   const b=I.batch(draft,key);
   box('确认复盘数据',kv('日报 / 订单 / 售后',[packet.days.length,packet.orders.length,packet.tickets.length].join(' / '))+eventsSummary(b.info)+
     '<div class="notice">'+b.info.status+' · '+b.info.blocks.concat(b.info.risks).join('、')+'</div>'+primary('ipConfirm','确认整批替换'));
   pending={packet,rev}
 }
 function weekly(b,keys,ai){
   const {r,info:h,p,record:t}=b;
   const md=s=>String(s).replace(/[<>&`*#_\\[\]!|]/g,x=>'\\'+x);
   return ['# PB-01 运营交接周报 · '+r.key,(t.packet?'导入批次 v'+t.rev:'内置演练')+' · 美国站 USD · '+r.zone+' · 截至 '+p.asOf,
     '送审 '+r.submitted+' · 回执 '+md(r.ref)+' / '+r.accepted+' · 页面确认 '+r.visible+' · 截图 '+md(r.proof),
     '## 本期结论',h.status+'。'+h.advice+'。普通前后对比无法证明因果。',...h.blocks.concat(h.risks).map(x=>'- '+x),
     ...h.periods.flatMap(s=>['## '+s.label+'　'+s.from+' 至 '+s.to,
     ...Object.keys(values).map(k=>'- '+values[k]+' '+pct(s[k])+'（'+fmt(s,k)+'） · '+forms[k]),
     '日报行 '+s.days.map(d=>p.days.indexOf(d)+1).join('、')+'。订单按下单日筛选，送达后连续观察 7 天。去重前的配件咨询工单 '+(s.related.map(t=>md(t.ref)).join('、')||'无')+'。']),
     '## 跟进顺序 · '+(ai?'本机模型仅排序':'规则建议'),...keys.map((k,i)=>(i+1)+'. '+I.recommendations[k]),
     '## 来源索引','days、orders、tickets 以本批次数组从 1 起计行。报表内金额以美分存储。',...h.periods.map(s=>s.label+' · 订单行 '+p.orders.flatMap((o,i)=>o.date>=s.from&&o.date<=s.to?[i+1]:[]).join('、')+' · 纳入售后行 '+s.events.map(t=>p.tickets.indexOf(t)+1).join('、')),'## 责任与复查',...(t.reviews?.length?t.reviews.map(x=>'- 批次 '+x.batch+' · '+md(x.owner)+' · '+x.due+' · '+x.plan+' · '+md(x.note)+' · '+(x.decision?x.decision.action+' '+md(x.decision.note):'待审核')):['尚未指派，请登记跟进人和截止日期。'])].join('\n\n')
 }
 function brief(){
  const b=active();
  box('运营交接周报',`<p>${b.info.status}。数字由报表重算。本机模型仅能为已有行动项排序，不能新增、删除或修改事实。</p>
    <textarea id="ipText" rows="13" readonly>${esc(weekly(b,I.priorities(b.info),false))}</textarea>
    <div class="controls">${service&&aiEnabled&&role!=='viewer'?action('ipAI','本机模型排序'):small('当前使用规则排序')}${action('ipRaw','导出来源')}${primary('ipReport','下载周报','save')}</div>`,true)
 }

 document.addEventListener('change',e=>{
   if(e.target.id==='ipVersion'){key=e.target.value;renderOps()}
   if(e.target.id==='ipMetric'){metric=e.target.value;renderOps()}
 });
 document.addEventListener('input',e=>{
   if(e.target.id.startsWith('ix')&&$('#ixResult')){
     try{$('#ixResult').innerHTML=result(I.experiment(trialData()))}catch{$('#ixResult').textContent='请完成有效输入'}
   }
 });
 function inbox(){
   const list=Object.entries(state.impact||{}).flatMap(([id,t])=>{
     const last=t.reviews?.at(-1);
     if(!last||last.batch!==(t.rev||0))return [];
     const r=I.release(state,id);
     if(r.frozen)return [];
     const status=!last.decision?'待主管审核':last.decision.action==='退回'?'退回待改':last.due<=today()?'到期复查':'跟进中';
     return [{id,status,due:last.due,owner:last.owner,plan:last.plan}]
   });
   return list.length?block('上线复盘 · '+list.length,list.map(x=>`<div class="spread ip-todo"><span>${tag(x.status,x.status==='跟进中'?'':'amber')}　${x.id} · ${x.plan}　${esc(x.owner)}　${x.due}</span>${link('ipInbox:'+x.id,'查看跟进 →')}</div>`).join('')):''
 }
 function visit(k){key=k;tab=1;location.hash='impact';renderOps()}
 const actions={
  ipInbox:visit,
  ipTab:go,ipFromStudio:openVersion,ipDaily:()=>evidence(true),ipEvents:()=>evidence(false),
  ipVerify:verify,ipSaveVerify:()=>record('impactVerify',{asin:v('ipAsin'),visible:v('ipDate'),proof:v('ipProof'),match:check('ipMatch')}),
  ipPropose:propose,ipSend:()=>record('impactPropose',{note:v('ipNote'),owner:v('ipOwner'),due:v('ipDue'),plan:v('ipPlan'),target:+v('ipTarget')}),
  ipDecide:()=>box('主管复核','<p>'+esc(active().record.reviews.at(-1).note)+'</p>'+note()+footerActions(action('ipDecision:退回','退回'),primary('ipDecision:通过','同意建议'))),
  ipDecision:action=>record('impactDecide',{action,note:v('ipNote')}),
  ipCompute:()=>{$('#ixResult').innerHTML=result(I.experiment(trialData()))},
  ipTrialSave:()=>record('impactTrial',trialData()),
  ipMarket:i=>{market=+i;renderOps()},ipRetail:()=>json('UCI-352-aggregates',RetailAudit),
  ipRaw:()=>json('PB-01-'+key+'-report',active().p),
  ipTemplate:()=>json('PB-01-'+key+'-demo-only',I.example(active().r)),
  ipLoad:()=>upload(),ipRead:readBatch,ipConfirm:()=>record('impactImport',pending),
  ipToolTemplate:()=>json('PB-01-paired-review',I.toolsInput()),ipToolLoad:()=>upload(true),
  ipReadTools:async()=>{
    const rows=I.validateTools(await readJSON());
    box('确认双稿','<p>已验证 10 组输入及 20 条候选稿。导入后由运营逐组复读和判定。</p>'+primary('ipToolConfirm','登记本轮'));
    toolsPending={rows,rev:state.rev}
  },
  ipToolConfirm:()=>record('impactTools',toolsPending),ipBlind:blind,
  ipVote:i=>record('impactRate',{i:+i,[pair[0]]:v('ib0'),[pair[1]]:v('ib1'),note:v('ipNote')}),
  ipToolOut:()=>json('PB-01-benchmark',{run:state.benchmark,summary:I.toolsSummary(state.benchmark),previous:state.benchmarks}),
  ipBrief:brief,ipAI:async()=>{
    const el=$('#ipText'),rev=state.rev,res=await api('weekly',{key,rev});
    if(el.isConnected&&rev===state.rev&&res.rev===rev)el.value=weekly(active(),res.order,true)
  },
  ipReport:()=>download('PB-01-'+key+'-周报.md',v('ipText'),'text/markdown')
 };
 return {page,actions,inbox,setTab:n=>{tab=n},isRetail:()=>tab===4}
})();
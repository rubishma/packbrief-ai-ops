'use strict';
// 研究视图按当前独立批次重建；筛选条件只作用于明细列表。
const ResearchUI=(()=>{
 const R=Research, get=k=>R.current(state,k), rec=()=>R.reconcile(get('search'),get('control'));
 const labels=['搜索词分析','活动对账','店铺核对','竞品跟踪','评论洞察'];
 const keys=['search','control','sales','rivals','voice'];
 let tab=0,index=0,limit=30,cost=20,clicks=25,decision='',intent='',campaign='',term='',product='';
 const all=()=>get('search')?R.analyze(get('search'),limit,Math.round(cost*100),clicks):[];
 const filtered=()=>all().filter(r=>(!decision||decision===r.status)&&(!intent||intent===r.type)&&(!campaign||campaign===r.campaign)&&(!term||r.query.toLowerCase().includes(term.toLowerCase())));
 const choice=(id,name,items,v)=>selectField(id,[['',name],...[...new Set(items)].map(s=>[s,s])],v,name);
 const stamp=b=>b?(b.demo?'演练样本':'导入 v'+b.revision+' · '+b.scope)+'　'+b.start+' — '+b.end+(b.asOf?'　截至 '+b.asOf:'')+' · '+b.zone+(b.extracted?' · 导出 '+b.extracted:''):'尚未提供';
 const source=b=>b?tag(b.demo?'演练样本':'导入 v'+b.revision+' · '+esc(b.scope),b.demo?'gray':'')+' <small>'+b.start+' 至 '+b.end+(b.asOf?'　截至 '+b.asOf:'')+'</small>':tag('尚未提供','amber');
 const warning=q=>tag(q.status,q.status==='金额与数量相符'?'':'amber');
 const badge=r=>tag(r.status,({'优先排查':'amber','观察':'gray','待归因':'gray'})[r.status]||'');
 const reset=()=>{decision=intent=campaign=term=product='';index=0};
 const navigate=i=>{reset();tab=+i;renderOps()};
 const group=summary;
 const stats=(...a)=>'<div class="statsRow">'+a.join('')+'</div>';
 const box=s=>'<div class="ri-text">'+esc(s)+'</div>';
 const pair=(a,b)=>'<div class="ri-pair">'+a+b+'</div>';
 const primary=(k,s,i='')=>action(k,s,i,'btn primary');
 const empty=k=>block('等待'+R.names[k],'<p>配对报表已单独导入，预置样本已隔离。请补充同一账户和周期的文件。</p>',action('rFiles:'+k,'查看模板'));
 function page(){
   const b=get(keys[tab]);
   $('#source').textContent=b?(b.demo?'模拟数据':'导入批次'):'待提供';
   return head('市场洞察','美国站　/　USD　/　独立调研区 · 不改写经营日报',
    action('rFiles:'+keys[tab],'报表与模板','book')+primary('rReport','导出调研简报','save'))+
    `<div class="stack ri"><div class="spread ri-nav">${seg('rTab',labels,tab)}<div>${source(b)}</div></div>
    ${[queryPage,comparePage,shopPage,rivalPage,voicePage][tab]()}</div>`
 }
 function paginate(rows,render){
   if(!rows.length)return '<p>没有符合条件的记录。</p>';
   index=Math.min(index,Math.ceil(rows.length/20)-1);
   const start=20*index;
   return render(rows.slice(start,start+20),start)+(rows.length<=20?'':footerActions(
     '<small>第 '+(start+1)+'–'+Math.min(rows.length,start+20)+' 条，共 '+rows.length+' 条</small>',
     '<div class="controls">'+(index?action('rPage:-1','上一页'):'')+(start+20<rows.length?action('rPage:1','下一页'):'')+'</div>'))
 }
 function queryPage(){
   const b=get('search');if(!b)return empty('search');
   const a=all(),q=rec(),tot=R.sum(b.data),risk=a.filter(r=>r.status==='优先排查'),riskTotal=R.sum(risk),top=risk[0],list=filtered();
   const distribution=['优先排查','候选保留','待归因','观察'].map((label,i)=>{
     const set=a.filter(r=>r.status===label),v=R.sum(set).spend;
     return {label,i,v,count:set.length,width:tot.spend?v*100/tot.spend:0}
   }).filter(r=>r.count);
   const bands=distribution.map(r=>`<i class="tone${r.i}" style="width:${r.width}%"></i>`).join('');
   const legend=distribution.map(r=>`<button class="ri-legend" data-op="rBucket:${r.label}"><i class="tone${r.i}"></i>${r.label} · ${r.count} 组<b>${dollars(r.v)}</b><span>${tot.spend?ratio(r.width/100):'—'}</span></button>`).join('');
   return stats(group('广告花费',dollars(tot.spend),num(tot.clicks)+' 次点击'),group('7 天归因销售额',dollars(tot.sales),tot.orders+' 笔归因订单'),group('ACOS',ratio(tot.acos),'目标 ≤ '+limit+'%'),group('点击转单率',ratio(tot.cvr),'归因订单 / 点击'),group('优先排查',risk.length+' 组',dollars(riskTotal.spend)+' 待复核'))+
   pair(block('花费分布',`<div class="ri-band">${bands}</div>${legend}<p class="ri-note">按活动、广告组和查询合并。点击色标行筛选下方明细。</p>`,action('rRules','筛选门槛','','text')),
    `<section class="card ri-lead"><div class="spread"><b>${top?'先看这条查询':'本轮复核'}</b>${action('rTab:1','活动对账 →','','text')}</div>
    <h2>${top?esc(top.query):R.mature(b)?'没有达到排查门槛的查询':'等待归因回填'}</h2>
    <p>${top?esc(top.campaign)+' · '+dollars(top.spend)+' 花费 · '+top.orders+' 单<br>'+top.reason:'检查覆盖范围，保留当前出价并记录复查时间。'}</p>
    <div class="spread">${warning(q)}${top?action('rTop','查看证据','arrow') : ''}</div></section>`)+
   (q.status!=='金额与数量相符'||!R.mature(b)?'<div class="notice">结论暂估。'+esc(q.status!=='金额与数量相符'?q.notes:'')+(!R.mature(b)?' 未满 7 天的查询只观察，后续重新导入核对。':'')+'</div>':'')+
   block('查询明细 · '+list.length+' / '+a.length,`<div class="controls ri-filters">
     ${choice('riCampaign','全部活动',a.map(r=>r.campaign),campaign)}${choice('riIntent','全部意图',a.map(r=>r.type),intent)}${choice('riDecision','全部建议',a.map(r=>r.status),decision)}
     <input id="riTerm" aria-label="搜索查询词" placeholder="输入词后按回车" value="${esc(term)}">${action('rFind','查找')}${action('rReset','重置','','text')}</div>`+
     paginate(list,(part,start)=>table(['查询 / 活动 · 广告组','意图','点击','订单','花费 ↓','归因销售','ACOS','建议','依据'],part.map((r,i)=>[
       box(r.query)+'<small>'+esc(r.campaign+' · '+r.group)+'</small>',esc(r.type),num(r.clicks),num(r.orders),dollars(r.spend),dollars(r.sales),ratio(r.acos),badge(r),action('rItem:'+(i+start),'明细','','text')
     ])))+`<p class="ri-note">排查门槛为 ≥ ${clicks} 点击、≥ $${cost} 花费，且无归因销售额或 ACOS 超过 ${limit}%。意图由规则初筛，商品定位请单独核查。无自动调价或否词。</p>`,action('rExport','导出筛选结果','save'))
 }
 function evidence(r){
   return [stamp(get('search')),r.campaign+' / '+r.group+' / '+r.query,
    r.clicks+' 点击、'+r.orders+' 订单、花费 '+dollars(r.spend)+'、ACOS '+ratio(r.acos)+'，'+rec().status+'。',r.reason,
    '规则 '+limit+'% / $'+cost+' / '+clicks+' 次点击。源行 '+r.list.slice(0,20).map(x=>x.at).join('、')+(r.list.length>20?' 等':'')+'。核对投放目标、商品适配和归因窗口，附处理依据及复查日期。'].join('\n')
 }
 function detailAt(n){
   const r=n==='top'?all().find(x=>x.status==='优先排查'):filtered()[+n];
   modal('查询证据 · '+esc(r.query),`<div class="stack">${source(get('search'))}
     <div>${badge(r)}　${esc(r.type)}　${warning(rec())}</div>
     <div class="notice ri-text">${esc(evidence(r))}</div>
     ${table(['源行','日期','投放目标','匹配','点击 / 订单','花费','归因销售'],r.list.map(x=>[x.at,x.date+'<br>'+x.end,box(x.targeting),esc(x.match),x.clicks+' / '+x.orders,dollars(x.spend),dollars(x.sales)]))}
     <small>只创建复核任务。不会把活动分摊到固定 SKU，也不会执行出价修改。任务摘要会保留在本工作区。</small>
     ${footerActions(action('rCopy:'+n,'复制依据'),role==='viewer'?'':primary('rTask:'+n,'创建复核任务','pen'))}</div>`,true)
 }
 function comparePage(){
   const q=rec(),b=get('search'),c=get('control');
   const tile=(name,x)=>block(name,source(x)+(x?kv('点击 / 订单',num(R.sum(x.data).clicks)+' / '+num(R.sum(x.data).orders))+kv('花费 / 归因销售',dollars(R.sum(x.data).spend)+' / '+dollars(R.sum(x.data).sales)):''));
   return pair(tile('搜索词明细',b),tile('活动汇总',c))+
    block('按广告活动核对　'+warning(q),'<p>'+q.notes+'</p>'+(!q.rows.length?'':paginate(q.rows,(part,start)=>table(['活动','明细花费','汇总花费','花费差','点击差','订单差','归因销售差','结果'],part.map((r,i)=>[box(r.name),dollars(r.s.spend),dollars(r.t.spend),dollars(r.diff.spend),r.diff.clicks,r.diff.orders,dollars(r.diff.sales),action('rDiff:'+(i+start),r.note,'','text')]))))+
    '<p class="ri-note">点击结果查看两侧源行。缺失的一侧按零计算差额，仅用于定位。相符只代表所选报表一致，仍需检查报告覆盖和归因成熟度。</p>',action('rFiles:control','接收汇总'))
 }
 function shopPage(){
   const b=get('sales'),m=get('stock'),s=R.shop(b,m);
   return block('商品与库存快照',source(m),action('rFiles:stock','接收商品表'))+
    (!b?empty('sales'):stats(group('明细销售额',dollars(s.revenue),s.rows.length+' 个 SKU'),group('源表总额',dollars(s.total?.revenue),'独立 TOTAL 行'),group('销售额差异',dollars(s.diff),s.status),group('明细销量',s.units+' 件','源表 '+(s.total?.units??'—')+' 件'),group('暂不能试算',s.rows.filter(x=>x.contribution==null).length+' 项','查看下方原因'))+
    block('商品核对',paginate(s.rows,(part,start)=>table(['SKU / ASIN','会话','销量','销售额','可售 / 在途','库存覆盖','扣成本及单件费后','检查结果'],part.map((r,i)=>[box(r.sku)+'<small>'+esc(r.asin)+'</small>',r.sessions,r.units,dollars(r.revenue),r.item?r.item.available+' / '+r.item.inbound:'—',r.coverage==null?'—':r.coverage.toFixed(1)+' 天',dollars(r.contribution),action('rSku:'+(i+start),r.issue,'','text')]))),
    action('rFiles:sales','接收销售表'))+
    '<div class="notice">按同一账户的 SKU 和 ASIN 匹配。期末可售库存 ÷ 日均销量估算覆盖天数，不计在途。试算未扣广告、退款及其他费用，不能作为净利润。销售总数缺失或不符时请先复查。</div>')
 }
 function rivalPage(){
   const list=R.rivals(get('rivals'));
   return block('同款价格与卖点变化',paginate(list,(part,start)=>table(['商品','上次价格','本次价格','变动','当前卖点','记录'],part.map(({now,prev,change,changed},i)=>[
    box(now.name)+'<small>'+esc(now.code)+'</small>',dollars(prev?.price)+'<br><small>'+(prev?.date||'')+'</small>',dollars(now.price)+'<br><small>'+now.date+'</small>',ratio(change),box(now.feature)+(changed?tag('文案有变化','amber'):''),action('rRival:'+(i+start),'溯源','','text')
   ]))),action('rFiles:rivals','接收快照'))+
    '<div class="notice">同一商品编号最近两次记录对比。请先校验规格、优惠与运费。演练品牌为虚构，价格变化不能推算销量或市场份额。<a href="#market">查看 PB-01 公开资料调研 →</a></div>'
 }
 function voiceRows(){return get('voice').data.filter(r=>!product||r.code===product)}
 function voicePage(){
   const data=voiceRows(),topics=R.voices({data});
   return block('评论主题 · '+data.length+' 条样本',`<p>按中英文词表匹配，一条评论可命中多个主题。≤ 3 星仅用于安排复读顺序，请结合原文判断。</p>${table(['主题','提及次数','≤ 3 星','建议核查','原文'],topics.map((t,i)=>[t.title,'<div class="ri-meter"><i style="width:'+t.rows.length*100/data.length+'%"></i></div> '+t.rows.length,t.negative,t.action,action('rVoice:'+i,'查看','','text')]))}`,choice('riProduct','全部商品',get('voice').data.map(r=>r.code),product))+
    '<div class="notice">样本来自演练或手动导入，未采集平台用户信息。结论只适用于本次选样，不代表全体买家意见。 <a href="#studio">核对 PB-01 演练包装与素材 →</a></div>'
 } let pending=null;
 const files=k=>{
   pending=null;
   const b=get(k),manager=role==='manager';
   const other=get(({search:'control',control:'search',sales:'stock',stock:'sales'})[k]||k);
   const prev=b&&!b.demo?b:other&&!other.demo?other:null;
   modal('报表与模板',`<div class="stack ri">
    <div class="controls">${selectField('riKind',Object.entries(R.names),k,'报表类型')}${dl('samples/'+k+'.csv','下载演练模板')}</div>
    <div>${source(b)}　${b?b.data.length+' 行':''}</div>
    ${b?.fingerprint?'<small class="ri-text">文件 SHA-256　'+esc(b.fingerprint)+'</small>':''}
    <p>${({search:'美国站 SP 搜索词报告。客户查询、广告组、投放目标、匹配方式分列。',control:'同一账户、日期粒度和范围的 SP 活动汇总。每个活动每个区间一行。',sales:'按模板整理一个区间，每个 SKU 一行。另从同口径总表抄入 TOTAL 行，ASIN 填 -，不要对明细再次求和充当源表总数。',stock:'每个 SKU 一行。费用按件，必须填写包装、快照及成本生效日。',rivals:'每个商品编号每天一行，保留历史日期及来源，整批替换。',voice:'每条评论使用独立代号，先删除姓名、地址、联系方式。'})[k]}${['search','control'].includes(k)?' 仅支持 7 天归因、美国站、美元。':''}</p>
    ${manager?`<div class="pair"><label>账户代号<input id="riScope" maxlength="36" placeholder="例 STORE-US" value="${esc(prev?.scope||'')}"></label><label>报告截至日<input type="date" id="riAsOf" value="${prev?.asOf||today()}"></label></div>
    <div class="pair"><label>报表时区${selectField('riZone',['America/Los_Angeles','America/Denver','America/Chicago','America/New_York','UTC'].map(v=>[v,v]),prev?.zone||'America/Los_Angeles','时区')}</label><label>源表导出时间（可选）<input type="datetime-local" id="riExtracted"></label></div>
    <label>UTF-8 CSV / TSV 或 XLSX 第一张表<input type="file" accept=".csv,.tsv,.xlsx" id="riFile"></label>
    <small>使用美国站当地报表日期，金额单位 USD。最多 2,500 行，不含公式和合并单元格。${service?'确认后发送到本机服务，所有角色可见。':'静态演示仅限模拟文件，确认后保存在当前浏览器。'}请移除无关字段和敏感信息。</small>
    <div class="controls">${primary('rPreview','校验并预览')}${Object.hasOwn(state.studyPrevious||{},k)?action('rUndo:'+k,'回退此表'):''}${Object.keys(state.study||{}).length?action('rClear','恢复全部演练','','text'):''}</div>`:
    '<div class="notice">仅主管可以导入或回退。'+(service?'请使用主管账号登录。':'演示版可切换角色体验。')+'</div>'+action('account','工作区身份')}
    <div role="alert" id="failure"></div></div>`)
 };
 async function preview(){
   const file=$('#riFile').files[0],kind=$('#riKind').value,ref=$('#riFile');
   const cmd={rev:state.rev,type:'researchImport',kind,zone:$('#riZone').value,extracted:$('#riExtracted').value,scope:$('#riScope').value,asOf:$('#riAsOf').value};
   cmd.csv=await SheetInput.read(file);
   if(globalThis.crypto?.subtle)cmd.fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
   if(ref!==$('#riFile')||file!==ref.files[0])return;
   const draft=F.apply(state,role,cmd),next=draft.study[kind],last=state.study?.[kind],ads=['search','control'].includes(kind);
   const q=R.reconcile(R.current(draft,'search'),R.current(draft,'control'));
   const result=ads?q.status+' · '+(R.mature(next)?'已满 7 天':'未满 7 天，仅供观察'):
     ['sales','stock'].includes(kind)?R.shop(R.current(draft,'sales'),R.current(draft,'stock')).status:'请确认样本来源与授权';
   const cols=Object.keys(next.data[0]);
   modal('预览 · '+R.names[kind],`<div class="stack ri"><div>${source(next)}</div>
    <div class="notice">${esc(result)}。${esc(R.compareBatch(last,next))}确认后替换本表，保留上一个批次供回退。其他报表不变。</div>
    ${kv('当前导入 → 本次行数',(last?.data.length??'无')+' → '+next.data.length)}
    ${ads?kv('广告费变化',(last?dollars(R.sum(last.data).spend):'无')+' → '+dollars(R.sum(next.data).spend)):''}
    ${kind==='sales'?kv('商品明细合计',dollars(R.shop(next,null).revenue)):''}
    <details><summary>查看字段映射和文件指纹</summary><p class="ri-text">${esc(next.fingerprint||'当前环境不支持 SHA-256')}</p>${table(['原始列（规范化）','对应字段'],next.mapping.map(x=>x.map(esc)))}</details>
    <small>解析结果 · 前 3 行</small>${table(cols.map(k=>k+(['spend','sales','cost','fees','price','revenue'].includes(k)?' (美分)':'')),next.data.slice(0,3).map(r=>cols.map(k=>box(r[k]))))}
    <label><input type="checkbox" id="riConfirm"> 我已核对口径、授权和脱敏情况，确认替换整张表。</label><div role="alert" id="failure"></div>
    ${footerActions(action('rFiles:'+kind,'重新选择'),primary('rSave','确认导入'))}</div>`,true);
   pending=cmd
 }
 function restore(k,clear){
   const title=clear?'恢复全部演练':'回退'+R.names[k];
   modal(title,'<p>'+(clear?'移除工作区内全部调研表及回退副本。已有任务摘要和操作记录继续保留。':'当前表将恢复到上一批次，首次导入会被撤销。此操作不可重复回退。')+'</p>'+footerActions(action('dismiss','取消'),primary('rRestore:'+k+':'+(clear?'all':'one'),'确认'+title)))
 }
 const safe=v=>String(v).replace(/[\\`*_#[\]<>|!~&]/g,x=>'\\'+x);
 function report(){
   const a=all(),b=get('search'),q=rec(),s=R.shop(get('sales'),get('stock'));
   const lines=['# PackBrief 美国站调研简报','生成日 '+today()+' · USD · 全部记录（忽略页面筛选） · 仅作复核。各表独立，可能混有演练数据，不合并收入。','## 来源与口径',
   ...Object.entries(R.names).map(([k,name])=>'- '+name+'　'+safe(stamp(get(k)))+(get(k)?.fingerprint?'　SHA-256 '+get(k).fingerprint:'')),
   '## 广告与搜索词',q.status+'。'+q.notes+(b&&!R.mature(b)?' 归因期未结束。':''),
   ...q.rows.filter(r=>r.note!=='相符').map(r=>'- '+safe(r.name)+'　'+r.note+'，花费差 '+dollars(r.diff.spend)+'，销售差 '+dollars(r.diff.sales)),
   '按花费排列，门槛为 '+clicks+' 点击、$'+cost+' 花费、目标 ACOS '+limit+'%。优先排查 '+a.filter(r=>r.status==='优先排查').length+' 组。以下为前五组。未对账或归因未结束时只复核，不执行调价。',
   ...a.filter(r=>r.status==='优先排查').slice(0,5).map(r=>'- '+safe(evidence(r).replaceAll('\n',' · '))),
   '## 销售与库存',s.status+'。明细合计 '+dollars(s.revenue)+'，较独立总额差 '+dollars(s.diff)+'。不得作为财务净利润。',
   ...s.rows.filter(r=>r.issue!=='可试算').map(r=>'- '+safe(r.sku)+'　'+r.issue+'，核对销售表第 '+r.at+' 行。'),
   '## 竞品最新快照',...R.rivals(get('rivals')).map(r=>'- '+safe(r.now.name)+'　'+dollars(r.now.price)+'　变化 '+ratio(r.change)+'　'+safe(r.now.feature)+'　来源 '+safe(r.now.source)+' 行 '+r.now.at),
   '## 评论与素材假设',...R.voices(get('voice')).map(t=>'- '+t.title+'　'+t.rows.length+' 条，其中 ≤ 3 星 '+t.negative+' 条。'+t.action+'。样例编号 '+t.rows.slice(0,3).map(r=>safe(r.code+'/'+r.ref)).join('、')),
   '词表匹配可能重复，需人工阅读。先验证包装和商品事实，再调整标题、图片或视频。未执行线上改动。'];
   download('PackBrief-市场洞察-v'+state.rev+'.md',lines.join('\n\n'),'text/markdown')
 }
 const row=n=>n==='top'?all().find(r=>r.status==='优先排查'):filtered()[+n];
 const actions={
   rTab:navigate,rReport:report,rFiles:files,rPreview:preview,rItem:detailAt,rTop:()=>detailAt('top'),rCopy:n=>copy(evidence(row(n))),
   rTask:n=>{
     const r=row(n);
     editor({title:('复核查询 · '+r.query).slice(0,100),brief:evidence(r).slice(0,1200),sku:'调研',kind:'ads',owner:'投放运营',key:'study-'+get('search').revision+'-'+r.list[0].at})
   },
   rRules:()=>modal('调整排查门槛',`<div class="stack">${[['riLimit','目标 ACOS (%)',limit],['riCost','最低花费 (USD)',cost],['riMin','最低点击数',clicks]].map(([k,l,v])=>`<label>${l}<input type="number" id="${k}" value="${v}"></label>`).join('')}<p>默认值为 30%、20 美元和 25 次。仅本次页面生效，不是平台规定或保本线。</p>${primary('rApply','应用门槛')}</div>`),
   rApply:()=>{
     const [l,c,m]=['#riLimit','#riCost','#riMin'].map(k=>$(k).valueAsNumber);
     D.assert(l>0&&l<=10000&&c>=0&&c<=1e8&&Number.isInteger(m)&&m>=1&&m<=1e8,'请检查目标、金额和正整数点击量');
     limit=l;cost=c;clicks=m;closeModal();navigate(0)
   },
   rPage:n=>{index+=+n;renderOps()},rFind:()=>{term=$('#riTerm').value.trim();index=0;renderOps()},
   rBucket:s=>{reset();decision=s;renderOps()},rReset:()=>navigate(0),
   rExport:()=>{
     const rows=filtered(),check=rec().status;D.assert(rows.length,'没有可导出的查询');
     download('查询筛选.csv',R.encode([['来源','对账','活动','广告组','查询','投放目标 / 匹配方式','意图','点击','订单','花费USD','归因销售USD','ACOS','建议','原因','源行'],
     ...rows.map(r=>[stamp(get('search')),check,r.campaign,r.group,r.query,[...new Set(r.list.map(x=>x.targeting+' / '+x.match))].join(' | '),r.type,r.clicks,r.orders,(r.spend/100).toFixed(2),(r.sales/100).toFixed(2),ratio(r.acos),r.status,r.reason,r.list.map(x=>x.at).join(' ')])],true),'text/csv')
   },
   rDiff:n=>{
     const r=rec().rows[n];
     modal('活动核对 · '+esc(r.name),`<div class="stack"><p>${r.note}　${r.different.slice(0,10).join('、')}</p>${['search','control'].map(k=>'<h3>'+R.names[k]+'</h3>'+table(['行','日期','点击','订单','花费','销售'],get(k).data.filter(x=>x.campaign===r.name).map(x=>[x.at,x.date+' / '+x.end,x.clicks,x.orders,dollars(x.spend),dollars(x.sales)]))).join('')}</div>`,true)
   },
   rSku:n=>{
     const r=R.shop(get('sales'),get('stock')).rows[n],m=r.item;
     modal('商品核对 · '+esc(r.sku),kv('销售表第 '+r.at+' 行',r.issue)+(m?kv('商品表第 '+m.at+' 行',esc(m.name))+kv('包装清单',esc(m.pack))+kv('库存快照日',m.date)+kv('成本生效日',m.effective)+kv('单位成本 / 单件费用',dollars(m.cost)+' / '+dollars(m.fees)):'')+kv('销售额 − 销量 × (成本 + 单件费用)',dollars(r.contribution)))
   },
   rRival:n=>modal('快照来源',table(['源行','日期','价格','描述','来源'],R.rivals(get('rivals'))[n].list.map(x=>[x.at,x.date,dollars(x.price),box(x.feature),box(x.source)])),true),
   rVoice:n=>{
     const t=R.voices({data:voiceRows()})[n];
     modal(t.title+' · '+t.rows.length+' 条',table(['源行','日期','商品 / 编号','星级','原文'],t.rows.sort((a,b)=>a.stars-b.stars).map(x=>[x.at,x.date,box(x.code+' / '+x.ref),x.stars,box(x.body)])),true)
   },
   rSave:async()=>{D.assert(pending&&$('#riConfirm').checked,'请先确认授权和报表口径');const k=pending.kind;if(await commit(pending))navigate(k==='stock'?2:keys.indexOf(k))},
   rUndo:k=>restore(k,false),rClear:()=>restore('search',true),
   rRestore:async(kind,mode)=>{if(await commit({kind,type:mode==='all'?'researchClear':'researchUndo'}))navigate(tab)}
 };
 document.addEventListener('change',e=>{
   const {id,value}=e.target;
   if(id==='riKind')return files(value);
   if(id==='riCampaign')campaign=value;
   else if(id==='riIntent')intent=value;
   else if(id==='riDecision')decision=value;
   else if(id==='riProduct')product=value;
   else return;
   index=0;renderOps()
 });
 document.addEventListener('keydown',e=>{if(e.target.id==='riTerm'&&e.key==='Enter')actions.rFind()});
 document.querySelector('#dialog').addEventListener('close',()=>{pending=null});
 return {page,actions}
})();
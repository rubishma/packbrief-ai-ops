'use strict';
// The studio reads the same workspace on every render. Forms stay outside stored state until confirmed.
const StudioUI=(()=>{
 const S=Studio,work=()=>S.get(state),latest=()=>S.latest(work()),phase=()=>S.phase(work());
 const operator=()=>role==='operator',manager=()=>role==='manager';
 const editable=()=>operator()&&!['pending','executed'].includes(phase());
 const tabs=['上架预览','商品事实','图文与短片','审核与回执','文案盲评'];
 let tab=0,focus='use',mobile=false,editStart=0,sourceInfo={};
 const btn=(key,label,icon='')=>action(key,label,icon,'btn primary');
 const link=(key,label)=>action(key,label,'','text');
 const when=t=>new Date(t).toLocaleString('zh-CN',{hour12:false});
 const modalBody=(title,body,wide=false)=>modal(title,'<div class="stack st">'+body+'<div id="failure" role="alert"></div></div>',wide);
 const note=(title,value='')=>`<label>${title}<textarea id="stNote" maxlength="300" rows="2" required>${esc(value)}</textarea></label>`;
 const val=id=>$('#'+id).value;
 const check=(key,s)=>`<label class="st-check"><input type="checkbox" data-st-check="${key}"><span>${s}</span></label>`;
 const checks=()=>[...document.querySelectorAll('#dialog [data-st-check]:checked')].map(x=>x.dataset.stCheck);
 const files=()=>S.selected(work().draft.variant);
 const problems=()=>S.issues(work().draft.data,work().facts);
 const refs=ids=>ids.map(id=>action('stFact:'+id,id,'','st-chip'+(work().facts[id].valid?'':' hold'))).join('');
 const refsText=ids=>ids.join(' · ');
 const phaseTag=k=>tag(S.labels[k],['stale','returned'].includes(k)?'warn':k==='pending'?'amber':k==='draft'?'gray':'');
 const to=n=>{tab=+n;renderOps()};
 const assetName=k=>S.assets[k][0];
 const imageFor=k=>k==='film'?'poster.png':S.assets[k][1];
 const artwork=(k,play=false)=>play&&k==='film'?'<video controls playsinline preload="metadata" poster="assets/poster.png" src="assets/packbrief.mp4"></video>':
   `<img src="assets/${imageFor(k)}" alt="PB-01 · ${assetName(k)}">`;
 const task=()=>{
  const p=phase();
  if(p==='pending')return manager()?btn('stReview','主管复核','book'):action('account','等待主管审核');
  if(p==='approved')return btn('stPack:'+latest().id,'导出核准包','save');
  if(p==='executed')return manager()?btn('stCheck','登记复盘'):action('stTab:3','查看回执');
  if(p==='closed')return action('stTab:3','查看复盘');
  if(!operator())return action('account','切换至运营');
  return problems().length?action('stProblems','查看阻断项'):btn('stSubmit','提交审核','arrow')
 };
 function page(){
  const w=work(),v=latest(),p=phase(),errors=problems();
  $('#source').textContent='概念样品';
  const stage=({draft:0,returned:0,stale:0,pending:1,approved:2,executed:3,closed:4})[p];
  const hint=p==='stale'?'证据或素材版本已变化。原审批不可沿用，请按当前资料重新核对。':
    p==='returned'?'退回位置 · '+(S.schema[v.review.target]||S.assets[v.review.target])[0]+'　'+v.review.note:
    p==='closed'?'复盘结论 · '+v.check.result+'　'+v.check.note:
    p==='executed'?'模拟回执 '+v.receipt.ref+'　复查日 '+v.receipt.due:'';
  return head('上架工作台','PB-01　/　Amazon 美国站　/　旅行数码收纳包',
   (editable()?action('stEdit','编辑文案','pen'):'')+task())+
   `<div class="st stack"><section class="card st-track"><div class="spread"><div>${phaseTag(p)}　<b>${p==='draft'?'草稿':('R'+v.id)}</b>　<small>${esc(w.draft.origin)}</small></div>
    <div class="st-progress">${['准备','审核','核准','回执','复盘'].map((t,i)=>`<span class="${i===stage?'now':i<stage?'past':''}"><i>${i<stage?'✓':i+1}</i>${t}</span>`).join('')}</div></div>
    ${hint?'<p class="st-alert">'+esc(hint)+'</p>':''}</section>
   <div class="spread st-nav">${seg('stTab',tabs,tab)}<div>${errors.length?link('stProblems',errors.length+' 项需处理'):tag('规则初筛通过')}　<small>仅演练 · 无平台写入</small></div></div>
   ${[preview,factPage,mediaPage,history,lab][tab]()}</div>`
 }
 function preview(){
  const w=work(),d=w.draft.data,keys=files(),bad=problems();
  if(!keys.includes(focus))focus=w.draft.variant;
  const side=`<section class="card st-art"><div class="spread"><b>${assetName(focus)}</b>${link('stTab:2','核对素材 →')}</div>
    <div class="st-view">${artwork(focus,true)}</div>
    <div class="st-thumbs">${keys.map(k=>`<button data-op="stArt:${k}" class="${k===focus?'chosen':''}">${artwork(k)}<small>${assetName(k)}</small></button>`).join('')}</div>
    <div class="st-caption">${esc(S.assets[focus][3])}<div>${refs(S.assets[focus][2])}</div></div></section>`;
  const row=k=>`<section class="st-line ${bad.some(x=>x.key===k)?'risky':''}"><div class="spread"><small>${S.schema[k][0]}</small><div>${refs(S.refsFor(d[k],k))}</div></div>
    ${k==='title'?'<h2>'+esc(d[k])+'</h2>':'<p>'+esc(d[k])+'</p>'}
    ${bad.filter(x=>x.key===k).map(x=>'<small class="loss">'+esc(x.why)+'</small>').join('')}</section>`;
  return `<div class="st-columns"><div class="stack">${side}${block('草稿说明','<p>'+esc(w.draft.note)+'</p><small>点击 F1–F5 核查来源、负责人及影响范围。</small>',link('stPrompt','查看提示词'))}</div>
    <section class="card"><div class="spread sectionhead"><h2>英文 Listing</h2><div class="controls">${editable()?action('stGenerate','生成与选稿','sparkle'):''}${link('stCopy','复制草稿')}</div></div>
    ${S.fields.map(row).join('')}</section></div>`
 }
 function factPage(){
  const w=work();
  return block('商品证据 · PB-01',S.ids.map(id=>{
    const f=w.facts[id];
    return `<section class="st-line"><div class="spread"><b>${id}　${S.facts[id][0]}　${tag(f.valid?'演练核准':'暂停使用',f.valid?'':'warn')}</b>${link('stFact:'+id,'影响范围 →')}</div>
      <p>${S.facts[id][1]}</p><small>v${f.rev}　·　${esc(f.source)}　·　${esc(f.owner)}　·　${f.date}</small></section>`
  }).join('')+'<p>资料来自概念样本。主管可更新证据来源和核实状态。实物规格变化需先暂停使用，再修改产品资料和审核规则。</p>')+
  block('选词记录',table(['表达','决定','理由'],S.terms.map(([t,c,r])=>[t,tag(c,c==='拒绝'?'warn':c==='观察'?'gray':''),r])),'<a href="#research">市场洞察 →</a>')+
  block('待验证的买家问题','<p>演练评论 EX-8 提到“配件是否随附，图片没有说清”。用 F5 核对包装、第五条卖点和视频尾帧。外部导入不会自动成为商品事实。</p>','<a href="samples/voice.csv" download>查看演练源表</a>')
 }
 function fact(id){
  const w=work(),f=w.facts[id];
  modalBody(id+'　'+S.facts[id][0],`<div class="notice">${S.facts[id][1]}</div>
    ${kv('证据版本','v'+f.rev+' · '+(f.valid?'演练核准':'暂停使用'))}${kv('来源',esc(f.source))}${kv('负责人 / 核对日',esc(f.owner)+' · '+f.date)}
    <div><b>变更后需重审</b><p>${S.affected(w,id).join('、')}</p></div>
    ${f.note?'<p>最近修订　'+esc(f.note)+'</p>':''}
    ${manager()?btn('stFactEdit:'+id,'修订证据记录'):action('account','主管可修订证据') }`)
 }
 function editFact(id){
  const f=work().facts[id];
  modalBody('修订 '+id+' · '+S.facts[id][0],`<p>${S.facts[id][1]}</p><label>资料编号 / 来源<input id="stSource" maxlength="90" value="${esc(f.source)}"></label>
   <div class="pair"><label>负责人<input id="stOwner" maxlength="40" value="${esc(f.owner)}"></label><label>核对日<input type="date" id="stDate" value="${today()}"></label></div>
   ${selectField('stValid',[['hold','暂停使用 · 待核实'],['yes','已按演练资料重新核准']],'hold','状态')}
   ${note('修订原因与核查结论')}<div class="notice">原审批会失效。既有回执和历史记录仍保留，不会自动撤销外部操作。</div>${btn('stFactSave:'+id,'保存 v'+(f.rev+1))}`)
 }
 function mediaPage(){
  const w=work();
  return `<div class="spread"><p>场景图只改变尺寸提示。用手机缩略图检查声明，再看原图。</p>${action('stScreen',mobile?'恢复大图':'手机缩略图')}</div>
    <div class="st-gallery ${mobile?'compact':''}">${['main','sizeCard','use','variant','film'].map(k=>block(assetName(k),
      `<div class="st-view">${artwork(k,true)}</div><p>${S.assets[k][3]}</p><div>${refs(S.assets[k][2])}</div>
      <div class="spread"><small>${k==='film'?'程序制作 · 15 秒':'AI 概念图 · 排版样稿'}</small>${dl('assets/'+S.assets[k][1],'原文件')}</div>
      ${editable()&&!files().includes(k)?action('stSelect:'+k,'改用此场景图'):''}`,files().includes(k)?tag('已选'):tag('备选','gray'))).join('')}</div>
   ${block('交付前检查',table(['时段','画面与信息','核查点'],[['0–3 秒','线材混放','道具声明可读'],['3–7 秒','分别固定线材','四个弹力环'],['7–13 秒','取放与分区','一个拉链网袋'],['13–15 秒','包装声明','不含配件']]))}
   <div class="notice">本组素材沿用项目内已有的概念图与短片，没有实拍授权，仅供内部演练。正式使用前需要补充实物、原件授权与站点规格审查。</div>`
 }
 function edit(data=work().draft.data,origin='人工修订',variant=work().draft.variant,description='',info={}){
  editStart=performance.now();sourceInfo=info;
  modalBody('编辑上架草稿',`<div class="spread">${tag(origin)}<small>仅保存草稿，不自动提交。</small></div>
    ${S.fields.map(k=>`<label>${S.schema[k][0]} · ${refsText(S.schema[k][1])}<textarea rows="${k==='detail'?4:2}" data-st-field="${k}" maxlength="${k==='detail'?1100:350}" ${['size','color','pack'].includes(k)?'readonly':''}>${esc(data[k])}</textarea><small>${S.schema[k][2]}</small></label>`).join('')}
    <label>场景选择${selectField('stScene',[['use','A · 场景与配件说明'],['variant','B · 增加尺寸行']],variant,'场景选择')}</label>
    ${note('修订说明',description)}<div id="stLive" class="notice"></div>
    ${footerActions(action('dismiss','取消'),btn('stSave:'+origin,'保存草稿','save'))}`,true);
  const checkNow=()=>{
    const a=S.issues(readData(),work().facts);
    $('#stLive').textContent=a.length?a.map(x=>(S.schema[x.key]?.[0]||x.key)+' · '+x.why).join('\n'):'规则初筛通过，仍需人工核对事实和素材。'
  };
  for(const el of document.querySelectorAll('[data-st-field]'))el.addEventListener('input',checkNow);
  checkNow()
 }
 const readData=()=>Object.fromEntries([...document.querySelectorAll('[data-st-field]')].map(el=>[el.dataset.stField,el.value]));
 function generate(){
   modalBody('生成与选稿',`<p>可先预览和修订，再保存到工作区。样稿均为预先编写的示例。</p>
    ${[0,1].map(i=>`<section class="st-line"><b>${i?'B · 强调分区':'A · 强调线材整理'}</b><p>${S.sample(i).title}</p>${action('stSample:'+i,'预览样稿 '+(i?'B':'A'))}</section>`).join('')}
    <div class="controls">${action('stRisk','演练 · 防水与赠品错误')}${btn('stPaste','粘贴 AI 返回稿')}</div>
    <div class="notice">${service&&aiEnabled?'已配置本机模型。仅发送本项目固定的 F1–F5 事实和样稿，不发送评论、经营数据或负责人。':'当前未接入在线生成。可通过本机服务配置 Ollama，或复制提示词，在获准的工具中使用。'}</div>
    ${footerActions(action('stPrompt','查看提示词'),service&&aiEnabled?btn('stModel','调用本机模型'):'')}`)
 }
 async function model(){
   const b=$('[data-op="stModel"]'),rev=state.rev,start=performance.now();
   b.disabled=true;b.textContent='正在生成…';
   try{
     const r=await api('listing',{rev});
     if(b.isConnected&&state?.rev===r.rev&&$('#dialog').open)edit(r.data,'本地模型草稿',work().draft.variant,'模型 '+r.model+' · 待人工核对',{tool:r.model,generationMs:Math.round(performance.now()-start)})
   }finally{b.disabled=false;b.textContent='调用本机模型'}
 }
 function prompt(){
   modalBody('PB-01 · 英文上架提示词','<textarea readonly rows="13">'+esc(S.prompt(work()))+'</textarea>'+action('stPromptCopy','复制提示词'))
 }
 function submit(){
   modalBody('提交 R'+(work().versions.length+1)+' · 核对素材',`<p>送审会锁定当前 10 项文案与属性、4 份素材和 5 条证据。请逐项确认。</p>
   ${files().map(k=>check(k,assetName(k)+'　'+S.assets[k][3])).join('')}
   <div class="notice">${esc(work().draft.note)}　仅供演练，不触发平台操作。</div>${btn('stDoSubmit','确认送审')}`)
 }

 function diff(old,d,f){
  if(!old)return '<p>首次送审，无上一版本。</p>';
  const rows=[];
  for(const k of S.fields)if(old.data[k]!==d.data[k])rows.push([S.schema[k][0],esc(old.data[k]),esc(d.data[k])]);
  if(old.variant!==d.variant)rows.push(['场景副图',assetName(old.variant),assetName(d.variant)]);
  for(const id of S.ids)if(old.facts[id].rev!==f[id].rev)rows.push([id+' · '+S.facts[id][0],'v'+old.facts[id].rev,'v'+f[id].rev]);
  return rows.length?table(['变更位置','R'+old.id,'新内容'],rows):'<p>对比 R'+old.id+'，文案、选图与证据版本未变。</p>'
 }
 const find=n=>work().versions.find(v=>v.id===+n);
 function history(){
  const w=work(),v=latest(),p=phase(),controls=[];
  if(v?.receipt)controls.push(action('ipFromStudio','核验页面与效果','chart'));
  if(p==='pending'||p==='draft'||p==='returned'||p==='stale')controls.push(task());
  if(p==='approved'&&operator())controls.push(btn('stReceipt','记录模拟执行'));
  if(p==='executed'&&manager())controls.push(btn('stCheck','登记复盘'));
  if(p==='approved'||p==='executed')controls.push(link('account','切换身份'));
  const versions=w.versions.slice().reverse().map(x=>{
    const current=x===v&&!w.dirty&&!S.stale(w,x);
    return `<div class="st-line"><div class="spread"><div><b>R${x.id}　</b>${phaseTag(x.status)} ${current?'':tag('历史记录','gray')}　<small>${when(x.submitted.at)}</small></div>
     <div class="controls">${link('stSnapshot:'+x.id,'详情与差异')}${link('stPack:'+x.id,'导出')}
     ${editable()?link('stReuse:'+x.id,'复用为新稿'):''}</div></div>
     <p>${esc(x.note)}</p>${x.review?'<small>主管意见　'+esc(x.review.note)+'</small>':''}
     ${x.receipt?'<p>模拟回执 '+esc(x.receipt.ref)+' · '+esc(x.receipt.note)+' · 复查日 '+x.receipt.due+'</p>':''}
     ${x.check?'<p>复盘 · '+x.check.result+'　'+esc(x.check.note)+'</p>':''}</div>`
  }).join('');
  return block('交接与复查','<p>运营提交上架包 → 主管逐项核准 → 运营登记模拟回执 → 核验页面 → 到期复查。审批与实际执行分别记录。证据变化后旧版保留供追溯。</p><div class="controls">'+controls.join('')+'</div>')+
    (w.dirty||p==='stale'?block('当前稿与上次送审差异',diff(v,w.draft,w.facts)):'')+
    block('送审历史 · '+w.versions.length,versions||'<p>还没有送审记录。请先检查英文稿和四份素材，切换至运营后提交。</p>')+
    block('操作记录',state.events.filter(e=>e.type.startsWith('studio')).slice(0,10).map(e=>`<div class="st-line"><b>${F.commands[e.type]}</b>　<small>${D.roles[e.actor]} · ${when(e.at)}</small><p>${esc(e.detail)}</p></div>`).join('')||'<p>首次保存后会记录操作。</p>','<a href="#imports">全部记录 →</a>')
 }
 function snapshot(v,review=false){
   const keys=S.fields.concat(v.files);
   const items=keys.map(k=>{
     const isText=S.fields.includes(k),a=S.assets[k],label=isText?S.schema[k][0]:a[0];
     const info=isText?esc(v.data[k]):a[3];
     return `<div class="st-line"><div class="spread"><b>${label}</b><small>${refsText(isText?v.refs[k]:a[2])}</small></div>
       ${isText?'':'<div class="st-review-art">'+artwork(k,true)+'</div>'}
       ${review?check(k,info):'<p>'+info+'</p>'}</div>`
   }).join('');
   const panel=review?`<label>退回时标记问题位置${selectField('stTarget',keys.map(k=>[k,(S.schema[k]||S.assets[k])[0]]),'title','退回位置')}</label>
     ${note('审核意见 · 必填')}${footerActions(action('stDecide:returned','退回修改'),btn('stDecide:approved','逐项核准'))}`:
     action('stPack:'+v.id,'导出记录','save');
   modalBody((review?'主管复核':'版本快照')+' · R'+v.id,
     `<p>${esc(v.origin)}　·　${esc(v.note)}</p>${v.metrics?.editMs!=null?'<small>本次编辑窗口 '+(v.metrics.editMs/1000).toFixed(1)+' 秒 · '+esc(v.metrics.tool||v.origin)+(v.metrics.generationMs!=null?' · 生成请求 '+(v.metrics.generationMs/1000).toFixed(1)+' 秒':'')+'，仅供复盘</small>':''}<div class="notice">${review?'请对照下方证据逐项打勾。发现任何缺乏依据的承诺，请标记位置并退回。':'这是送审时的记录，素材预览指向当前文件。原文件指纹保存在导出清单。'}</div>
     ${diff(find(v.id-1),v,v.facts)}<details open><summary>送审时的商品依据</summary>
     ${S.ids.map(id=>'<p><b>'+id+' · v'+v.facts[id].rev+'</b>　'+esc(v.evidence[id][1])+'<br><small>'+esc(v.facts[id].source)+' · '+v.facts[id].date+'</small></p>').join('')}</details>
     <div>${items}</div>${panel}`,true)
 }
 function exportPanel(n){
  const b=S.pack(work(),+n);
  modalBody('交付文件 · R'+n,`<div class="notice">${b.usage}</div>
    <p>可读简报含文案、逐项依据、审核意见和素材路径。JSON 另含送审批次、素材 SHA-256、模拟回执与复查记录。</p>
    <div class="controls">${action('stJson:'+n,'下载 JSON','save')}${action('stMd:'+n,'下载简报','save')}</div>
    ${b.valid?(location.protocol==='file:'?'<p>离线双击模式可下载清单。请从公开演示或本机服务导出带原始素材的 ZIP。</p>':btn('stZip:'+n,'打包文案与四份素材','save')):'<small>未核准或失效的版本不能打包为交付 ZIP。</small>'}`)
 }
 function brief(b){
  const v=b.version,safe=x=>String(x).replace(/\s+/g,' ').replace(/[\\`*_#[\]<>|!~&]/g,x=>'\\'+x);
  return ['# PackBrief · PB-01 / US · R'+v.id,b.usage,'稿源　'+safe(v.origin)+' · '+safe(v.note),
   '## 英文商品页',...S.fields.map(k=>'### '+S.schema[k][0]+'　'+refsText(v.refs[k])+'\n\n'+safe(v.data[k])+'\n\n'+S.schema[k][2]),
   '## 商品证据',...S.ids.map(id=>id+' v'+v.facts[id].rev+'　'+v.evidence[id][1]+'　'+safe(v.facts[id].source)+' · '+safe(v.facts[id].owner)+' · '+v.facts[id].date),
   '## 选词说明',...S.terms.map(x=>x.join('　')),'## 概念素材 · 无实拍授权',...b.media.map(m=>m.path+'　'+refsText(m.facts)+'　'+m.check),
   '## 审核与复查','送审时间 '+v.submitted.at,v.review?S.labels[v.status]+' · '+safe(v.review.note):'未审核',
   v.receipt?'模拟回执 '+safe(v.receipt.ref)+' · '+safe(v.receipt.note)+' · 复查日 '+v.receipt.due:'没有执行回执',
   v.check?v.check.result+' · '+safe(v.check.note):'未复盘'].join('\n\n')
 }
 // A blind sample is shown one candidate at a time. Times are reviewer elapsed time, never AI generation times.
 let trial;
 function lab(){
  const rows=work().scores;
  const metrics=S.summarize(rows);
  return block('两组提示词 · '+rows.length+' / 10','<p>同一输入对比两条固定样例。随机隐藏提示词分组，依次阅读两稿，记录是否可采纳及阅读耗时。包含人为植入的错误，只供练习审核，不代表模型表现。</p>'+
   '<div class="st-band"><i style="width:'+rows.length*10+'%"></i></div>'+
   table(['示例组','已评','通过','首选','阅读时间中位数'],metrics.map(m=>[m.label,m.n,m.accepted,m.wins,m.median===null?'—':(m.median/1000).toFixed(1)+' 秒']))+
   '<p>时间包含阅读与操作，不含生成和实际修订工时。离开弹窗将放弃本次未完成的评测。</p>',
   rows.length<10&&role!=='viewer'?btn('stTrial','开始下一组'):'')+
   block('判断记录',rows.length?table(['样本','结论','依据','时间'],rows.map(r=>[S.cases[r.i][0],r.pick<0?'不选优':metrics[r.pick].label,esc(r.note),when(r.at)])):'<p>尚未评测，未填入模拟通过率。</p>',rows.length?action('stScores','导出评测','save'):'')
 }
 function begin(){
  const i=S.cases.findIndex((x,n)=>!work().scores.some(r=>r.i===n));if(i<0)return;
  trial={i,first:Math.random()<0.5?1:0,pass:[false,false],ms:[0,0]};
  round(0)
 }
 function round(n){
  const {i,first}=trial,t=S.cases[i];
  const a=first^n;
  modalBody('样本 '+(i+1)+' · '+t[0],'<p>'+t[1]+'</p><div class="notice">候选 '+(n?'乙':'甲')+'<h2>'+t[a+2]+'</h2></div>'+
   '<small>仅按提供的事实判断是否可以采用这句表达。</small>'+footerActions(action('stJudge:'+n+':0','需退回'),btn('stJudge:'+n+':1','可采用')));
  trial.start=performance.now()
 }
 function judge(n,ok){
   const {first,i}=trial,k=first^(+n),group=S.order[i]^k;
   trial.ms[group]=Math.max(1,Math.round(performance.now()-trial.start));trial.pass[group]=ok==='1';
   if(n==='0')return round(1);
   const options=[['-1','不选优 / 两稿都退回']];
   for(const pos of [0,1]){
     const current=first^pos,g=S.order[i]^current;
     if(trial.pass[g])options.push([String(g),(pos?'乙':'甲')+' · '+S.cases[i][2+current]])
   }
   modalBody('记录评审结论',selectField('stPick',options,'-1','质量达标后的偏好稿')+note('采纳或退回依据')+btn('stVote','保存盲评'))
 }

 async function currentPack(n){
   const live=service?(await api('state')).state:localRead();
   D.assert(live.rev===state.rev,'工作区已变更，请刷新后再导出');
   return S.pack(S.get(live),+n)
 }
 const actions={
  stTab:to,stArt:k=>{focus=k;renderOps()},stFact:fact,stFactEdit:editFact,
  stFactSave:key=>commit({type:'studioFact',key,valid:val('stValid')==='yes',date:val('stDate'),owner:val('stOwner'),source:val('stSource'),note:val('stNote')}),
  stCopy:()=>copy(Object.values(work().draft.data).join('\n\n')),
  stEdit:()=>edit(),stGenerate:generate,stPrompt:prompt,stPromptCopy:()=>copy(S.prompt(work())),stModel:model,
  stPaste:()=>modalBody('粘贴外部 AI 返回稿',`<p>使用固定商品提示词生成十个字段。先核对来源，去除敏感信息。只解析 JSON，不会自动保存或发送至外部。</p>
    <label>生成工具与版本<input id="stTool" maxlength="90" placeholder="请输入实际工具和版本"></label>
    <label>返回内容<textarea id="stPaste" rows="10" maxlength="5000" placeholder="粘贴 JSON，或用下方结构样例演练"></textarea></label>
    ${footerActions(action('stExample','填入结构样例'),btn('stParse','解析并检查'))}`),
  stExample:()=>{$('#stTool').value='演练 · 固定样稿 B';$('#stPaste').value=JSON.stringify(S.sample(1),null,2)},
  stParse:()=>{
    const tool=val('stTool').trim();D.assert(tool,'请注明工具与版本');
    let data;try{data=S.parseOutput(val('stPaste'))}catch{throw Error('无法读取。请核对十个字段和 JSON 引号，原草稿未改变。')}
    const demo=tool==='演练 · 固定样稿 B';
    edit(data,demo?'固定样稿 B':'外部 AI 草稿',work().draft.variant,'来源 '+tool+' · 人工复核',{tool})
  },
  stSample:i=>edit(S.sample(+i),'固定样稿 '+(+i?'B':'A'),work().draft.variant,+i?'强调网袋分区，保留空包声明。':'强调出行收纳，核对四个弹力环。'),
  stRisk:()=>edit({...S.sample(),title:'Waterproof Travel Cable Organizer, Olive Green',b5:'Includes a free charger and four cables.'},'风险示例','use','反例 · 测试拦截防水和赠品承诺。'),
  stSelect:k=>edit(work().draft.data,'人工修订',k,'场景图切换为 '+assetName(k)+'，复核尺寸提示。'),
  stSave:async origin=>{
    const variant=val('stScene'),data=readData();
    const i=['固定样稿 A','固定样稿 B'].indexOf(origin);
    if(i>=0&&S.fields.some(k=>data[k]!==S.sample(i)[k]))origin='人工修订';
    if(await commit({type:'studioSave',origin,data,variant,metrics:{...sourceInfo,editMs:Math.round(performance.now()-editStart)},note:val('stNote')})){focus=variant;to(0)}
  },
  stProblems:()=>modalBody('送审前需处理',problems().map(x=>'<p><b>'+esc(S.schema[x.key]?.[0]||x.key)+'</b>　'+esc(x.why)+'</p>').join('')+(editable()?action('stEdit','修改文案')+action('stGenerate','重新选稿'):'')),
  stScreen:()=>{mobile=!mobile;renderOps()},
  stSubmit:submit,stDoSubmit:async()=>{if(await commit({type:'studioSubmit',checked:checks()}))to(3)},
  stReview:()=>snapshot(latest(),true),stSnapshot:n=>snapshot(find(n)),
  stDecide:decision=>commit({type:'studioReview',id:latest().id,checked:checks(),target:val('stTarget'),note:val('stNote'),decision}),
  stReuse:n=>modalBody('复用 R'+n,'<p>将替换当前草稿，保留历史送审版本。按当前证据重新校验，需要再次送审。</p>'+note('复用原因')+btn('stRestore:'+n,'复制为新草稿')),
  stRestore:id=>commit({type:'studioRestore',id:+id,note:val('stNote')}),
  stReceipt:()=>modalBody('记录模拟执行','<p>只记录演练事件。没有连接卖家平台，不能作为真实发布凭证。</p><label>演练回执编号<input id="stRef" maxlength="80" placeholder="SIM-001"></label><label>复查日<input type="date" id="stDue" min="'+today()+'" value="'+D.iso(Date.parse(today())+7*86400000)+'"></label>'+note('执行范围与待核对内容')+btn('stPost','保存模拟回执')),
  stPost:()=>commit({type:'studioReceipt',id:latest().id,due:val('stDue'),ref:val('stRef'),note:val('stNote')}),
  stCheck:()=>modalBody('效果复查','<p>复查日 '+latest().receipt.due+'。判定符合预期须已核验页面、观察完整、无已知干扰、咨询率未上升且保留建议已获批。</p>'+selectField('stResult',['样本不足','需返工','符合预期'].map(k=>[k,k]),'样本不足','复盘结论')+note('核验依据、限制和后续动作')+btn('stClose','记录复查')),
  stClose:()=>commit({type:'studioCheck',id:latest().id,result:val('stResult'),note:val('stNote')}),
  stPack:exportPanel,
  stJson:async n=>download('PB-01-R'+n+'.json',JSON.stringify(await currentPack(n),null,2),'application/json'),
  stMd:async n=>download('PB-01-R'+n+'.md',brief(await currentPack(n)),'text/markdown'),
  stZip:async n=>{
    const b=S.pack(work(),+n),rev=state.rev;
    D.assert(b.valid,'需要有效核准版本');
    const blob=await Bundle.build(b,brief(b));
    const live=service?(await api('state')).state:localRead();
    D.assert(rev===live.rev&&S.pack(S.get(live),+n).valid,'工作区已更新，请刷新再导出');
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='PB-01-R'+n+'-demo.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  },
  stTrial:begin,stJudge:judge,stVote:()=>commit({type:'studioScore',i:trial.i,pick:+val('stPick'),pass:trial.pass,ms:trial.ms,note:val('stNote')}),
  stScores:()=>download('PB-01-评测.json',JSON.stringify({scope:'固定样例评审 · 非模型实测',summary:S.summarize(work().scores),items:work().scores.map(r=>({...r,input:S.cases[r.i],firstGroup:S.order[r.i]}))},null,2),'application/json')
 };
 return {actions,page}
})();
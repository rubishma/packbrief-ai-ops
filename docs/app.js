// 页面共用组件和文本转义
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icons={
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 lens:'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M6 11l3-3 2 3 3-4',
 pen:'M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7 M13 15l-5 1 1-5 9-9 4 4z',
 photo:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 17l5-5 4 4 4-5 5 5 M13 8a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0',
 chart:'M3 3v18h18 M7 14l5-5 3 3 6-7 M16 5h5v5',
 lab:'M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3 M7 15h10',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 arrow:'M4 12h16m-6-6 6 6-6 6',next:'m9 6 6 6-6 6',x:'M6 6l12 12M6 18 18 6',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2q-8 10 0 20 8-10 0-20',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 5 2q-2 1-2 3M12 17v.1',
 save:'M12 3v12m-5-5 5 5 5-5 M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 eye:'M2 12Q12-3 22 12 12 27 2 12 M15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0',
 cursor:'M9 9l12 5-5 2-2 5z M4 4l2 2 M10 2v3 M2 10h3 M16 4l-2 2 M4 16l2-2',
 bag:'M5 7h14l2 14H3L5 7 M9 10V6a3 3 0 1 1 6 0v4',
 target:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l9-9m-5 1v4h4',
 sparkle:'m10 3 2.3 6.6L19 12l-6.7 2.4L10 21l-2.4-6.6L1 12l6.6-2.4z M19 2v6 M16 5h6',
 play:'M7 4l13 8-13 8z',copy:'M8 8h12v13H8zM16 5V3H4v13h1',date:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4'
};
const ico=k=>k?`<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`:'';
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const button=(a,label,i='',cls='btn')=>`<button class="${cls}" data-do="${a}">${ico(i)}${label}</button>`;
const go=(page,s)=>`<a class="text" href="#${page}">${s} ${ico('arrow')}</a>`;
const ext=(url,s)=>`<a href="${url}" class="text" target="_blank" rel="noopener noreferrer">${s} ↗</a>`;
const tag=(s,c='')=>`<span class="tag ${c}">${s}</span>`;
const tabs=(a,items,active)=>`<div class="tabs">${items.map((s,i)=>`<button data-do="${a}:${i}" aria-pressed="${i===active}" class="${i===active?'on':''}">${s}</button>`).join('')}</div>`;
const table=(fields,rows,c='')=>`<div class="tablebox"><table class="${c}"><thead><tr>${fields.map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const head=(t,sub,actions='')=>`<div class="spread title"><div><h1>${t}</h1><p>${sub}</p></div><div class="controls">${actions}</div></div>`;
const num=x=>x.toLocaleString('en-US'),fmt=(x,k)=>['ctr','cvr'].includes(k)?pct(x):num(x);
const dl=(url,s)=>`<a href="${url}" download class="btn">${ico('save')}${s}</a>`;
function modal(title,html,wide=false){
 const d=$('#dialog');d.className=wide?'wide':'';
 d.innerHTML=`<div class="spread sectionhead"><h2 id="dialogTitle">${title}</h2><button class="icon" data-do="close" aria-label="关闭">${ico('x')}</button></div>${html}`;
 d.showModal(); d.scrollTop=0
}
$('#dialog').onclose=()=>{if(!$('#dialog').open)$('#dialog').innerHTML=''};
let toastTimer;
function toast(s){$('#toast').textContent=s;$('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',2600)}
function download(name,txt,type='text/plain'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',txt],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)
}
async function copy(txt){try{await navigator.clipboard.writeText(txt);toast('已复制到剪贴板')}catch{modal('请按 Ctrl + C 复制',`<textarea id="manual" rows="9" readonly>${escapeText(txt)}</textarea>`);$('#manual').select()}}
// 页面状态只存在当前标签页内。
const pages=[['home','经营总览','home'],['goods','商品与库存','bag'],['ads','广告诊断','target'],['research','市场洞察','lens'],['studio','上架工作台','pen'],['impact','上线复盘','chart'],['content','AI 内容审校','sparkle'],['tasks','任务与审批','book'],['imports','数据中心','chart'],['overview','流量趋势','chart'],['market','市场调研','lens'],['listing','商品文案','pen'],['media','视觉素材','photo'],['review','归因拆解','chart'],['lab','实验计划','lab']];
const main=$('#main');
$$('[data-i]').forEach(el=>el.innerHTML=ico(el.dataset.i));
$('#nav').innerHTML='<small>工作台</small>'+pages.map(([key,title,i],idx)=>(idx===4?'<hr><small>分析与优化</small>':'')+`<a href="#${key}">${ico(i)}${title}</a>`).join('');
let page,rows=sample.map(r=>r.slice()),metric=1,period=1,activeWord=0,filter=0,query='',trend=null,version=0,fact=0,asset=0,custom=null,lab=0;
const changed=()=>JSON.stringify(rows)!==JSON.stringify(sample);
const totals=()=>[stats(rows.slice(0,7)),stats(rows.slice(7)),stats(rows)];
const measures=[['views','曝光量','eye','#0a956d','#e4f7ee'],['clicks','点击量','cursor','#447ce3','#eaf2ff'],['orders','归因订单','bag','#df8a35','#fff3df'],['cvr','转化率','target','#8a64ce','#f1ebff'],['ctr','点击率']];
function route(){
 const hash=location.hash.slice(1);
   const destination=hash==='retail'?'impact':hash;
   if(hash==='retail')ImpactUI.setTab(4);
   else if(hash==='impact'&&ImpactUI.isRetail())ImpactUI.setTab(0);
   const idx=Math.max(0,pages.findIndex(p=>p[0]===destination));
 page=pages[idx][0];document.title=pages[idx][1]+' · PackBrief';$('#crumb').textContent=pages[idx][1];
 $$('#nav a').forEach((a,i)=>{a.classList.toggle('active',i===idx);if(i===idx)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 $('#dialog').close();render();window.scrollTo(0,0)
}
function render(){renderOps()}
function legacyRender(){main.innerHTML=({overview,market,listing:listingPage,media,review:analysisPage,lab:experiment})[page]();if(page==='overview')draw();if(page==='market')wordRows()}
const date=i=>'11/'+String(i+1).padStart(2,'0');
const days=k=>rows.map(r=>stats([r])[k]);
function spark(data,color,k){
 let hi=Math.max(...data,1),lo=Math.min(...data),points=data.map((v,i)=>[i*90/(data.length-1),36-29*(v-lo)/(hi-lo||1)]);
 let d=smooth(points);
 return `<svg class="spark" aria-hidden="true" viewBox="0 0 92 48"><defs><linearGradient id="s${k}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${d}V48H0Z" fill="url(#s${k})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round"/></svg>`
}
function smooth(points){
 return points.map(([x,y],i)=>{if(!i)return 'M'+x+' '+y;let [a,b]=points[i-1],dx=(x-a)*.38;return `C${a+dx} ${b} ${x-dx} ${y} ${x} ${y}`}).join('')
}
// 运营概览与趋势图
function overview(){
 let [a,b,all]=totals(),current=[a,b,all][period],rec=review(a,b);
 let compare=period===1;
 const range=['11/01 – 11/07','11/08 – 11/14','11/01 – 11/14'];
 return head('流量趋势','旅行数码收纳包 · PB-01　/　模拟广告数据'+(changed()?'（已编辑）':''),`<select id="period" aria-label="统计周期">${range.map((r,i)=>`<option value="${i}" ${period===i?'selected':''}>${['第 1 周','第 2 周','两周合计'][i]}　${r}</option>`).join('')}</select>`+button('export','导出复盘','save','btn primary'))+
 `<div class="stack"><div class="metrics">${measures.slice(0,4).map(([key,name,ic,col,tint],i)=>{
  let diff=key==='cvr'?delta(b[key],a[key]):rate(b[key]-a[key],a[key]);
  let label=diff==null?'无基准':(diff>0?'↑ ':diff<0?'↓ ':'')+Math.abs(diff).toFixed(1)+(i===3?' pp':'%');
  let dd=days(key),txt=fmt(current[key],key);
  return `<button data-do="metric:${i}" aria-label="在趋势图查看${name}" class="card metric ${txt.length>7?'long':''}" style="--tone:${col};--tint:${tint}"><span class="row"><span class="tile">${ico(ic)}</span>${name}</span><strong class="big">${txt}</strong><small>${compare?`<span class="change ${diff<0?'warn':''}">${label}</span>较上周`:range[period]+' · '+(period===0?'7 天':'14 天')}</small>${dd.includes(null)?'':spark(period===2?dd:dd.slice(period*7,period*7+7),col,key)}</button>`
 }).join('')}</div>
 <div class="grid"><section class="card graph"><div class="spread"><h2>流量与转化趋势</h2>${tabs('metric',['曝光','点击','订单','转化率','点击率'],metric)}</div>
 <div class="legend"><span>${period===2?'连续 14 天':period===0?'第 1 周':'第 2 周'}</span>${period===1?'<span>第 1 周（对应前 7 天）</span>':''}</div>
 <div class="plot" id="plot"></div><div class="spread chartfoot"><span>点击率 <strong>${pct(current.ctr)}</strong></span><span>点击后转化率 <strong>${pct(current.cvr)}</strong></span>${go('review','查看明细')}</div></section>
 <section class="card product"><button data-do="film" class="cover" aria-label="播放 15 秒概念短片"><img src="assets/poster.png" alt="机场里的橄榄绿色收纳包"><span class="play">${ico('play')} 00:15</span></button><div class="pad"><div class="spread"><span class="sku">PB-01　/　OLIVE</span>${tag('虚拟样品','gray')}</div><h2>旅行数码收纳包</h2><small>Travel Cable Organizer</small><div class="spread">${go('listing','查看商品文案')}${go('media','浏览素材')}</div></div></section>
 </div>
 <div class="grid"><section class="card"><div class="spread sectionhead"><h2>两周点击构成</h2><div class="row"><span class="key">精准词</span><span class="key orange">泛词</span></div></div>
 ${[a,b].map((s,i)=>`<div class="spread small"><b>第 ${i+1} 周　·　${num(s.clicks)} 次点击</b><span>泛词占比 ${pct(s.groups[1][3])}</span></div><div class="bar">${s.groups.map(g=>`<i style="width:${g[3]||0}%"></i>`).join('')}</div>`).join('')}
 <div class="spread"><small>按搜索意图分组，独立于上方日期筛选。</small>${button('edit','编辑数据','pen','text')}</div></section>
 <section class="card insight"><div class="row">${ico('sparkle')}<b>本次复盘建议</b></div><h2 style="margin-top:11px">${rec[0]}</h2><p>${rec[2]}</p>${go('review','查看判断依据')}</section></div></div>`
}
function draw(){
 const el=$('#plot');if(!el)return;
 let [key,name]=measures[metric],data=days(key),values=period===2?data:data.slice(period*7,period*7+7),last=period===1?data.slice(0,7):[];
 let W=el.clientWidth,H=el.clientHeight,top=15,base=H-30,hi=Math.max(...values,...last,1);
 let unit=Math.pow(10,Math.floor(Math.log10(hi/4))),step=Math.ceil(hi/4/unit)*unit;
 let yLabel=i=>Number((i*step).toFixed(3)).toLocaleString('en-US')+(metric>=3?'%':'');
 let left=12+yLabel(4).length*7,x=i=>left+(W-left-18)*i/(values.length-1),y=v=>base-(base-top)*v/(step*4);
 function line(v,other){
  let pts=v.map((v,i)=>[x(i),y(v)]),d=smooth(pts),col=other?'#e8a15c':'#119368';
  let paths=v.includes(null)?v.map((n,i)=>n!=null&&i&&v[i-1]!=null?smooth(pts.slice(i-1,i+1)):'').join(' '):d;
  return (!other&&!v.includes(null)?`<path d="${d} V${base}H${left}Z" fill="url(#fade)"/>`:'')+`<path d="${paths}" fill="none" stroke="${col}" stroke-width="${other?2.2:3}" ${other?'stroke-dasharray="6 5"':''}/>`+pts.map(([a,b],i)=>v[i]==null?'':`<circle cx="${a}" cy="${b}" r="${other?3:4}" fill="white" stroke="${col}" stroke-width="2"/>`).join('')
 }
 el.innerHTML=`<svg role="img" aria-label="每日${name}，${values.map(v=>fmt(v,key)).join('，')}" style="font-size:11px;fill:#788781"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#28ad7c" stop-opacity=".18"/><stop offset="1" stop-color="#28ad7c" stop-opacity=".01"/></linearGradient></defs>${[0,1,2,3,4].map(i=>`<text x="${left-12}" y="${y(i*step)+4}" text-anchor="end">${yLabel(i)}</text><path d="M${left} ${y(i*step)}H${W-15}" stroke="#dfe6e1" stroke-dasharray="4 4"/>`).join('')}
 ${line(values,false)}${last.length?line(last,true):''}
 ${values.map((v,i)=>W<535&&values.length===14&&i%2?'':`<text x="${x(i)}" y="${H-5}" text-anchor="middle">${date(i+(period===1?7:0))}</text>`).join('')}</svg><div class="tip" hidden></div>`;
 el.onpointermove=e=>{let i=Math.max(0,Math.min(values.length-1,Math.round((e.clientX-el.getBoundingClientRect().left-left)/(x(1)-left)))),tip=el.lastElementChild;tip.hidden=false;tip.innerHTML=name+'<br>'+date(i+(period===1?7:0))+'　'+fmt(values[i],key)+(last.length?'<br>'+date(i)+'　'+fmt(last[i],key):'');tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,x(i)+9))+'px'};
 el.onpointerleave=()=>el.lastElementChild.hidden=true
}
window.addEventListener('resize',draw);

const filters=['全部','标题','正文','备选','排除'];
// 竞品观察、关键词取舍、趋势数据导入
function market(){
 return head('市场调研','美国市场 · 3 个品牌样本与 18 个候选词。样本仅用于分析商品表达。',dl('data/keywords.csv','下载词表'))+
 `<div class="stack"><div class="trio">${brands.map(([brand,name,price,seen,use,url])=>`<article class="card brandcard"><div class="spread"><h2>${brand}</h2>${tag(price,'gray')}</div><small>${name}</small><p>${seen}</p><div class="notice">${use}</div>${ext(url,'品牌原页')}</article>`).join('')}</div>
 <section class="card"><div class="spread sectionhead"><h2>关键词取舍</h2>${tabs('filter',filters,filter)}<input type="search" class="search" id="query" placeholder="搜索英文词或中文意图" aria-label="搜索关键词" value="${escapeText(query)}"></div>
 <div class="grid"><div id="words"></div><div id="reason"></div></div></section>
 <section class="card stack"><div class="spread"><h2>Google Trends 对照</h2><div class="controls">${ext(trendLink,'美国近 12 个月')}${button('trend','导入趋势 CSV','chart')}${trend?button('clearTrend','清除导入'):''}</div></div>
 ${trend?`<p>本地导入 · ${trend.dates.join(' 至 ')} · ${trend.count} 个时间点。请核实导出地区为美国。</p>${table(['查询词','首期','末期','期间均值','最高指数'],trend.series.map(({name,values:v})=>[name,v[0],v.at(-1),(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1),Math.max(...v)]),'num')}`:'<p>暂无趋势证据。打开上方三词对比，下载“热度随时间变化”CSV 后导入。请保持原词序，使用英文日期格式 YYYY-MM-DD。数据只在本页会话中处理。</p>'}
 <small>Google 的 0–100 指数反映同一查询范围内的相对热度。低量词可能显示 0，&lt;1 按 0.5 近似。站内搜索量和销量均未采集。</small></section></div>`
}
function wordRows(){
 let visible=words.map((w,i)=>({w,i})).filter(({w})=>(!filter||w[2]===filters[filter])&&w.slice(0,2).join(' ').toLowerCase().includes(query.toLowerCase().trim()));
 if(!visible.some(r=>r.i===activeWord))activeWord=visible[0]?.i??-1;
 $('#words').innerHTML=visible.length?table(['候选词 · '+visible.length,'搜索意图','处理'],visible.map(({w,i})=>[button('word:'+i,w[0],'','text')+(i===activeWord?'<small class="mobilewhy">'+w[3]+'</small>':''),w[1],tag(w[2],w[2]==='排除'?'warn':w[2]==='备选'?'gray':'')])):'<p>没有匹配项。请换一个词或切回全部。</p>';
 $$('#words tbody tr').forEach((r,i)=>{r.className=visible[i].i===activeWord?'selected clickable':'clickable';r.dataset.do='word:'+visible[i].i});
 let w=words[activeWord];$('#reason').innerHTML=w?`<div class="notice"><small>选词依据　/　${w[4]}</small><h2 style="margin:12px 0">${w[0]}</h2>${tag(w[2],w[2]==='排除'?'warn':'')}<p style="margin:12px 0">${w[3]}</p>${go('listing','对照商品文案')}</div>`:''
}
// 两轮商品文案与本地风险检查
const versionName=()=>['标题 A','标题 B','初稿', '导入稿'][version];
const currentCopy=()=>version===2?draft:version===3?custom:listing;
function copyText(){let v=currentCopy();return [v.titles[version===1?1:0],...v.bullets.map(t=>'• '+t),v.detail].join('\n\n')}
function listingPage(){
 let v=currentCopy(),isFinal=version<2;
 return head('商品文案','预生成样例 · 点击定稿中的卖点，核对虚拟商品事实。',button('prompt','查看提示词','sparkle')+button('import','导入文案','pen')+button('copy','复制英文稿','copy','btn primary'))+
 `<div class="stack"><div class="grid"><section class="card"><div class="spread sectionhead"><h2>美国站 Listing</h2>${tabs('version',['标题 A','标题 B','初稿',...(custom?['导入稿']:[])],version)}</div>
 <small>商品标题　/　${v.titles[version===1?1:0].length} 个字符</small>
 <h2 class="lead" lang="en">${escapeText(v.titles[version===1?1:0])}</h2>
 <p>${isFinal?'F1 + F2　对照关键词表达，颜色和结构保持一致。':version===2?'初稿的两个标题分别强调弹力环与网袋，难以判断是关键词还是卖点起作用。':'导入稿待核实。请将每条陈述与右侧规格逐项对照。'}</p>
 <h3 style="margin-top:24px">五点描述</h3>${v.bullets.map((t,i)=>`<div class="fact ${isFinal&&fact===i?'chosen':''}">${isFinal?`<button data-do="fact:${i}" lang="en">${tag(reasons[i][0])}${escapeText(t)}</button>${fact===i?'<small>'+reasons[i][1]+'</small>':''}`:escapeText(t)}</div>`).join('')}
 <h3 style="margin-top:24px">详情描述</h3><p lang="en">${escapeText(v.detail)}</p>${isFinal?'<small>依据 F2、F3、F4、F5</small>':''}</section>
 <div class="stack"><section class="card"><div class="spread sectionhead"><h2>商品事实表</h2>${tag('虚拟样品','gray')}</div>${Object.entries(product).map(([id,t])=>`<div class="fact ${isFinal&&reasons[fact][0]===id?'chosen':''}"><b>${id}</b>　${t}</div>`).join('')}<p style="margin-top:15px">待确认项包括面料、防水测试、内尺寸与具体设备适配。</p></section>
 <section class="card insight"><h2>两轮文案复核</h2><p>初稿的 sold separately 暗示配件另售，没有依据。修订后用 not included 直接说明包装范围。</p>${button('prompt','查看两轮输入与输出','book','text')}</section></div>
 </div><section class="card stack"><div class="spread"><h2>英文文案风险检查</h2><div class="controls">${button('challenge','试一条风险样例')}${button('restoreText','还原当前稿')}</div></div><textarea id="check" rows="5" aria-label="英文文案检查">${escapeText(copyText())}</textarea><div id="issues" aria-live="polite">${issues(copyText())}</div><small>本地规则检查数量、常见承诺、配件和连续重复词。仅检查本框文本，不改写商品稿。导入稿缺少事实编号，需逐条补验。仍需人工核对事实和类目规则。</small></section></div>`
}
function issues(t){let err=audit(t);return t.trim()?err.length?err.map(s=>'<div class="issue">●　'+s+'</div>').join(''):'<div class="fine">未触发当前规则。发布前仍需人工复核。</div>':'请先输入待检查的英文文案。'}
function promptBox(i=1){
 const v=i?listing:draft;
 modal('AI 文案工作记录',`<div class="stack"><div class="spread">${tabs('prompt',['第 1 轮 · 基础稿','第 2 轮 · 约束稿'],i)}${button('copyPrompt:'+i,'复制提示词','copy')}</div>
 <pre class="notice">${prompts[i]}</pre><h3>两条标题与正文</h3><pre>${[...v.titles,...v.bullets,v.detail].join('\n\n')}</pre>
 <div class="notice">${i?'文案按 F1–F5 逐项标注，闭合尺寸换算成英寸，去掉另售暗示。待核实材质、性能与设备适配。':'初稿有 1 处缺少事实支持的另售暗示。两标题的卖点也不同。'}</div><small>Codex 辅助完成两版文案。这里展示静态记录，在线生成需要外部工具。</small></div>`)
}
function importBox(){
 modal('导入英文商品稿',`<div class="stack"><p>从外部 AI 结果中选一个标题，删除批注和空行。按标题、五条卖点、详情顺序填写 7 行。只保存在当前页面中。</p><textarea id="importText" rows="11" placeholder="英文标题&#10;卖点 1&#10;…&#10;详情" maxlength="6000"></textarea><div id="importError" role="alert"></div><div class="spread">${button('fill','填入示例')}${button('accept','导入并检查','pen','btn primary')}</div></div>`)
}
// 概念素材与迭代记录
const assets=[
 ['main.png','白底主图','空包展示','保留四个弹力环、网袋和橙色拉绳，移除所有配件。浅色背景与边缘仍需按实物重拍核验。'],
 ['size.png','尺寸副图','闭合外尺寸','只标注外部尺寸，不将外尺寸作为内部容量或适配承诺。'],
 ['use.png','场景副图','包装范围','用四根线材解释分区，补充 Pouch only，避免把演示配件当作赠品。'],
 ['packbrief.mp4','概念短片','15 秒 · 有声','从机场空包切到四环和拉链网袋特写，配件出现时同步说明包装范围，片尾重申只售空包。'],
 ['scene.png','主图初稿','含演示配件','场景图能够解释使用方式，但买家可能以为充电器和线材包含在内。改作副图素材。']
];
function film(){modal('PB-01　/　15 秒概念短片',`<video src="assets/packbrief.mp4" controls autoplay playsinline poster="assets/poster.png"></video><p>AI 概念图与原创动画。仅售空包，配件为演示道具。</p>`,true)}
function media(){
 let [file,label,note,why]=assets[asset];
 return head('视觉素材','AI 生成概念图与原创动画 · 仅用于虚拟商品演示。',button('compare','主图前后对照','photo')+dl('assets/'+file,'下载当前素材'))+
 `<div class="grid"><section class="card stack"><div class="spread"><h2>${label}</h2>${tag(note,'gray')}</div><div class="gallery">${asset===3?'<video src="assets/packbrief.mp4" controls playsinline poster="assets/poster.png"></video>':`<img src="assets/${file}" alt="${label}">`}</div><p>${why}</p></section><div class="stack"><section class="card"><h2 class="sectionhead">素材清单</h2>${assets.map(([f,l,n],i)=>`<button data-do="asset:${i}" class="thumb ${asset===i?'active':''}"><img src="assets/${i===3?'poster.png':f}" alt=""><span>${l}<small>${n}</small></span></button>`).join('')}</section><section class="card insight"><h2>下一步如何验证？</h2><p>把第二张图换成尺寸图，保持主图、价格和其他内容不变。先确认两组流量可比。</p>${go('lab','打开实验计划')}</section></div></div>`
}
function compare(){
 modal('同一款商品，两种用途',`<div class="pair"><div><img src="assets/scene.png" class="bigimg" alt="含道具的场景"><h3>初稿　/　适合讲解使用场景</h3><p>线材和充电器容易让人联想到套装。</p></div><div><img src="assets/main.png" class="bigimg" alt="白底空包" style="aspect-ratio:1.5;object-fit:contain"><h3>修订　/　适合展示售卖物</h3><p>空包、浅色背景，无额外配件。实物颜色和缝线待核实。</p></div></div>`,true)
}

// 分组归因、数据编辑与复盘导出
const columns=['日期','曝光','精准点击','精准订单','泛词点击','泛词订单'];
const daily=()=>rows.map((r,i)=>[date(i),...r,pct(stats([r]).ctr),pct(stats([r]).cvr)]);
function analysisPage(){
 let [a,b,t]=totals(),[title,explain,next]=review(a,b);
 return head('归因拆解','2026 年 11 月 1–14 日 · 模拟数据，两周均已完成 7 天点击归因。',button('edit','编辑数据','pen')+button('export','导出复盘','save','btn primary'))+
 `<div class="stack"><div class="grid"><section class="card"><h2 class="sectionhead">分组转化率</h2>
 ${table(['搜索意图','点击','占比','订单','转化率'],[a,b].flatMap((s,i)=>[...s.groups.map(([c,o,r,share],j)=>['第 '+(i+1)+' 周 · '+(j?'泛词':'精准词'),num(c),pct(share),num(o),pct(r)]),['第 '+(i+1)+' 周合计',num(s.clicks),'—',num(s.orders),pct(s.cvr)]]),'num')}
 <p>精准词明确指向旅行理线包，泛词涵盖多种数码收纳需求。按查询意图分组，与广告匹配方式无关。</p></section>
 <section class="card"><h2>两周合计漏斗</h2><div class="flow">${['曝光','点击','归因订单'].map((s,i)=>`<div class="trail" style="width:${[100,74,51][i]}%;min-width:max-content">${s}　${num([t.views,t.clicks,t.orders][i])}</div><small>${['点击率 '+pct(t.ctr),'转化率 '+pct(t.cvr),'阶段宽度仅表示顺序'][i]}</small>`).join('')}</div>${button('info','查看指标口径','help','text')}</section></div>
 <section class="card insight"><div class="spread"><h2>${title}</h2>${tag('按数据重算')}</div><p>第 2 周订单变化 ${signed(b.orders-a.orders)} 单，转化率变化 ${signed(delta(b.cvr,a.cvr))} 个百分点。${explain}</p><p>${next}</p>${button('math','查看拆解过程','chart','text')}　 ${go('lab','下一步实验')}</section>
 <section class="card"><div class="spread sectionhead"><h2>逐日记录 ${tag(changed()?'已编辑':'模拟数据','gray')}</h2><div class="controls">${button('reset','恢复原始数据')}${button('csv','下载明细','save')}</div></div>${table([...columns,'点击率','转化率'],daily(),'num')}</section></div>`
}
function math(){
 let [a,b]=totals(),fixed=b.groups.reduce((s,g,i)=>s+g[2]*a.groups[i][3]/100,0);
 let ok=[...a.groups,...b.groups].every(g=>g[0]>0);
 modal('如果点击占比保持不变',ok?`<div class="stack"><p>用第 1 周各组点击占比，乘以第 2 周对应的实际组内转化率，相加得到可比转化率。</p>
 <div class="notice">${a.groups.map((g,i)=>'('+g[0]+' ÷ '+a.clicks+') × ('+b.groups[i][1]+' ÷ '+b.groups[i][0]+')').join(' + ')} ≈ ${pct(fixed)}</div>
 <p>第一步，只改变组内转化率。${pct(a.cvr)} → ${pct(fixed)}，贡献 ${signed(fixed-a.cvr)} 个百分点。</p>
 <p>第二步，换成第 2 周的点击占比。${pct(fixed)} → ${pct(b.cvr)}，贡献 ${signed(b.cvr-fixed)} 个百分点。</p>
 <small>采用固定顺序的描述性拆解，换一个顺序会改变贡献分配。计算使用未舍入值，展示可能有尾差。不能据此推断因果。</small></div>`:'<p>存在点击为零的分组，缺少可比较的转化率，无法拆解。</p>')
}
function edit(){
 modal('编辑 14 天模拟数据',`<p>单位为次和单。预览随输入更新，点击应用后写入当前页面，刷新即恢复。</p><div class="notice" style="margin:12px 0;position:sticky;top:0;z-index:2" id="preview" aria-live="polite"></div>${table(columns,rows.map((r,i)=>[date(i),...r.map((v,j)=>`<input type="number" min="0" step="1" aria-label="${date(i)} ${columns[j+1]}" value="${v}">`)]),'edittable num')}<div class="spread actions">${button('fillDefault','填入原始数据')}<div class="controls">${button('close','取消')}${button('apply','应用修改','','btn primary')}</div></div>`,true);previewEdit()
}
function previewEdit(){
 try{
  let data=validate($$('.edittable tbody tr').map(tr=>[...tr.querySelectorAll('input')].map(x=>x.value)));
  $('#preview').textContent=[stats(data.slice(0,7)),stats(data.slice(7))].map((v,i)=>'第 '+(i+1)+' 周　'+num(v.orders)+' 单，点击率 '+pct(v.ctr)+'，转化率 '+pct(v.cvr)).join('　 /　 ');
  return data
 }catch(e){$('#preview').textContent=e.message;return null}
}
const experiments=[
 ['尺寸副图','买家不知道包有多大，补充闭合外尺寸可能减少选择困难。','当前场景副图','保留场景图布局与包装声明，仅加入尺寸文字。','主图、标题、价格、库存、广告设置和其余图片保持一致。'],
 ['标题关键词','明确旅行理线意图，可能更有助于目标买家识别商品。',listing.titles[0],listing.titles[1],'仅改变首段关键词表达，保留颜色、数量、配图、价格和投放设置。']
];
function experiment(){
 let [name,h,a,b,hold]=experiments[lab];
 return head('实验计划','预注册草案 · 尚未投放或开展真实实验。',button('export','导出复盘','save','btn primary'))+
 `<div class="stack"><section class="card stack"><div class="spread"><h2>选择单一变量</h2>${tabs('lab',['尺寸副图','标题关键词'],lab)}</div><p>${h}</p>
 <div class="pair">${[a,b].map((s,i)=>`<div class="notice"><h3>${i?'B　实验组':'A　对照组'}</h3>${lab===0?`<img class="bigimg" style="max-height:340px;object-fit:contain;margin:14px 0" src="assets/${i?'variant':'use'}.png" alt="场景图${i?'有':'无'}尺寸标注">`:''}<p>${s}</p></div>`).join('')}</div><small>控制条件　/　${hold}</small></section>
 <div class="pair"><section class="card"><h2>先做可比性检查</h2>${steps([['检查流量','核查查询意图、投放位置、价格、促销、库存与配送承诺。'],['确认资格','需要具备品牌和商品实验资格，并确认平台允许单独测试目标内容。'],['随机分组','使用同一商品的同期随机访客分组，记录分流比例和异常。']])}</section>
 <section class="card"><h2>提前写下判定标准</h2>${steps([['主指标','以平台实验报告的访客转化率为准。与本项目按广告点击计的转化率分开。'],['观察窗口','按平台建议预设周期与最小样本量，覆盖完整周。缺少基准前不臆定样本量，不因短期领先提前停止。'],['决策','到期按预设门槛与平台置信结论判断，同时检查退货和投诉。信息不足保留原版，断货等异常则停测重排。']])}${ext('https://sell.amazon.com/tools/manage-your-experiments','Amazon 实验工具说明')}</section></div></div>`
}
function steps(items){return items.map(([t,s],i)=>`<div class="step"><strong>${i+1}</strong><div><h3>${t}</h3><p>${s}</p></div></div>`).join('')}
function exportReport(){
 let [a,b,t]=totals(),rec=review(a,b),plan=experiments[lab];
 let parts=['# PackBrief 运营复盘','PB-01 · Amazon 美国站演练 · 虚拟商品 · '+(changed()?'已编辑的模拟数据':'模拟数据')+'。周期 2026-11-01 至 2026-11-14，导出始终包含两周。','## 点击归因漏斗','|周期|曝光|点击|订单|点击率|转化率|\n|---|---:|---:|---:|---:|---:|\n'+[a,b,t].map((s,i)=>['', ['第 1 周','第 2 周','合计'][i],s.views,s.clicks,s.orders,pct(s.ctr),pct(s.cvr),''].join('|')).join('\n'),
 '点击率 = 点击 ÷ 曝光，转化率 = 7 天内归因订单 ÷ 点击。先加总再计算。分母为零时不估计。','## 搜索意图拆解',
 ...[a,b].map((s,i)=>'第 '+(i+1)+' 周，'+s.groups.map(([c,o,r,f],j)=>(j?'泛词':'精准词')+'点击 '+c+'，占比 '+pct(f)+'，订单 '+o+'，转化率 '+pct(r)).join('。')),
 ...rec,'描述性拆解按组内转化率、点击占比的顺序计算，不能证明因果。','## 文案与素材','所选文案版本为'+versionName()+'。导入文案需人工核实。','    '+copyText().split('\n').join('\n    '),'素材选择为'+assets[asset][1]+'。仅售空包，配件为道具。',trend?'本地导入趋势 CSV，范围 '+trend.dates.join(' 至 ')+'。仅表示相对热度。':'暂无趋势证据。','## 下一步单变量实验（未执行）',...plan.map((s,i)=>['变量','假设','对照','测试','控制条件'][i]+'　'+s),'核查可比性及资格后再随机分组。按平台预设样本和周期评估访客转化率，证据不足则保留原版。','## 逐日模拟数据','|'+[...columns,'点击率','转化率'].join('|')+'|\n|'+Array(8).fill('---').join('|')+'|\n'+daily().map(r=>'|'+r.join('|')+'|').join('\n')];
 download('PackBrief-模拟运营复盘.md',parts.join('\n\n'),'text/markdown')
}
function intro(){
 modal('一分钟演示指南',steps([['先看转化率','比较两周的点击、订单和转化率。在数据复盘里打开拆解过程，判断搜索词构成是否有变化。'],['再核对文案','在市场调研中选择排除词，切换到 AI 文案初稿，检查 sold separately 是否有事实依据。'],['看图和实验','在视觉素材中比较有无配件的两张图。打开实验计划，只改变一项信息。'],['带走复盘','编辑模拟数据，查看建议如何变化。点击导出复盘，下载两周数据、当前文案和实验计划。']])+button('close','开始浏览','arrow','btn primary'))
}
function info(){
 modal('数据来源与口径',`<div class="stack"><p>PB-01 为虚拟商品。2026 年 11 月 1 日至 14 日的曝光、点击和订单均为人工设定的模拟记录。精准词和泛词互斥且覆盖全部点击。每次点击至多归因一单，按点击日期计入 7 天窗口。</p><div class="notice">点击率 = 点击 ÷ 曝光<br>点击后转化率 = 归因订单 ÷ 点击<br>先合计再相除。pp 表示百分点，零分母显示暂无数据。</div><p>品牌样本查阅于 2026-12-12。价格仅供记录，地区、型号及促销可能变化。未获得站内搜索量。诊断建议来自透明计算规则。</p>${ext('https://sell.amazon.com/blog/amazon-seo','Amazon 搜索优化指南')}${ext('https://support.google.com/trends/answer/4365533?hl=en','Google Trends 指数说明')}${ext('https://sell.amazon.com/tools/manage-your-experiments','Amazon 随机实验说明')}</div>`)
}
function trendFile(){
 const input=document.createElement('input');input.type='file';input.accept='.csv,text/csv';input.onchange=async()=>{
  try{let f=input.files[0];if(!f)return;if(f.size>500000)throw Error('文件超过 500 KB');trend=parseTrend(await f.text());render();toast('已在本地读取趋势数据')}
  catch(e){modal('导入未成功','<p>'+escapeText(e.message)+'</p>')}
 };input.click()
}
// 统一的操作分发，导入文案始终作为普通文本处理。
const actions={
 intro,info,edit,film,compare,math,trend:trendFile,clearTrend:()=>{trend=null;render()},
 close:()=>$('#dialog').close(),export:exportReport,
 metric:i=>{metric=i;render()},asset:i=>{asset=i;render();if(innerWidth<761)document.querySelector('.gallery').scrollIntoView({block:'center'})},lab:i=>{lab=i;render()},
 filter:i=>{filter=i;render()},word:i=>{activeWord=i;wordRows();if(innerWidth<761)$('#words .selected')?.scrollIntoView({block:'nearest'})},fact:i=>{fact=i;render()},
 version:i=>{version=i;render()},prompt:promptBox,copy:()=>copy(copyText()),copyPrompt:i=>copy(prompts[i]),
 import:importBox,fill:()=>{$('#importText').value=[listing.titles[0],...listing.bullets,listing.detail].join('\n')},
 accept:()=>{
  let lines=$('#importText').value.trim().split(/\r?\n/).map(s=>s.trim());
  if(lines.length!==7||lines.some(s=>!s)){$('#importError').textContent='请填写 7 行，每行不能为空。';return}
  custom={titles:[lines[0]],bullets:lines.slice(1,6),detail:lines[6]};version=3;$('#dialog').close();render();toast('已载入，下方可查看风险检查')
 },
 challenge:()=>{ $('#check').value='Best Waterproof Travel Bag with Charger, 6 Elastic Loops';$('#issues').innerHTML=issues($('#check').value)},
 restoreText:()=>{$('#check').value=copyText();$('#issues').innerHTML=issues(copyText())},
 fillDefault:()=>{let values=sample.flat();$$('.edittable input').forEach((el,i)=>el.value=values[i]);previewEdit()},
 apply:()=>{let v=previewEdit();if(v){rows=v;$('#dialog').close();render();toast('模拟数据与建议已更新')}},
 reset:()=>{rows=sample.map(r=>r.slice());render();toast('已恢复原始数据')},
 csv:()=>download('PackBrief-模拟数据.csv',[['模拟数据',...columns,'点击率','转化率'],...daily().map(r=>['PB-01','2026-'+r[0].replace('/','-'),...r.slice(1)])].map(r=>r.join(',')).join('\r\n'),'text/csv')
};
document.addEventListener('click',e=>{
 let target=e.target.closest('[data-do]');if(!target)return;
 let [key,arg]=target.dataset.do.split(':');actions[key](arg===undefined?undefined:Number(arg))
});
document.addEventListener('input',e=>{
 if(e.target.id==='query'){query=e.target.value;wordRows()}
 if(e.target.id==='check')$('#issues').innerHTML=issues(e.target.value);
 if(e.target.closest('.edittable'))previewEdit()
});
document.addEventListener('change',e=>{if(e.target.id==='period'){period=Number(e.target.value);render()}});
// 由 ops/controller.js 统一初始化页面。

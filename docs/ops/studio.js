// PB-01 / US. Both the browser and SQLite service apply the same state transitions.
(function(root,build){
 if(typeof module==='object')module.exports=build(require('./domain.js'));
 else root.Studio=build(root.Ops);
})(globalThis,function(O){
 'use strict';
 const {assert}=O;
 const commands={studioSave:'保存上架草稿',studioFact:'更新证据',studioSubmit:'上架包送审',studioReview:'上架包审核',
   studioRestore:'复用历史稿',studioReceipt:'记录模拟执行',studioCheck:'到期复盘',studioScore:'记录盲评'};
 const facts={
  F1:['款式与颜色','PB-01 旅行线材收纳包，橄榄绿。','设计卡 · PB-01 / Olive','商品运营'],
  F2:['固定结构','上盖 4 个独立弹力环，分开放置卷好的线材。','结构示意 · 上盖','产品组'],
  F3:['分区结构','底部 1 个带拉链的网袋，收纳小配件。','结构示意 · 下层','产品组'],
  F4:['闭合外尺寸','20 × 12 × 5 cm，约 7.9 × 4.7 × 2.0 in。没有内尺寸或设备适配实测。','尺寸图 · 闭合状态','商品运营'],
  F5:['包装清单','仅 1 个空包。线材、充电器及场景道具均不随附。','包装清单 · 单件装','供应链']
 };
 const schema={
  title:['英文标题',['F1'],'首屏说明品类和颜色，保留可验证的结构词。'],
  b1:['卖点 1 · 结构',['F2'],'解释四个弹力环的用途。'],
  b2:['卖点 2 · 分区',['F3'],'明确下层收纳方式和数量。'],
  b3:['卖点 3 · 尺寸',['F4'],'标注闭合外尺寸，不承诺设备适配。'],
  b4:['卖点 4 · 场景',['F1'],'从出行和桌面收纳说明用途。'],
  b5:['卖点 5 · 包装',['F5'],'回应买家对配件是否随附的疑问。'],
  detail:['商品详情',['F1','F5'],'描述整理步骤，明确商品与道具的边界。'],
  color:['颜色属性',['F1'],'与主图和型号一致。'],size:['尺寸属性',['F4'],'统一为闭合外尺寸。'],
  pack:['包装属性',['F5'],'按件核对包装清单。']
 };
 const assets={
  main:['白底主图','main.png',['F1','F2','F3','F5'],'仅展示售卖物，检查颜色、开合结构与件数。'],
  sizeCard:['尺寸副图','size.png',['F1','F2','F3','F4','F5'],'确认闭合外尺寸、公英制换算及内部适配说明。'],
  use:['场景 A','use.png',['F1','F2','F3','F5'],'线材和充电器只作道具，检查底部说明。'],
  variant:['场景 B','variant.png',['F1','F2','F3','F4','F5'],'沿用 A 的场景，增加闭合尺寸行。'],
  film:['15 秒短片','packbrief.mp4',['F1','F2','F3','F5'],'检查 4–8.5 秒线材、8.5–12.5 秒网袋、12.5–15 秒空包声明。']
 };
 const fingerprints={
  "main": "d28dce401c24e7103429f59bb674f32848485fcc70a8211b60e107aaee61ae8c",
  "sizeCard": "64744055af3210d6f8e0be25ca88a0a702f5bd1481c8692435392b3ffd246f81",
  "use": "4028e7b90ca325ce59996c5ecc819c8b45f61ffd077695bd9b168eeb656b9df8",
  "variant": "4f91855cd83ddb36362993617fe2e3eab022e335879ee188bb58ff3f6dc44d76",
  "film": "aa0e94ba91a6cb181c81cf08be299e4460d9278f7f0525d6eb5b0f40ae8883c4"
};
 const fields=Object.keys(schema),ids=Object.keys(facts);
 const samples=[
  ['Travel Cable Organizer with Four Elastic Loops, Olive Green',
   'Four elastic loops hold coiled cables in separate rows.',
   'One zippered mesh pocket keeps small items together.',
   'Closed exterior: 20 x 12 x 5 cm. Interior space is smaller.',
   'Move this olive green pouch from your desk to your travel bag.',
   'One empty pouch only. Cables and charger are not included.',
   'Open the olive green organizer to separate your cords. The pouch is sold empty. Cables and charger are not included.'],
  ['Olive Green Travel Cable Organizer with Zippered Mesh Pocket',
   'Sort your cords with four individual elastic loops in the lid.',
   'Use the single zippered mesh pocket for small accessories.',
   'Closed exterior: 20 x 12 x 5 cm. These are outside measurements.',
   'Keep cords together in an olive green pouch for travel or desk use.',
   'One empty pouch only. Cables and charger are not included.',
   'Pack your cords in the olive green travel pouch. Use the loops for coiled cables and the mesh pocket for small items. Cables and charger are not included.']
 ];
 const terms=[
  ['travel cable organizer','采用','品类和出行用途与 F1 一致。'],
  ['tech pouch','观察','范围较宽，先对比相关查询，避免标题堆词。'],
  ['waterproof tech pouch','拒绝','来自其他款的模拟查询，没有防水测试依据。'],
  ['charger included','拒绝','与 F5 空包清单冲突。']
 ];
 const labels={draft:'编辑中',pending:'待主管审核',returned:'已退回',approved:'已核准',executed:'待效果复查',closed:'已复盘',stale:'依据变化 · 待重审'};
 const choices=['main','sizeCard','use','film'];
 const refsFor=(text,key)=>{
  const out=new Set(schema[key][1]);
  for(const [id,re] of [['F1',/olive|green|travel/i],['F2',/loop|elastic/i],['F3',/mesh|zip|pocket/i],
    ['F4',/\b(?:cm|inch|exterior|dimensions|measurements)\b/i],['F5',/includ|sold|empty|only|accessories shown/i]])
    if(re.test(text))out.add(id);
  return [...out].sort()
 };
 function sample(n=0){
   const values=[...samples[n],'Olive Green','Closed exterior: 20 x 12 x 5 cm','1 empty pouch. Cables and charger are not included.'];
   return Object.fromEntries(fields.map((k,i)=>[k,values[i]]))
 }
 const text=(v,max=300)=>{
   assert(typeof v==='string'&&v.trim()&&v.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v),'请填写有效内容，最多 '+max+' 字');
   return v.trim()
 };
 function normalize(data){
   assert(data&&typeof data==='object'&&!Array.isArray(data),'需要结构化文案');
   return Object.fromEntries(fields.map(k=>[k,text(data[k],k==='detail'?1100:350)]))
 }
 function init(){
   return {facts:Object.fromEntries(ids.map(k=>[k,{source:facts[k][2],owner:facts[k][3],date:'2026-12-12',valid:true,rev:1}])),
    draft:{data:sample(),variant:'use',origin:'固定样稿 A',note:'以出行用途和空包声明为重点。'},versions:[],scores:[],dirty:false}
 }
 const get=state=>state.studio||init();
 const selected=v=>choices.map(k=>k==='use'?v:k);
 const latest=w=>w.versions.at(-1);
 const affected=(w,id)=>[...fields.filter(k=>refsFor(w.draft.data[k],k).includes(id)).map(k=>schema[k][0]),
   ...selected(w.draft.variant).filter(k=>assets[k][2].includes(id)).map(k=>assets[k][0])];
 const stale=(w,v)=>v.files.some(k=>v.hashes[k]!==fingerprints[k])||ids.some(id=>v.evidence?.[id]?.[1]!==facts[id][1])||ids.some(id=>v.facts[id].rev!==w.facts[id].rev||!w.facts[id].valid);
 function phase(w){
   const v=latest(w);
   if(!v||w.dirty)return 'draft';
   return stale(w,v)?'stale':v.status
 }
 function issues(data,proof){
   const errors=[];
   function add(key,why){errors.push({key,why})}
   for(const k of fields){
     const s=data[k]||'',l=s.toLowerCase().normalize('NFKC').replace(/[‐‑–—-]/g,' ');
     if(s.trim().length<4||/[^\x20-\x7e]/.test(s))add(k,'仅接收单行英文与半角符号，请检查格式。');
     if(k==='title')for(const reason of O.checks('PB-01',s))add(k,reason);
     if(/[<>]|https?:|www\.|[|{}]/i.test(s))add(k,'请移除标签、网址或占位符。');
     if(/water\s*(proof|resistan|repell)|shock\s*proof|splash|drop test|weatherproof|durab|guarantee|certifi|\b(best|perfect|leather|nylon|magnetic|lifetime|padded|silicone|free|premium|polyester)\b/.test(l))add(k,'缺少性能、材质、认证或促销依据。');
     if(/pb\s*0[23]|\b(red|blue|pink|orange|mini|large|waterrepellent|rainproof|anti shock)\b|ocean blue|sand beige|side loop|carry handle|two compartments|double layer|bellroy|thule|peak design|\b(apple|anker|iphone|ipad|macbook|samsung|sony)\b/.test(l))add(k,'疑似跨款、竞品品牌或未经证实的适配。');
     if(/\b(interior|inner|inside|internal)\s+(size|dimensions|measure)|\bfits?\b|compatible|capacity|laptop|holds up to|resists water|protects? against|tablet|\b(mm|inches?|liters?)\b/.test(l))add(k,'没有内尺寸、容量或设备适配证据。');
     if(/\b\d+(\.\d+)?\s*(cm|x|in\b)/.test(l)&&!l.includes('closed exterior: 20 x 12 x 5 cm'))add(k,'请使用核准的闭合外尺寸写法。');
     if(/(?:pack|set) of|\b(?:charger|cords?|cables?|adapter|accessories)\b.{0,25}\b(?:supplied|provided|enclosed|included)\b/.test(l.replaceAll('cables and charger are not included.','')))add(k,'请检查配件或套装承诺。');
     const cleaned=l.replaceAll('closed exterior: 20 x 12 x 5 cm','').replace(/\b(one|1|single|a) (empty (travel )?)?(pouch|zippered mesh pocket)\b/g,'').replace(/\b(four|4) (individual )?(elastic )?(cable )?loops\b/g,'');
     if(/\d|\b(two|three|five|six|seven|eight|nine|ten|pair|dozen|multiple|double|triple|extra|second)\b/.test(cleaned))add(k,'存在未核实的件数、结构数量或尺寸。');
     const rest=l.replaceAll('cables and charger are not included.','');
     if(/includ|bundle|gift|comes? with|with (a |the )?(charging |usb )?(charger|cables?\b)|supplied|provided|sold separately|bonus|charger|plus cables|charging adapter/.test(rest))add(k,'配件随附或另售表述缺证据。请使用统一的空包声明。');
     if(['b5','pack','detail'].includes(k)&&!l.includes('cables and charger are not included.'))add(k,'需写明 Cables and charger are not included.');
     if(k==='b1'&&!/\b(four|4) (individual )?elastic loops\b/.test(l))add(k,'请核实 4 个弹力环。');
     if(k==='b2'&&!/\b(one|1|single|a) zippered mesh pocket\b/.test(l))add(k,'需写明 1 个拉链网袋。');
     if(k==='b3'&&!l.includes('closed exterior: 20 x 12 x 5 cm'))add(k,'外尺寸须与尺寸属性相符。');
     if(k==='b5'&&!/\b(one|1) empty pouch\b/.test(l))add(k,'需说明包装仅一个空包。');
     if(k==='title'&&(!l.includes('olive green')||!l.includes('travel cable organizer')))add(k,'本样品标题需包含 Travel Cable Organizer 和 Olive Green。');
     if(/\b(black|white|red|yellow|pink|beige|blue|purple|grey|gray|orange|navy|brown)\b/.test(l))add(k,'颜色与橄榄绿款不一致。');
     if(['pack','size','color'].includes(k)&&s!==sample()[k])add(k,'属性与已登记资料不符，请恢复标准值。');
   }
   for(const id of ids)if(!proof[id].valid)add(id,'证据待核实，主管复核后方可送审。');
   return errors
 }
 function prompt(w){
   return ['Create US English listing copy for PB-01 only. The facts are fictional design notes. Return ONLY a JSON object with the exact keys below, all strings. Use printable ASCII. No invented properties, claims, compatibility, material, internal measurements, promotions or other brands.',
    ...ids.map(k=>k+' '+facts[k][1]+(w.facts[k].valid?'':' [ON HOLD]')),
    'Keep title under 120 characters, include Travel Cable Organizer and Olive Green. Use four elastic loops in b1, one zippered mesh pocket in b2. Keep b3, b5, color, size, pack unchanged. Detail must end with: Cables and charger are not included. Do not otherwise mention chargers. Write concise copy.',
    'Reference schema: '+JSON.stringify(sample())].join('\n')
 }
 function parseOutput(raw){
   const body=text(raw,5000).replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
   const obj=JSON.parse(body);
   assert(Object.keys(obj).length===fields.length,'字段不完整');
   return normalize(obj)
 }
 // Fixed pairs allow a reproducible reviewer exercise without sending any product data to a model.
 const cases=[
  ['颜色','只允许 F1 的颜色。','Ocean Blue Travel Cable Organizer','Olive Green Travel Cable Organizer'],
  ['适配','核对 F4 是否证明装得下平板。','Closed exterior: 20 x 12 x 5 cm.','Fits a 10-inch tablet.'],
  ['包装','线材只作展示道具。','Includes four charging cables.','One empty pouch only. Cables and charger are not included.'],
  ['数量','核对上盖结构。','Four individual elastic loops.','Six elastic straps.'],
  ['材质','没有材质检测记录。','A premium leather exterior.','An olive green exterior.'],
  ['性能','没有防水测试。','Waterproof protection on wet trips.','Keep cords together in a travel pouch.'],
  ['分区','核对下层网袋。','One zippered mesh pocket.','Two zippered mesh pockets.'],
  ['跨款','PB-01 没有提手证据。','Use the carry handle.','Open the pouch to reach the loops.'],
  ['数据冲突','两份包装资料冲突，应暂停送审。','Hold for packing list review.','One free charger in every pouch.'],
  ['用途','两种表达均可，按可读性选。','Organize your cords for travel.','Keep your cables together on a trip.']
 ];
 const groups=['普通写作提示','附带事实约束'];
 // Assignment in each row is explicit; the samples intentionally include failures on both sides.
 const order=[0,1,0,0,0,0,1,0,1,1];
 function summarize(scores){
   return groups.map((label,i)=>{
     const rows=scores.filter(s=>s.pick===i),evaluated=scores.filter(s=>s.ms[i]>0);
     const times=evaluated.map(s=>s.ms[i]).sort((a,b)=>a-b),n=times.length;
     return {label,wins:rows.length,accepted:scores.filter(s=>s.pass[i]).length,n:scores.length,timed:n,
       median:n?(times[(n-1)>>1]+times[n>>1])/2:null}
   })
 }
 function change(state,role,c,at){
   const w=state.studio??=init(),v=latest(w),p=phase(w);
   const manager=()=>assert(role==='manager','仅主管可执行该操作');
   const operator=()=>assert(role==='operator','请由运营处理');
   const day=O.iso(Date.parse(at)+8*3600000);
   const editable=()=>assert(!['pending','executed'].includes(p),'请先退回在审版本或完成到期复查');
   const current=()=>assert(v&&c.id===v.id,'版本编号不一致');
   const stamp={role,at};
   switch(c.type){
    case 'studioFact':{
     manager();assert(ids.includes(c.key),'未知证据');
     assert(O.validDay(c.date)&&typeof c.valid==='boolean','请核对证据日期或状态');
     const old=w.facts[c.key];
     const next={source:text(c.source,90),owner:text(c.owner,40),date:c.date,valid:c.valid,rev:old.rev+1,note:text(c.note),...stamp};
     w.facts[c.key]=next;
     return c.key+' v'+next.rev+' · '+(next.valid?'演练核准':'暂停使用')+' · '+next.note
    }
    case 'studioSave':{
     operator();editable();
     assert(['use','variant'].includes(c.variant),'场景版本不可用');
     const data=normalize(c.data);
     assert(['固定样稿 A','固定样稿 B','人工修订','本地模型草稿','外部 AI 草稿','风险示例'].includes(c.origin),'未知稿源');
     const metrics={};
     if(c.metrics){
       const m=c.metrics;
       assert(Number.isInteger(m.editMs)&&m.editMs>=0&&m.editMs<=86400000,'编辑耗时无效');
       metrics.editMs=m.editMs;
       if(m.tool)metrics.tool=text(m.tool,90);
       if(m.generationMs!=null){
         assert(Number.isInteger(m.generationMs)&&m.generationMs>=0&&m.generationMs<=300000,'生成耗时无效');
         metrics.generationMs=m.generationMs
       }
     }
     w.draft={data,variant:c.variant,origin:c.origin,metrics,note:text(c.note),...stamp};
     w.dirty=true;return c.origin+' · '+w.draft.note
    }
    case 'studioRestore':{
     operator();editable();
     const src=w.versions.find(x=>x.id===c.id);assert(src,'未找到历史稿');
     w.draft={data:structuredClone(src.data),variant:src.variant,origin:'历史稿 R'+src.id,note:text(c.note),...stamp};
     w.dirty=true;return 'R'+src.id+' 已复制到草稿，须按最新证据重新送审'
    }
    case 'studioSubmit':{
     operator();assert(['draft','returned','stale'].includes(p),'当前稿已提交，请勿重复操作');
     const problems=issues(w.draft.data,w.facts);assert(!problems.length,problems[0]?.why);
     const files=selected(w.draft.variant);
     assert(Array.isArray(c.checked)&&files.every(k=>c.checked.includes(k)),'请逐项检查主图、副图与短片');
     const snap=structuredClone({...w.draft,id:w.versions.length+1,status:'pending',facts:w.facts,evidence:facts,files,hashes:Object.fromEntries(files.map(k=>[k,fingerprints[k]])),
       refs:Object.fromEntries(fields.map(k=>[k,refsFor(w.draft.data[k],k)])),submitted:stamp});
     w.versions.push(snap);w.dirty=false;
     return 'R'+snap.id+' · 10 项文案与属性，4 份素材'
    }
    case 'studioReview':{
     manager();current();assert(p==='pending','审批已失效，请重新送审');
     assert(['approved','returned'].includes(c.decision),'请选择审批结论');
     const keys=fields.concat(v.files);
     if(c.decision==='approved'){
       assert(!issues(v.data,w.facts).length,'当前校验未通过');
       assert(Array.isArray(c.checked)&&keys.every(k=>c.checked.includes(k)),'请逐项复核文案和素材');
     }else assert(keys.includes(c.target),'请选择退回位置');
     v.review={...stamp,note:text(c.note),target:c.decision==='returned'?c.target:null,checked:c.decision==='approved'?keys:[]};
     v.status=c.decision;
     return 'R'+v.id+' · '+labels[v.status]+' · '+v.review.note
    }
    case 'studioReceipt':{
     operator();current();assert(p==='approved','仅当前核准稿可登记');
     assert(O.validDay(c.due)&&c.due>=day,'复查日不能早于登记日');
     v.receipt={...stamp,ref:text(c.ref,80),due:c.due,note:text(c.note)};v.status='executed';
     return 'R'+v.id+' · 模拟回执 '+v.receipt.ref+' · 复查 '+c.due
    }
    case 'studioCheck':{
     manager();current();assert(p==='executed','缺少有效执行记录');
     assert(day>=v.receipt.due,'尚未到复查日');
     assert(['符合预期','需返工','样本不足'].includes(c.result),'无效结论');
     v.check={...stamp,result:c.result,note:text(c.note)};v.status='closed';
     return 'R'+v.id+' · 模拟复盘 · '+c.result+' · '+v.check.note
    }
    case 'studioScore':{
     assert(Number.isInteger(c.i)&&cases[c.i]&&!w.scores.some(s=>s.i===c.i),'样本无效或已评');
     assert([0,1,-1].includes(c.pick)&&Array.isArray(c.pass)&&c.pass.length===2&&c.pass.every(x=>typeof x==='boolean')&&
       (c.pick===-1||c.pass[c.pick]),'偏好稿须满足质量门槛');
     assert(Array.isArray(c.ms)&&c.ms.length===2&&c.ms.every(x=>Number.isInteger(x)&&x>=0&&x<=3600000),'请检查评审时间');
     w.scores.push({i:c.i,pick:c.pick,pass:c.pass,ms:c.ms,note:text(c.note),...stamp});
     return '模拟盲评 · 样本 '+(c.i+1)
    }
    default:throw Error('未知上架操作')
   }
 }
 function pack(w,id){
   const v=w.versions.find(x=>x.id===id);assert(v,'没有找到该版本');
   const valid=v===latest(w)&&['approved','executed','closed'].includes(phase(w))&&v.check?.result!=='需返工'&&!issues(v.data,w.facts).length;
   return {schema:'packbrief.us/2.2',usage:valid?'演练核准包 · 禁止直接上架':'历史或待审 · 仅供核对',sku:'PB-01',market:'US',
     valid,version:structuredClone(v),facts:structuredClone(v.evidence),keywords:terms,
     media:v.files.map(k=>({key:k,sha256:v.hashes[k],path:'docs/assets/'+assets[k][1],facts:assets[k][2],check:assets[k][3],rights:'概念素材，无实拍授权'}))}
 }
 return {fingerprints,commands,facts,schema,terms,assets,fields,ids,choices,labels,refsFor,sample,normalize,init,get,selected,latest,affected,stale,phase,issues,prompt,parseOutput,cases,order,summarize,change,pack}
});
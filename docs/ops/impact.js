// Post-launch measurement. Every displayed ratio is calculated from counts, never from rounded daily rates.
(function(root,build){
 if(typeof module==='object')module.exports=build(require('./domain.js'),require('./studio.js'));
 else root.Impact=build(root.Ops,root.Studio)
})(globalThis,function(O,S){
 'use strict';
 const {assert,validDay}=O, zone='America/Los_Angeles';
 const add=(d,n)=>O.iso(Date.parse(d)+n*86400000);
 const pct=(a,b)=>b?a/b:null;
 const text=(v,n=240)=>{assert(typeof v==='string'&&v.trim()&&v.length<=n&&!/[\x00-\x1f]/.test(v),'请填写有效文本，最多 '+n+' 字');return v.trim()};
 const number=(n,max=1e8)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(x);
 const localTime=iso=>{
   const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso));
   return parts.replace(' ','T')
 };
 const timeOK=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(x)&&validDay(x.slice(0,10));
 const day=t=>t.slice(0,10);
 const commands={impactVerify:'页面核验',impactImport:'导入复盘批次',impactPropose:'提交复盘建议',impactDecide:'审核复盘',impactTrial:'保存实验记录',impactTools:'导入双稿评测',impactRate:'审阅双稿'};
 const reasons=['配件误解','尺寸不符','做工问题','其他'];
 const demo={key:'DEMO',sku:'PB-01',asin:'B0DEMO0001',site:'US',zone,ref:'SIM-1108',submitted:'2026-11-08T09:00',accepted:'2026-11-08T09:20',visible:'2026-11-08T14:00',proof:'CAP-DEMO-08'};
 function release(state,key){
   if(key==='DEMO')return {...demo};
   const w=S.get(state),v=w.versions.find(x=>'R'+x.id===key);
   assert(v?.receipt,'须先在上架工作台登记执行回执');
   const frozen=S.stale(w,v)||v.check?.result==='需返工'||v!==S.latest(w)||w.dirty;
   return {key,sku:'PB-01',site:'US',zone,ref:v.receipt.ref,submitted:localTime(v.submitted.at),accepted:localTime(v.receipt.at),...state.impact?.[key]?.verification,frozen}
 }
 function ranges(r){
   assert(r.visible,'仅有回执，尚未核实页面生效');
   return [[add(day(r.submitted),-7),add(day(r.submitted),-1)],[add(day(r.visible),1),add(day(r.visible),7)]]
 }
 function example(r=demo){
   const days=[],orders=[],tickets=[];
   for(const [side,[start]] of ranges(r).entries()){
     for(let i=0;i<7;i++){
       const date=add(start,i),n=(side?18:16)+[1,2,0,3,1,2,3][i];
       days.push({date,impressions:4000+200*i,clicks:(side?155:145)+i*7,sessions:200+i*6,units:n,
         spend:3700+i*90,adSales:side?14000:12500,price:side?2199:2499,promo:Boolean(side),stock:90-i*11,broadPct:side?38:34});
       for(let j=0;j<n;j++){
         const oid='D-'+(orders.length+1),delivered=add(date,2);
         orders.push({oid,date,delivered});
         const event=(kind,reason,d)=>tickets.push({ref:'T-'+(tickets.length+1),oid,date:add(delivered,d),kind,reason});
         if(!j&&i<(side?3:7))event('咨询',reasons[0],1);
         if(i===0&&!j&&!side){event('咨询',reasons[0],2);event('咨询',reasons[0],3)}
         if(j===2&&i%2===0)event('退货',reasons[i===0?0:1],4);
         if(j===4&&i===1)event('咨询',reasons[2],1)
       }
     }
   }
   return {key:r.key,site:r.site,zone:r.zone,asin:r.asin,sku:r.sku,currency:'USD',asOf:add(days.at(-1).date,10),days,orders,tickets}
 }
 function validate(p,r,maxDate){
   assert(p&&typeof p==='object'&&JSON.stringify(p).length<=480000,'批次为空或超过 48 万字符');
   for(const k of ['key','site','sku','asin','zone'])assert(p[k]===r[k],'版本、站点、时区、SKU 或 ASIN 不一致 · '+k);
   assert(p.currency==='USD'&&validDay(p.asOf)&&(!maxDate||p.asOf<=maxDate),'检查 USD 与报表截止日，不接收未来记录');
   const windows=ranges(r);
   const exact=(obj,keys)=>obj&&typeof obj==='object'&&Object.keys(obj).sort().join(',')===keys.split(' ').sort().join(',');
   assert(exact(p,'key site zone asin sku currency asOf days orders tickets'),'只接受模板字段，请先脱敏');
   assert(Array.isArray(p.days)&&p.days.length<=14&&Array.isArray(p.orders)&&p.orders.length<=3500&&Array.isArray(p.tickets)&&p.tickets.length<=1500,'需提供三张表，最多 14 天、3500 单、1500 条事件');
   const ds=new Set(),orders=new Map(),refs=new Set();
   for(const [i,d] of p.days.entries()){
     const msg='日报 #'+(i+1);
     assert(exact(d,'date impressions clicks sessions units spend adSales price promo stock broadPct'),msg+' 字段不完整');
     assert(validDay(d.date)&&d.date<=p.asOf&&windows.some(([a,b])=>a<=d.date&&d.date<=b)&&!ds.has(d.date),msg+' 日期重复或越界');
     ds.add(d.date);
     assert(['impressions','clicks','sessions','units','spend','adSales','price','stock','broadPct'].every(k=>number(d[k]))&&d.clicks<=d.impressions&&d.price>0&&d.broadPct<=100&&typeof d.promo==='boolean',msg+' 请检查计数、金额（美分）或活动状态')
   }
   for(const [i,o] of p.orders.entries()){
     assert(exact(o,'oid date delivered')&&id(o.oid)&&!orders.has(o.oid)&&ds.has(o.date)&&(o.delivered===null||validDay(o.delivered)&&o.delivered>=o.date&&o.delivered<=p.asOf),'订单 #'+(i+1)+' 重复或日期异常');
     orders.set(o.oid,o)
   }
   for(const [i,t] of p.tickets.entries()){
     assert(exact(t,'ref oid date kind reason')&&id(t.ref)&&!refs.has(t.ref)&&validDay(t.date)&&t.date<=p.asOf&&(t.oid===null||orders.has(t.oid)&&orders.get(t.oid).date<=t.date)&&reasons.includes(t.reason)&&['退货','咨询'].includes(t.kind),'售后 #'+(i+1)+' 重复、未匹配或分类异常');
     refs.add(t.ref)
   }
   return p
 }
 const unique=items=>[...new Set(items)];
 function analyze(p,r=demo){
   validate(p,r);
   const blocks=[],risks=[];
   if(r.frozen)blocks.push('上架版本已变更、待重审或需返工');
   const detached=p.tickets.filter(t=>t.oid===null);
   if(detached.length)blocks.push(detached.length+' 条售后缺少订单关联，不能判断咨询率');
   const periods=ranges(r).map(([from,to],i)=>{
     const inside=x=>x.date>=from&&x.date<=to;
     const ds=p.days.filter(inside).sort((x,y)=>x.date.localeCompare(y.date)),os=p.orders.filter(inside);
     const sum=k=>ds.reduce((s,x)=>s+x[k],0);
     const matured=os.filter(x=>x.delivered&&add(x.delivered,7)<=p.asOf),map=new Map(matured.map(x=>[x.oid,x.delivered]));
     const events=p.tickets.filter(t=>map.has(t.oid)&&t.date>=map.get(t.oid)&&t.date<add(map.get(t.oid),7));
     const related=events.filter(t=>t.reason===reasons[0]&&t.kind==='咨询'),count=unique(related.map(t=>t.oid)).length;
     const refunds=events.filter(t=>t.kind==='退货'),returns=unique(refunds.map(t=>t.oid)).length;
     const returned=unique(refunds.filter(t=>t.reason===reasons[0]).map(t=>t.oid)).length;
     const label=i?'改版后':'改版前';
     if(ds.length!==7)blocks.push(label+'缺 '+(7-ds.length)+' 天日报');
     if(p.asOf<add(to,7))blocks.push(label+'广告归因未满，最早 '+add(to,7)+' 重算');
     if(matured.length<os.length)blocks.push(label+'有 '+(os.length-matured.length)+' 单未送达或观察期不足');
     if(!matured.length)blocks.push(label+'没有观察完整的有效订单');
     else if(matured.length<50)blocks.push(label+'有效订单低于内部观察门槛 50 单');
     if(!sum('sessions')||!sum('impressions'))blocks.push(label+'缺少有效流量分母');
     const sold=ds.filter(d=>d.stock===0);
     if(sold.length)risks.push(label+'有 '+sold.length+' 天期末库存为零');
     const a=ds.map(d=>d.price),b=ds.map(d=>d.broadPct);
     return {label,from,to,days:ds,total:os.length,n:matured.length,events,related,count,returns,returned,
       units:sum('units'),impressions:sum('impressions'),sessions:sum('sessions'),clicks:sum('clicks'),adSales:sum('adSales'),spend:sum('spend'),
       rate:detached.length||matured.length!==os.length?null:pct(count,matured.length),
       returnRate:detached.length||matured.length!==os.length?null:pct(returned,returns),
       ctr:pct(sum('clicks'),sum('impressions')),cvr:pct(os.length,sum('sessions')),acos:p.asOf<add(to,7)?null:pct(sum('spend'),sum('adSales')),
       price:a.length?Math.min(...a):null,broad:pct(b.reduce((s,x)=>s+x,0),b.length)}
   });
   const [before,after]=periods;
   if(unique(p.days.map(x=>x.price)).length>1)risks.push('售价发生变化');
   if(p.days.some(x=>x.promo))risks.push('期间存在促销');
   if(after.broad!=null&&before.broad!=null&&Math.abs(after.broad-before.broad)>=10)risks.push('广泛投放日均占比变动 ≥ 10 个百分点');
   if(after.ctr!=null&&before.ctr&&after.ctr<before.ctr*0.8)risks.push('点击率相对下降超过 20%');
   if(after.cvr!=null&&before.cvr&&after.cvr<before.cvr*0.8)risks.push('转化率相对下降超过 20%');
   if(after.rate!=null&&before.rate!=null&&after.rate>before.rate)risks.push('配件咨询率上升，请核对售后工单');
   const available=!blocks.length;
   const delta=available?after.rate-before.rate:null;
   const status=!available?'暂无法判断':risks.length?'有同期干扰':'可描述趋势';
   const advice=!available?'补齐数据并等待窗口完整':risks.length?'保持观察，优先排查同期变化':delta>0?'复核配件展示与包装声明':'继续跟踪下一周期';
   return {periods,delta,status,blocks,risks,advice,detached}
 }

 function experiment(c){
   const {a,b,x,y,goal}=c;
   assert([a,b,x,y,goal].every(v=>number(v,1e7))&&a&&b&&x<=a&&y<=b&&goal>=100,'检查独立访客、转化人数和预设样本量');
   const reasons=[];
   if(!c.random)reasons.push('缺随机分组确认');
   if(!c.isolated)reasons.push('变量或曝光不独立');
   if(Math.min(a,b)<goal)reasons.push('样本未达预设量');
   if((a-b)**2/(a+b)>10.828)reasons.push('分流偏离 1:1');
   function wilson(s,n){
     const p=s/n,z=1.959964,d=1+z*z/n,mid=(p+z*z/2/n)/d,e=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
     return [mid-e,mid+e]
   }
   const [l,h]=wilson(x,a),[u,v]=wilson(y,b),p=x/a,q=y/b,d=q-p;
   const low=d-Math.hypot(q-u,h-p),high=d+Math.hypot(v-q,p-l);
   return {p,q,d,low,high,reasons,result:reasons.length?'暂不选优':low>0?'B 转化较高':high<0?'A 转化较高':'差异证据不足'}
 }
 const orderCase=(p,r)=>p&&analyze(p,r);
 const plans=['继续观察','保留当前版','申请回退'];
 const toolsInput=()=>{
   const item={tool:'',version:'',prompt:'',raw:'',generationMs:null,editMs:null,costCents:null};
   return S.cases.map(([topic,input],i)=>({id:i+1,topic,input,a:{...item},b:{...item}}))
 };
 function validateTools(rows){
   const fields=toolsInput();
   assert(Array.isArray(rows)&&rows.length===10&&JSON.stringify(rows).length<=120000,'需要完整的十组输入，最多 12 万字符');
   const clean=rows.map((r,i)=>{
     const f=fields[i];
     assert(r?.id===f.id&&r.topic===f.topic&&r.input===f.input,'样本输入必须与模板一致 · '+(i+1));
     for(const k of ['a','b']){
       const v=r[k];assert(v,'缺少一组输出');
       for(const [key,max] of [['tool',60],['version',60],['prompt',800],['raw',3000]]){
         if(key==='raw'||key==='prompt'){
           const value=v[key];
           assert(typeof value==='string'&&value.trim()&&value.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value),'提示词或原始文案缺失、过长或含异常字符');
           f[k][key]=value
         }else f[k][key]=text(v[key],max)
       }
       for(const field of ['generationMs','editMs','costCents']){
         assert(number(v[field]),'请填写毫秒或美分的非负整数');
         f[k][field]=v[field]
       }
     }
     assert(f.a.prompt!==f.b.prompt,'两组提示词必须不同');
     return f
   });
   for(const k of ['a','b'])for(const f of ['tool','version','prompt'])assert(unique(clean.map(row=>row[k][f])).length===1,'同组需保持工具、版本和提示词一致');
   return clean
 }
 function toolsSummary(run){
   return ['a','b'].map(k=>{
     const votes=run.votes,rows=votes.map(v=>run.rows[v.i][k]);
     const median=arr=>{arr.sort((x,y)=>x-y);const n=arr.length;return n?(arr[(n-1)>>1]+arr[n>>1])/2:null};
     const leaks=votes.filter(v=>v[k]==='漏放').length;
     return {n:votes.length,pass:votes.filter(v=>v[k]==='通过').length,leaks,median:median(rows.map(r=>r.editMs)),generation:median(rows.map(r=>r.generationMs)),cost:rows.reduce((t,r)=>t+r.costCents,0)}
   })
 }
 function batch(state,key){
   const record=state.impact?.[key]||{},r=release(state,key);
   const p=record.packet||(key==='DEMO'?example():null);
   return {r,p,record,info:orderCase(p,r)}
 }
 function canReturn(state,key,target){
   const w=S.get(state),v=w.versions.find(x=>x.id===target);
   return key!=='DEMO'&&!!v&&v.id<Number(key.slice(1))&&v.review&&!v.review.target&&!S.stale(w,v)&&v.check?.result!=='需返工'
 }
 function update(state,actor,c,at){
   const stamp={actor,at},now=localTime(at),today=day(now);
   const operator=()=>assert(actor==='operator','请由运营执行');
   const manager=()=>assert(actor==='manager','仅主管可操作');
   if(c.type==='impactTrial'){
     operator();
     const args=Object.fromEntries(['a','b','x','y','goal','random','isolated'].map(k=>[k,c[k]]));
     assert(typeof args.random==='boolean'&&typeof args.isolated==='boolean','请核对实验声明');
     const result=experiment(args);
     state.trials??=[];state.trials.unshift({...stamp,...args,ref:text(c.ref,60),result:result.result});
     return '实验 · '+result.result
   }
   if(c.type==='impactTools'){
     manager();const rows=validateTools(c.rows);
     if(state.benchmark)assert(state.benchmark.votes.length===10,'已有进行中的评测，请先评完');
     state.benchmarks??=[];
     if(state.benchmark)state.benchmarks.push(state.benchmark);
     state.benchmark={...stamp,rows,votes:[]};return '登记 10 组对照输出'
   }
   if(c.type==='impactRate'){
     operator();const run=state.benchmark;
     assert(run&&run.votes.length===c.i&&run.rows[c.i],'样本不存在或已评');
     assert([c.a,c.b].every(t=>['通过','退回','漏放'].includes(t)),'请判定质量');
     run.votes.push({...stamp,i:c.i,a:c.a,b:c.b,note:text(c.note)});return '样本 '+(c.i+1)+' 已评'
   }
   assert(typeof c.key==='string'&&/^(DEMO|R[1-9]\d*)$/.test(c.key),'未知版本');
   const {r,p,info}=batch(state,c.key);
   assert(!r.frozen,'版本已失效，请返回上架工作台');
   state.impact??={};
   const record=state.impact[c.key]??={reviews:[],log:[]};
   if(c.type==='impactVerify'){
     operator();
     assert(r.key!=='DEMO'&&!r.visible,'页面已确认，不可重设生效日');
     assert(timeOK(c.visible)&&c.visible>=r.accepted&&c.visible<=now,'核验时间须在回执与当前之间');
     assert(/^[A-Z0-9]{10}$/.test(c.asin)&&id(c.proof)&&c.match===true,'核对 ASIN、截图代号和页面内容');
     record.verification={...stamp,visible:c.visible,asin:c.asin,proof:c.proof};
     return r.key+' 已确认可见 · '+c.proof
   }
   assert(r.visible,'尚未核实页面生效');
   const pending=record.reviews.at(-1);
   if(c.type==='impactImport'){
     manager();
     const packet=validate(c.packet,r,today);
     assert(JSON.stringify(packet)!==JSON.stringify(p),'相同批次不重复导入');
     if(pending&&!pending.decision)pending.decision={...stamp,action:'批次失效',note:'已更新数据，请重新提交'};
     record.previous=record.packet;record.packet=structuredClone(packet);
     record.rev=state.rev+1;record.log.push({...stamp,rev:record.rev,asOf:packet.asOf});
     return r.key+' · 替换复盘数据，截至 '+packet.asOf
   }
   assert(info,'缺少复盘数据');
   const canAct=()=>!info.blocks.length&&!info.risks.length&&info.delta<=0;
   if(c.type==='impactPropose'){
     operator();assert(!pending||pending.decision,'已有待审建议');
     assert(plans.includes(c.plan)&&validDay(c.due)&&c.due>=today,'请检查动作与复查日');
     if(c.plan==='保留当前版')assert(canAct(),'干扰、资料不全或咨询率上升时应先观察');
     if(c.plan==='申请回退')assert(canReturn(state,c.key,c.target),'需指定仍有效的历史核准版本');
     const note=text(c.note),owner=text(c.owner,36);
     record.reviews.push({...stamp,note,owner,due:c.due,plan:c.plan,target:c.plan==='申请回退'?c.target:null,batch:record.rev||0,
       evidence:{asOf:p.asOf,delta:info.delta,status:info.status,risks:info.risks,blocks:info.blocks}});
     return r.key+' · '+c.plan+' · '+owner+' · '+c.due
   }
   manager();
   assert(c.type==='impactDecide'&&pending&&!pending.decision&&pending.batch===(record.rev||0),'请核查待审记录和批次');
   assert(['通过','退回'].includes(c.action),'审核结论无效');
   if(c.action==='通过'&&pending.target)assert(canReturn(state,c.key,pending.target),'回退依据已失效');
   pending.decision={...stamp,action:c.action,note:text(c.note)};
   return r.key+' 复盘'+c.action+' · '+pending.decision.note
 }
 const recommendations={
  wait:'等观察期完整后重新计算，再提交版本建议。',
  campaign:'核实价格、折扣和投放调整记录，再比较同条件周期。',
  content:'按去重后的售后引用复读原文，核实包装与道具说明。',
  stock:'复查期末库存和履约时效，避免缺货影响判断。',
  repeat:'观察下一个完整周期，核对是否出现同方向变化。'
 };
 function priorities(info){
   return [...(info.blocks.length?['wait']:[]),...(info.risks.length?['campaign']:[]),...(info.risks.some(s=>s.includes('库存'))?['stock']:[]),'content','repeat']
 }
 function rank(info,raw){
   const allowed=priorities(info),x=JSON.parse(raw);
   assert(Array.isArray(x)&&x.length===allowed.length&&unique(x).length===x.length&&x.every(k=>allowed.includes(k)),'模型未返回有效排序');
   return x
 }
 return {commands,example,demo,add,localTime,release,batch,ranges,validate,analyze,experiment,plans,toolsInput,validateTools,toolsSummary,update,canReturn,priorities,rank,recommendations}
});
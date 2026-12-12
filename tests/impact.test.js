const {test}=require('node:test'),a=require('node:assert/strict');
const I=require('../docs/ops/impact'),S=require('../docs/ops/studio'),F=require('../docs/ops/workflow');
const now='2026-12-12T18:00:00Z';
function act(s,type,c={},role='operator',at=now){return F.apply(s,role,{rev:s.rev,key:'DEMO',type,...c},at)}
function shipped(){
 let s=act(F.init(),'studioSubmit',{checked:S.choices});
 s=act(s,'studioReview',{id:1,decision:'approved',checked:[...S.fields,...S.choices],note:'通过'},'manager');
 return act(s,'studioReceipt',{id:1,due:'2026-12-14',ref:'DEMO-X',note:'模拟'})
}
const verify={key:'R1',asin:'B0DEMO0001',visible:'2026-12-12T10:00',proof:'REF-00',match:true};
const propose={plan:'继续观察',due:'2026-12-19',owner:'运营',note:'核对促销记录'};
test('回执不等于页面生效，禁止提前、越权或重复登记',()=>{
 const s=shipped(),b=I.batch(s,'R1');a.equal(b.info,null);a.throws(()=>I.ranges(b.r));
 for(const extra of [{visible:'2026-12-11T09:30'},{visible:'2026-12-12T11:00'},{match:false},{proof:''},{asin:'bad'}])a.throws(()=>act(s,'impactVerify',{...verify,...extra}));
 a.throws(()=>act(s,'impactVerify',verify,'manager'));
 const n=act(s,'impactVerify',verify);
 a.throws(()=>act(n,'impactVerify',verify));
 a.deepEqual(I.ranges(I.release(n,'R1')),[['2026-12-05','2026-12-11'],['2026-12-13','2026-12-19']])
});
test('排除提交、过渡和生效日，按当地完整周对比并隔离来源',()=>{
 const r={...I.demo,visible:'2026-11-11T12:00'};
 a.equal(I.ranges(r)[1][0],'2026-11-12');a.equal(I.ranges(r)[0][1],'2026-11-07');
 const p=I.example();
 for(const field of ['asin','key','zone','sku','site','currency'])a.throws(()=>I.validate({...p,[field]:'bad'},I.demo));
 a.throws(()=>I.validate({...p,extra:'customer'},I.demo))
});
test('去重咨询订单，展示全部原始工单，排除超窗记录',()=>{
 const p=I.example();const t=p.tickets[0];
 p.tickets.push({...t,ref:'outside',date:I.add(p.orders[0].delivered,7)});
 const s=I.analyze(p);
 a.deepEqual(s.periods.map(x=>[x.n,x.related.length,x.count]),[[124,9,7],[138,3,3]]);
 a.equal(s.delta,3/138-7/124);a.equal(s.status,'有同期干扰');
 a.equal(s.periods[0].returns,4);a.equal(s.periods[0].returned,1);
 a.equal(s.periods[0].acos,27790/87500)
});
test('未成熟、无关联与分母为零时不产生效应结论',()=>{
 let p=I.example();p.orders.at(-1).delivered=null;
 a.equal(I.analyze(p).delta,null);a.equal(I.analyze(p).periods[1].rate,null);
 p=I.example();p.tickets[0].oid=null;a.equal(I.analyze(p).periods[0].rate,null);
 p=I.example();p.tickets=[];p.orders=[];a.equal(I.analyze(p).periods[0].rate,null);
 p=I.example();p.asOf='2026-11-21';a.equal(I.analyze(p).periods[1].acos,null)
});
test('异常行整批拒绝，检测价格、折扣、断货和流量结构变化',()=>{
 for(const k of ['orders','days','tickets']){const p=I.example();p[k].push(p[k][0]);a.throws(()=>I.analyze(p))}
 const p=I.example();p.days[0].stock=0;p.days.slice(7).forEach(d=>d.broadPct=60);
 a.equal(I.analyze(p).risks.length,4)
});
test('审批权限、批次变更失效、历史审批和冲突检测',()=>{
 const s=F.init();a.throws(()=>act(s,'impactPropose',{...propose,plan:'保留当前版'}));
 a.throws(()=>act(s,'impactPropose',{...propose,plan:'申请回退',target:1}));
 const n=act(s,'impactPropose',propose),vote={action:'通过',note:'核实价格'};
 a.throws(()=>act(n,'impactDecide',vote));a.throws(()=>act(n,'impactPropose',propose));
 a.equal(I.batch(act(n,'impactDecide',vote,'manager'),'DEMO').record.reviews[0].decision.action,'通过');
 const p=I.example();p.days[0].price=2000;
 const updated=act(n,'impactImport',{packet:p},'manager');
 a.throws(()=>act(updated,'impactDecide',vote,'manager'));
 a.throws(()=>act(updated,'impactImport',{packet:p},'manager'));
 a.throws(()=>act(updated,'impactPropose',{...propose,rev:0}),/版本冲突/)
});
test('上架证据撤销后冻结复盘，拒绝未来批次',()=>{
 const s=act(shipped(),'impactVerify',verify),r=I.release(s,'R1');
 a.throws(()=>act(s,'impactImport',{key:'R1',packet:I.example(r)},'manager'));
 const hold=act(s,'studioFact',{key:'F5',source:'清单',date:'2026-12-12',owner:'QA',valid:false,note:'重核'},'manager');
 a.equal(I.release(hold,'R1').frozen,true);
 a.throws(()=>act(hold,'impactImport',{key:'R1',packet:I.example(r)},'manager','2027-01-01T00:00:00Z'))
});
test('1:1 访客实验防止提前选优、流量失衡和普通前后对比冒充随机试验',()=>{
 const c={a:5000,b:5000,x:300,y:420,goal:4000,random:true,isolated:true};
 a.equal(I.experiment(c).result,'B 转化较高');
 a.equal(I.experiment({...c,y:300}).result,'差异证据不足');
 for(const edit of [{a:8000},{goal:6000},{random:false},{isolated:false}])a.equal(I.experiment({...c,...edit}).result,'暂不选优');
 a.throws(()=>I.experiment({...c,x:5001}))
});
test('周报只允许重排既有行动，拒绝伪造数字或漏掉提示',()=>{
 const info=I.analyze(I.example()),keys=I.priorities(info).reverse();
 a.deepEqual(I.rank(info,JSON.stringify(keys)),keys);
 for(const bad of [keys.slice(1),[...keys,'提高10%'],['repeat','repeat','repeat']])a.throws(()=>I.rank(info,JSON.stringify(bad)))
});
test('双稿评测校验同一输入、来源、审核者与漏放数',()=>{
 const rows=I.toolsInput();a.throws(()=>I.validateTools(rows));
 for(const r of rows)for(const k of ['a','b'])Object.assign(r[k],{tool:'Test',version:'v1',prompt:k,raw:'fixture',editMs:500,generationMs:1000,costCents:1});
 let s=act(F.init(),'impactTools',{rows},'manager');
 const score={i:0,a:'退回',b:'漏放',note:'反例'};
 a.throws(()=>act(s,'impactRate',score,'manager'));
 s=act(s,'impactRate',score);a.throws(()=>act(s,'impactRate',score));
 a.equal(I.toolsSummary(s.benchmark)[1].leaks,1);a.equal(I.toolsSummary(s.benchmark)[0].median,500);
 rows[1].input='不同';a.throws(()=>I.validateTools(rows))
});
test('真实公开数据与独立 Excel 复核的四项计数一致',()=>{
 const raw=require('node:fs').readFileSync(__dirname+'/../docs/data/retail.js','utf8');
 const data=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1)),s=data.all;
 a.deepEqual([s.lines,s.cancel,s.positive,s.qty],[541909,9288,530104,5588376]);
 a.equal(s.lines,s.cancel+s.positive+s.other);a.equal(s.orders,19960);
 a.ok(data.markets.length===6&&data.multi<s.orders)
});
test('V2.2 手工复盘不能绕过生效时间、干扰与建议审批',()=>{
 const s=shipped(),at='2027-01-08T12:00:00Z';
 const close=w=>act(w,'studioCheck',{id:1,result:'符合预期',note:'核对'},'manager',at);
 a.throws(()=>close(s),/核验/);
 const n=act(s,'impactVerify',verify),packet=I.example(I.release(n,'R1'));
 const load=w=>act(w,'impactImport',{key:'R1',packet},'manager',at);
 const risk=load(n);a.throws(()=>close(risk),/干扰/);
 packet.days.forEach(d=>{d.price=2499;d.promo=false});
 const fair=load(risk);a.throws(()=>close(fair),/审批/);
 const q=act(fair,'impactPropose',{...propose,key:'R1',due:'2027-01-10',plan:'保留当前版'},'operator',at);
 const signed=act(q,'impactDecide',{key:'R1',action:'通过',note:'已复核'},'manager',at);
 a.equal(close(signed).studio.versions[0].status,'closed')
});
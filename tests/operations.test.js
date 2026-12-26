const test=require('node:test'),assert=require('node:assert/strict');
const O=require('../docs/ops/domain'),F=require('../docs/ops/workflow');
const data=O.demo(),csv=O.csv(data);
const base=O.period(data,'',14);
const action=(state,role,type,values={})=>F.apply(state,role,{type,rev:state.rev,...values});
test('28 天三款商品，金额精确到美分，CSV 可往返',()=>{
 assert.equal(data.length,84);assert.deepEqual(O.parseCSV('\uFEFF'+csv),data);
 const s=O.aggregate(base);
 assert.deepEqual([s.net,s.profit,s.spend,s.orders,s.refunds,s.adSales],[728357,148368,115595,349,6,392715]);
 assert.equal(s.profit,s.net-s.spend-s.cost);
 assert.equal(s.acos,115595/392715);
 assert.equal(O.aggregate(O.period(data,'PB-03',14)).profit,-15425)
});
test('PB-01 的最后 14 天与专题的曝光、点击和归因订单逐日相同',()=>{
 const {sample}=require('../docs/data/case');
 assert.deepEqual(O.period(data,'PB-01',14).map(r=>[r[2],r[3],r[4],r[6],r[7]]),sample)
});
test('拒绝重复、缺行、空白、非法日期、金额精度和无效漏斗',()=>{
 let f=csv.split('\r\n');
 for(let x of [csv+'\n'+f[1],f.slice(0,-1).join('\n'),csv.replace('PB-01','XYZ'),csv.replace('2026-10-18','2026-02-30'),csv.replace('1115',''),csv.replace(/,\d+\.\d{2},/,',3.999,'),csv.replace('1115','1'),csv.replace('1115','-2')])assert.throws(()=>O.parseCSV(x));
});
test('库存补货向上取整，零需求不预测覆盖天数',()=>{
 const p=O.item('PB-02'),i=O.inventory(data,p);
 assert.deepEqual([i.buy,i.days,i.target,i.amount],[201,1.6,240,90450]);
 assert.equal(O.inventory(data,p,500).buy,0);
 const z=data.map(([d,s])=>[d,s,0,0,0,0,0,0,0,0,0]);
 assert.equal(O.inventory(z,p).days,null);assert.equal(O.aggregate(z).acos,null);
 assert.equal(O.targets(z,'PB-01')[0].level,'样本不足')
});
test('分组贡献与广告保本点击成本',()=>{
 const t=O.targets(base,'PB-03')[1];assert.equal(t.balance,-46227);
 assert.ok(t.safe<t.cpc);assert.equal(O.alerts(data,'',14).length,4)
});
test('审批需职责分离，退回可重提，拒绝审批后的重复写入',()=>{
 let s=F.init();
 assert.throws(()=>action(s,'viewer','start',{id:2}));
 assert.throws(()=>action(s,'operator','approve',{id:1,text:'错误'}));
 s=action(s,'manager','reject',{id:1,text:'重写'});
 assert.throws(()=>action(s,'operator','submit',{id:1,text:'skipped'}));
 s=action(s,'operator','start',{id:1});
 assert.throws(()=>action(s,'operator','submit',{id:1,text:'Best Waterproof travel bag'}));
 s=action(s,'operator','submit',{id:1,text:O.item('PB-01').title});
 s=action(s,'manager','approve',{id:1,text:'已核对包装'});
 assert.equal(s.tasks[0].status,'done');assert.equal(s.events.length,4);
 assert.throws(()=>action(s,'manager','approve',{id:1,text:'重复'}));
 assert.throws(()=>F.apply(s,'manager',{type:'rollback',rev:1}),/版本冲突/)
});
test('新建预警任务防重复，审核前数据变化需重新核对',()=>{
 let s=F.init(),v={title:'库存核对',owner:'运营',due:'2026-11-18',priority:'P0',kind:'stock',sku:'PB-02',key:'PB-02-stock',brief:'库存不足'};
 s=action(s,'operator','create',v);assert.throws(()=>action(s,'operator','create',v));
 s=action(s,'operator','start',{id:3});s=action(s,'operator','submit',{id:3,text:'已核对'});
 s=action(s,'manager','import',{name:'test.csv',csv:csv.replace('1115','1200')});
 assert.throws(()=>action(s,'manager','approve',{id:3,text:'通过'}),/批次/);
 s=action(s,'manager','rollback');assert.deepEqual(s.data,data)
});
test('标题风险和事实勾选在状态机执行，阻止重复送审',()=>{
 let s=F.init(),v={sku:'PB-02',text:O.item('PB-02').title,confirmed:true};
 assert.throws(()=>action(s,'operator','propose',{...v,confirmed:false}));
 assert.throws(()=>action(s,'operator','propose',{...v,text:'Best Waterproof Organizer'}));
 s=action(s,'operator','propose',v);assert.equal(s.tasks[0].status,'review');
 assert.throws(()=>action(s,'operator','propose',v))
});
test('导入权限与原子性，禁止重复导入',()=>{
 let s=F.init();const same={name:'s.csv',csv};
 assert.throws(()=>action(s,'operator','import',same),/主管/);
 assert.throws(()=>action(s,'manager','import',same),/完全一致/);
 assert.throws(()=>action(s,'manager','import',{...same,csv:'bad.csv'}));assert.equal(s.rev,0)
});
test('主管可调整库存并留下记录，库存变化使未决补货审批失效',()=>{
 let s=F.init(),v={sku:'PB-02',stock:220,inbound:16,lead:12,buffer:4,reason:'盘点核对'};
 assert.throws(()=>action(s,'operator','inventory',v));
 assert.throws(()=>action(s,'manager','inventory',{...v,lead:-1}));
 s=action(s,'operator','create',{title:'补货',sku:'PB-02',kind:'stock',due:'2026-11-18',priority:'P0',brief:'本周核对',owner:'运营'});
 s=action(s,'operator','start',{id:3});s=action(s,'operator','submit',{id:3,text:'计划补货'});
 s=action(s,'manager','inventory',v);
 assert.equal(s.inventory['PB-02'].stock,220);assert.ok(s.events[0].detail.includes('盘点'));
 assert.throws(()=>action(s,'manager','approve',{id:3,text:'通过'}),/库存已变化/)
});
// The portfolio and Excel report use the same reference periods.
const shift=require('../docs/portfolio/shift.js');
const orderSample=require('../docs/portfolio/orders.js');
test('作品集两期净销售额差可拆为广告、履约与贡献变化',()=>{
 const a=O.aggregate(base),b=O.aggregate(O.period(data,'',14,14));
 assert.deepEqual([a.net-b.net,a.spend-b.spend,a.cost-b.cost,a.profit-b.profit],[119639,45453,72978,1208]);
 assert.equal(a.net-b.net,a.spend-b.spend+a.cost-b.cost+a.profit-b.profit)
});
test('发货核对区分暂缓、催仓和补号，保留跟进记录并拒绝重复运单',()=>{
 const s=shift.initial(),summary=()=>['正常','催仓','补号','暂缓'].map(t=>shift.rows(orderSample,s).filter(r=>r.current===t).length);
 assert.deepEqual(summary(),[23,4,2,1]);
 assert.throws(()=>shift.change(orderSample,s,'OD004','补录','SF826004'));
 shift.change(orderSample,s,'OD002','记录','等待仓库回复');
 assert.throws(()=>shift.change(orderSample,s,'OD002','补录','SF826001'));
 shift.change(orderSample,s,'OD002','补录','SF826002');
 assert.deepEqual(summary(),[24,3,2,1]);
 assert.throws(()=>shift.change(orderSample,s,'OD002','补录','SF826002'));
 shift.change(orderSample,s,'OD003','补录','SF826003');
 assert.deepEqual(summary(),[25,3,1,1]);
 assert.match(shift.report(orderSample,s),/等待仓库回复/);
 assert.equal(orderSample.orders[1].waybill,null)
});
test('交班记录拒绝缺回执、非法日期与重复更新，导出保留责任岗位',()=>{
 const s=shift.initial(),save=(due,note)=>shift.update(s,3,'已完成','客服',due,note);
 assert.throws(()=>save('2026-12-12',' '));assert.throws(()=>save('2026-02-30','已校对'));
 save('2026-12-12','已复核包装');assert.throws(()=>save('2026-12-12','已复核包装'));
 assert.match(shift.report(orderSample,s),/客服.*已完成.*已复核包装/)
});

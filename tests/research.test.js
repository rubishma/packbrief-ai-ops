const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const R=require('../docs/ops/insights'),F=require('../docs/ops/workflow');
const {search,control,sales,stock,voice,rivals}=R.samples;
const cmd=(kind='search',csv=R.templates[kind])=>({type:'researchImport',scope:'STORE-US',asOf:'2026-11-21',kind,csv,rev:0});
const run=(s,c,actor='manager')=>F.apply(s,actor,{...c,rev:s.rev});
test('可下载的演练模板与预置样本逐字一致',()=>{
 for(const [k,v] of Object.entries(R.templates)){
   const csv=readFileSync(__dirname+'/../docs/samples/'+k+'.csv','utf8');
   assert.equal(csv.replace(/^\uFEFF/,'').replaceAll('\r\n','\n'),v.replaceAll('\r\n','\n'))
 }
});
test('CSV 中的换行、引号、制表符和导出公式保护',()=>{
 const a=[['x','y'],['x,"a"\nb',' @SUM(1)']];
 assert.deepEqual(R.readCSV(R.encode(a,true))[1].values,['x,"a"\nb',"' @SUM(1)"]);
 assert.equal(R.readCSV('a\tb\n1\t2')[1].values[1],'2');
 assert.throws(()=>R.readCSV('a,b\n"x,y'),/引号/)
});
test('部分英中字段、Excel 序列号与美国日期',()=>{
 const csv=R.templates.search.replace('Customer Search Term','客户搜索词').replace('Clicks','点击量').replace('Spend','花费').replaceAll('2026-11-01','11/1/2026').replaceAll('2026-11-14',String(Date.UTC(2026,10,14)/86400000+25569));
 assert.deepEqual(R.imported(cmd('search',csv),1).data,search.data);
 assert.equal(R.sum(search.data).spend,115595);
 assert.equal(R.analyze(search).filter(r=>r.status==='优先排查').length,5);
 assert.equal(R.analyze(search).find(r=>r.type==='商品定位').query,'B0DEMO1234')
});
test('币种、缺列、重复、日期和归因口径错误整批拒收',()=>{
 const x=R.templates.search;
 for(const bad of [x.replace('USD','CAD'),x.replace('Targeting','Target'),x+'\n'+x.split('\n')[1],x.replace('2026-11-14','2026-11-31'),x.replaceAll('7 Day','14 Day'),x.replace('86.80','86.801'),x.replace('Clicks','Spend')]){
   assert.throws(()=>R.imported(cmd('search',bad),1))
 }
});
test('未成熟数据只观察，零分母不伪造百分比',()=>{
 assert.equal(R.mature(search),true);
 assert.ok(R.analyze({...search,asOf:'2026-11-20'}).every(x=>x.status==='待归因'));
 assert.equal(R.sum([]).acos,null);
 assert.equal(R.sum([]).cvr,null);
 assert.equal(R.analyze(search,30,500000,9999)[0].status,'观察')
});
test('按活动核对，跨活动抵消和覆盖差异不能误报通过',()=>{
 const c=structuredClone(control);
 assert.equal(R.reconcile(search,c).status,'金额与数量相符');
 c.data[0].spend++;c.data[1].spend--;
 assert.equal(R.sum(c.data).spend,R.sum(search.data).spend);
 assert.equal(R.reconcile(search,c).rows.filter(r=>r.note!=='相符').length,2);
 c.data[0].date='2026-11-02';
 assert.equal(R.reconcile(search,c).rows[0].note,'日期覆盖不同');
 assert.equal(R.reconcile(search,{...c,scope:'DIFFERENT'}).status,'口径不一致')
});
test('店铺按 SKU、ASIN、快照及成本日核算，未分配数据留空',()=>{
 const s=R.shop(sales,stock);
 assert.equal(s.revenue,82000);assert.equal(s.rows[0].contribution,20000);
 assert.equal(s.rows[0].coverage,3.15);
 assert.deepEqual(s.rows.map(r=>r.issue),['可试算','成本跨期','缺商品映射']);
 assert.equal(s.rows[1].contribution,null);
 const c=structuredClone(stock);c.data[0].asin='B0DEMO0004';
 assert.equal(R.shop(sales,c).rows[0].issue,'ASIN 不符');
 const a=structuredClone(sales);a.data.pop();
 assert.equal(R.shop(a,c).status,'缺独立总数');
 a.data.push({...sales.data.at(-1),units:2});
 assert.equal(R.shop(a,c).status,'销售差异')
});
test('评论主题保留原文，竞品只取同一商品最近两期',()=>{
 assert.equal(new Set(R.voices(voice).flatMap(t=>t.rows.map(r=>r.ref))).size,12);
 assert.ok(R.rivals(rivals).every(r=>r.now.code===r.prev.code&&r.now.date>r.prev.date))
});
test('权限、版本、独立数据、重复文件与单步回退',()=>{
 const s=F.init(),c=cmd();
 for(const role of ['operator','viewer'])assert.throws(()=>run(s,c,role));
 const a=run(s,c);
 assert.equal(R.current(a,'control'),null);assert.deepEqual(a.data,s.data);
 assert.throws(()=>F.apply(a,'manager',c),/版本/);
 assert.throws(()=>run(a,c),/一致/);
 const b=run(a,{...c,csv:c.csv.replace('86.80','86.81')});
 assert.equal(R.sum(b.study.search.data).spend,115596);
 const u=run(b,{type:'researchUndo',kind:'search'});
 assert.equal(R.sum(u.study.search.data).spend,115595);
 assert.throws(()=>run(u,{type:'researchUndo',kind:'search'}));
 assert.ok(R.current(run(u,{type:'researchClear',kind:'search'}),'search').demo)
});
test('搜索词工单使用独立数据版本，汇总被替换后不能沿用旧结论',()=>{
 let s=run(F.init(),{type:'create',sku:'调研',kind:'ads',priority:'P1',due:'2026-11-23',title:'复核',brief:'查词',owner:'运营'},'operator');
 const id=s.tasks[0].id;
 s=run(s,{type:'start',id},'operator');
 s=run(s,{type:'submit',id,text:'等待回填'},'operator');
 s=run(s,cmd());
 assert.throws(()=>run(s,{type:'approve',id,text:'检查'}),/调研批次/);
 assert.equal(run(s,{type:'reject',id,text:'重新查词'}).tasks[0].status,'returned')
});test('报表时区、导出时间与同区间修订预警',()=>{
 const x=R.imported({...cmd(),zone:'UTC'},1),z=R.imported(cmd('control'),2);
 assert.equal(R.reconcile(x,z).status,'口径不一致');
 assert.throws(()=>R.imported({...cmd(),extracted:'2026-11-15T12:00'},1),/导出时间/);
 const b=structuredClone(x);b.data[0].spend+=30000;
 assert.match(R.compareBatch(x,b),/达到 20%/);
 assert.match(R.compareBatch(x,{...b,scope:'US2'}),/不计算/)
});
test('同一活动两天抵消的差额可以定位到具体日期',()=>{
 const day=(date,spend)=>({date,end:date,campaign:'A',clicks:1,orders:0,sales:0,spend});
 const a={...search,data:[day(search.start,500),day(search.end,500)]};
 const c={...control,data:[day(search.start,300),day(search.end,700)]};
 const q=R.reconcile(a,c);
 assert.equal(q.status,'待核对');assert.equal(q.rows[0].diff.spend,0);assert.equal(q.rows[0].different.length,2)
});
const test=require('node:test'), assert=require('node:assert/strict');
const {sample,draft,listing,words,reasons,product}=require('../docs/data/case.js');
const {validate,stats,review,pct,audit,parseTrend}=require('../docs/core.js');
const [a,b,t]=[sample.slice(0,7),sample.slice(7),sample].map(stats);
test('14 日逐项加总，百分比用汇总数计算',()=>{
 assert.deepEqual(validate(sample),sample);
 assert.deepEqual([a.views,a.clicks,a.orders,a.ctr,a.cvr],[10000,300,18,3,6]);
 assert.deepEqual([b.views,b.clicks,b.orders,b.ctr,b.cvr],[12000,480,24,4,5]);
 assert.deepEqual([t.clicks,t.orders,pct(t.cvr),pct(t.ctr)],[780,42,'5.38%','3.55%'])
});
test('固定点击占比，分离组内变化与构成变化',()=>{
 const text=review(a,b).join(' ');
 for(const part of ['6.12%','+0.12','-1.12'])assert.ok(text.includes(part));
 assert.notEqual(review(a,a)[0],review(a,b)[0]);
 assert.ok(review(a,stats([[10,5,0,5,0]]))[0].includes('组内'))
});
test('零分母时不输出无穷或虚构贡献',()=>{
 let z=stats([[0,0,0,0,0]]);assert.equal(z.cvr,null);assert.equal(pct(z.ctr),'暂无数据');
 assert.match(review(a,z)[0],/不足/)
});
test('空白、负值、小数、漏行、超限和不一致均拦截',()=>{
 for(let x of ['',null,-2,1.2,' ',1e9,10,'1e2']){
  let d=structuredClone(sample);d[0][0]=x;assert.throws(()=>validate(d))
 }
 assert.throws(()=>validate(sample.slice(1)));
 let d=structuredClone(sample);d[2][2]=40;assert.throws(()=>validate(d))
});
test('风险样例与定稿',()=>{
 assert.equal(audit('Best Waterproof Travel Bag with Charger, 6 Elastic Loops').length,4);
 assert.equal(audit(draft.detail).length,1);assert.deepEqual(audit([...listing.titles,...listing.bullets,listing.detail].join(' ')),[]);
 assert.equal(new Set(words.map(r=>r[0])).size,18);assert.ok(reasons.every(r=>product[r[0]]))
});
test('趋势导入保留三词对应关系，拒绝错序/越界',()=>{
 let text='Category: All categories\n\nWeek,travel cable organizer: (United States),tech pouch,cable organizer\n2026-01-01,29,40,20\n2026-01-08,<1,24,89';
 assert.equal(parseTrend(text).series[0].values[1],.5);
 assert.throws(()=>parseTrend(text.replace('89','103')));
 assert.throws(()=>parseTrend(text.replace('tech pouch','bag')));
 assert.throws(()=>parseTrend(text.replace('01-08','01-01')))
});
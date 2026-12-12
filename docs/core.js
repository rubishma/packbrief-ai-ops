// 统一使用百分数（不是小数），绝对变动用百分点。
const rate=(a,b)=>b?a/b*100:null;
function validate(d){
 if(!Array.isArray(d)||d.length!==14)throw Error('需要完整的 14 天数据');
 return d.map((row,i)=>{
  if(!Array.isArray(row)||row.length!==5||row.some(x=>!['string','number'].includes(typeof x)||!/^\d{1,9}$/.test(String(x))))throw Error('第 '+(i+1)+' 天须填写 0 至 999999999 的整数，不能留空');
  let [v,h,a,l,b]=row.map(Number);
  if(h+l>v||a>h||b>l)throw Error('第 '+(i+1)+' 天的总点击不能超过曝光，各组订单不能超过该组点击');
  return [v,h,a,l,b]
 })
}
function stats(rows){
 let [views,h,a,l,b]=rows.reduce((sum,r)=>sum.map((x,i)=>x+r[i]),[0,0,0,0,0]);
 const clicks=h+l,orders=a+b;
 return {views,clicks,orders,ctr:rate(clicks,views),cvr:rate(orders,clicks),
 groups:[[h,a,rate(a,h),rate(h,clicks)],[l,b,rate(b,l),rate(l,clicks)]]}
}
const pct=x=>x==null?'暂无数据':x.toFixed(2).replace(/0$/,'')+'%';
const delta=(a,b)=>a==null||b==null?null:a-b;
const signed=x=>x==null?'暂无数据':(x>0?'+':'')+Number(x.toFixed(2));
// 先变组内转化率，再变点击份额。两项贡献之和等于总体转化率变化。
function review(a,b){
 let groups=[...a.groups,...b.groups];
 if(groups.some(g=>g[2]==null))return ['分组点击不足','至少一组没有点击，无法分离流量结构与组内转化的影响。先补齐可比数据。','检查流量和归因记录，暂缓测试。'];
 let fixed=b.groups.reduce((s,g,i)=>s+g[2]*a.groups[i][3]/100,0);
 let mix=b.cvr-fixed,within=fixed-a.cvr;
 let adverse=mix<-.001&&mix<=within;
 return [adverse?'先检查搜索词带来的流量':within<-.001?'先检查组内转化表现':'保留当前方案并继续观察',
 '按第 1 周的点击占比重算，第 2 周转化率为 '+pct(fixed)+'。组内转化变化贡献 '+signed(within)+' 个百分点，流量占比变化贡献 '+signed(mix)+' 个百分点。',
 adverse?'拆分精准词与泛词投放，先核对新增搜索词的购买意图。确认流量可比后，再测尺寸副图。':within<-.001?'先排查价格、库存和配送变化，确认流量可比后再测尺寸副图。':'核对样本量与投放条件，继续观察两组表现，暂不宣称提升。']
}
function audit(s){
 const rules=[
 [/\b(best|#1|perfect|always|never|guaranteed)\b/i,'绝对化或排名承诺缺少依据'],
 [/water[ -]?(proof|resistant)|shock[ -]?proof|magnetic|hard.shell|leather|nylon/i,'性能、材质或结构未核实'],
 [/sold separately/i,'没有另售记录，改为 not included'],
 [/with (a )?(free )?(charger|charging cable)|includes? (a )?(charger|cables?)|charger (is )?included/i,'包装冲突，实际仅售空包'],
 [/\b(\w+)\s+\1\b/i,'发现连续重复的英文单词'],
 [/\b(?!4\b|four\b)(\d+|one|two|three|five|six) (elastic )?(cable )?loops?\b/i,'数量与四个弹力环的设定冲突']
 ];return rules.filter(([r])=>r.test(s)).map(x=>x[1])
}
// 只接受本案例指定的三列搜索词和日期。<1 用 0.5 近似。
function parseTrend(s){
 const rows=s.replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.split(',').map(c=>c.trim().replace(/^"|"$/g,'')));
 const names=['travel cable organizer','tech pouch','cable organizer'];
 const ix=rows.findIndex(r=>r.length===4&&names.every((n,i)=>r[i+1].toLowerCase().split(':')[0].trim()===n));
 if(ix<0)throw Error('请按链接中的三词顺序导出趋势 CSV，保留日期列及三列热度。');
 let data=rows.slice(ix+1).filter(r=>r.join('').trim());
 if(data.length<2||data.length>500||data.some(r=>r.length!==4||!/^\d{4}-\d\d(?:-\d\d)?$/.test(r[0])||r.slice(1).some(v=>!/^([0-9]{1,2}|100|<1)$/.test(v))))throw Error('需要 2 至 500 行按日期排列的热度值（0–100 或 <1）。');
 if(data.some((r,i)=>i&&r[0]<=data[i-1][0]))throw Error('日期应严格递增。');
 return {dates:[data[0][0],data.at(-1)[0]],count:data.length,series:names.map((name,i)=>({name,values:data.map(r=>r[i+1]==='<1'?.5:+r[i+1])}))}
}
if(typeof module!=='undefined')module.exports={validate,stats,review,pct,audit,parseTrend};

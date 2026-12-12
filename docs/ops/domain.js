// 同一组业务规则在浏览器演示模式和 Node 服务端执行。所有金额使用美分。
(function (root, build) {
  if (typeof module === 'object') module.exports = build(require('../data/case.js').sample);
  else root.Ops = build(sample);
})(globalThis, function (sample) {
  'use strict';
  const catalog = [
    {id:'PB-01', name:'旅行数码收纳包', color:'橄榄绿', img:'scene', price:2499, landed:685, fee:375, ship:440, stock:145, inbound:30, lead:15, buffer:5,
     terms:['travel cable organizer','tech pouch'], title:'Travel Cable Organizer with 4 Elastic Loops, Olive Green',
     facts:'Olive green, 20 x 12 x 5 cm closed. Four cable loops and a zippered mesh pocket.'},
    {id:'PB-02', name:'迷你线材包', color:'深海蓝', img:'mini', price:1699, landed:450, fee:255, ship:354, stock:24, inbound:15, lead:12, buffer:4,
     terms:['mini cable pouch','travel accessories'],title:'Mini Cable Pouch with Side Loop, Ocean Blue',
     facts:'Ocean blue, 15 x 9 x 3 cm closed. Single zipper, side loop and orange zipper pull.'},
    {id:'PB-03', name:'双层旅行收纳包', color:'沙岩米', img:'duo', price:3299, landed:1120, fee:495, ship:583, stock:230, inbound:0, lead:20, buffer:5,
     terms:['double compartment tech pouch','electronics organizer'],title:'Two-Compartment Tech Organizer with Carry Handle, Sand Beige',
     facts:'Sand beige, 24 x 14 x 8 cm closed. Two zippered compartments and a short carry handle.'}
  ];
  const roles={operator:'运营',manager:'主管',viewer:'访客'};
  const fields=['date','sku','impressions','exact_clicks','exact_orders','exact_spend_usd','broad_clicks','broad_orders','broad_spend_usd','organic_orders','refunds'];
  const day=86400000;
  const iso=t=>new Date(t).toISOString().slice(0,10);
  const divide=(a,b)=>b?a/b:null;
  const item=id=>catalog.find(p=>p.id===id);
  function assert(ok,reason){if(!ok)throw Error(reason)}
  function validDay(s){
    return typeof s==='string' && /^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && iso(Date.parse(s))===s;
  }
  function demo(){
    let data=[];
    for(let i=0;i<28;i++){
      const date=iso(Date.UTC(2026,9,18+i)), w=i%7, v=[1,2,1,3,2,4,3][w];
      const [imp,c1,o1,c2,o2]=i>=14?sample[i-14]:[1040+v*75,16+v*3,1+w%2,8+v,w===5?1:0];
      const lift=i>=21?2:i>=14?1:0;
      data.push([date,'PB-01',imp,c1,o1,c1*31,c2,o2,c2*27,1+v+(i%4===1?1:0),i%10===3?1:0]);
      data.push([date,'PB-02',1520+v*154+lift*220,40+v*6+lift*8,3+v+lift,(40+v*6+lift*8)*24,21+v*5,1+w%2,(21+v*5)*20,3+v+lift,i%6===3?1:0]);
      const broad=18+4*v+lift*17;
      data.push([date,'PB-03',820+v*115+lift*310,21+v*2,1+w%3,(21+v*2)*37,broad,w===4?1:0,broad*(42+lift*15),1+w%2,i%8===1?1:0]);
    }
    return data
  }
  function csv(data){
    return [fields,...data.map(r=>r.map((n,i)=>[5,8].includes(i)?(n/100).toFixed(2):n))].map(r=>r.join(',')).join('\r\n')
  }
  // 固定列无自由文本。允许 Excel 导出的外层双引号，拒绝未知列和缺失行。
  function parseCSV(text){
    assert(typeof text==='string' && text.length<=120000,'仅接受 120 KB 内的 UTF-8 模板');
    const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    const cols=s=>s.split(',').map(x=>x.trim().replace(/^"([^"]*)"$/,'$1'));
    assert(cols(lines.shift()).join(',')===fields.join(','),'表头或列顺序不符，请下载模板');
    const seen=new Set(), dates=new Set();
    const data=lines.map((s,i)=>{
      const row=cols(s), at='第 '+(i+2)+' 行 · ';
      assert(row.length===fields.length,at+'列数有误');
      assert(validDay(row[0]) && item(row[1]),at+'日期或 SKU 无效');
      const key=row[0]+row[1];
      assert(!seen.has(key),at+'日期和 SKU 重复'); seen.add(key); dates.add(row[0]);
      const r=row.map((v,j)=>{
        if(j<2)return v;
        const cash=j===5||j===8;
        assert((cash?/^\d{1,7}(\.\d{1,2})?$/:/^\d{1,7}$/).test(v),at+fields[j]+' 应为非负'+(cash?'美元金额，最多两位小数':'整数，最多七位'));
        return cash?Math.round(+v*100):+v
      });
      assert(r[3]+r[6]<=r[2] && r[4]<=r[3] && r[7]<=r[6],at+'曝光、点击、订单的数量关系有误');
      assert(r[10]<=r[4]+r[7]+r[9],at+'退款超过当日订单');
      assert((r[3]||!r[5])&&(r[6]||!r[8]),at+'无点击分组不应产生点击费');
      return r
    });
    const sorted=[...dates].sort();
    assert(sorted.length>=14 && sorted.length<=90,'请提供连续 14 至 90 天的日报');
    assert(data.length===sorted.length*catalog.length,'每天应包含三个 SKU 各一条记录');
    assert(Date.parse(sorted.at(-1))-Date.parse(sorted[0])===(sorted.length-1)*day,'日期存在断档');
    return data.sort((a,b)=>(a[0]+a[1]).localeCompare(b[0]+b[1]))
  }
  function aggregate(data){
    const out={imps:0,clicks:0,paid:0,organic:0,orders:0,refunds:0,spend:0,gross:0,refunded:0,net:0,cost:0,adSales:0,profit:0};
    for(const r of data){
      const p=item(r[1]), paid=r[4]+r[7], count=paid+r[9];
      out.imps+=r[2];out.clicks+=r[3]+r[6];out.paid+=paid;out.organic+=r[9];out.orders+=count;
      out.refunds+=r[10];out.spend+=r[5]+r[8];out.gross+=count*p.price;out.refunded+=r[10]*p.price;
      out.cost+=count*(p.landed+p.fee+p.ship);out.adSales+=paid*p.price;
    }
    out.net=out.gross-out.refunded;
    out.profit=out.net-out.cost-out.spend;
    return {...out,acos:divide(out.spend,out.adSales),tacos:divide(out.spend,out.gross),cvr:divide(out.paid,out.clicks),ctr:divide(out.clicks,out.imps),
      cpc:divide(out.spend,out.clicks),roas:divide(out.adSales,out.spend),margin:divide(out.profit,out.net)}
  }
  function period(data,id,n,skip=0){
    const end=Date.parse(data.at(-1)[0])-day*skip;
    return data.filter(r=>(!id||r[1]===id)&&Date.parse(r[0])<=end&&Date.parse(r[0])>end-day*n)
  }
  function inventory(data,p,stock=p.stock,inbound=p.inbound,lead=p.lead,buffer=p.buffer){
    const count=aggregate(period(data,p.id,14)).orders;
    const velocity=count/14, target=Math.ceil(count*(lead+buffer)/14);
    const days=divide(stock,velocity), buy=Math.max(0,target-stock-inbound);
    return {count,velocity,days,target,buy,urgent:days!==null&&days<=lead,amount:buy*p.landed}
  }
  function targets(data,id){
    const list=[];
    for(const p of catalog.filter(p=>!id||p.id===id)){
      for(const [j,ix] of [3,6].entries()){
        let clicks=0,orders=0,spend=0;
        for(const r of data.filter(r=>r[1]===p.id)){clicks+=r[ix];orders+=r[ix+1];spend+=r[ix+2]}
        const limit=p.price-p.landed-p.fee-p.ship, balance=orders*limit-spend;
        list.push({sku:p.id,word:p.terms[j],clicks,orders,spend,balance,
          cpc:divide(spend,clicks),cvr:divide(orders,clicks),safe:divide(orders*limit,clicks),
          acos:divide(spend,orders*p.price),threshold:limit/p.price,
          level:clicks<25?'样本不足':balance<0?'复核出价':'持续观察'})
      }
    }
    return list
  }
  function alerts(data,id,n){
    let alerts=[];
    for(const p of catalog.filter(p=>!id||p.id===id)){
      const inv=inventory(data,p), rows=period(data,p.id,n);
      const s=aggregate(rows);
      if(inv.urgent||inv.buy)alerts.push({key:p.id+'-stock',sku:p.id,type:'stock',title:p.name+' · 补货预警',why:'可售 '+inv.days.toFixed(1)+' 天，交期 '+p.lead+' 天，建议补 '+inv.buy+' 件',weight:inv.urgent?0:2});
      if(s.profit<0)alerts.push({key:p.id+'-margin',sku:p.id,type:'profit',title:p.name+' · 贡献亏损',why:'本期贡献为 −$'+(-s.profit/100).toFixed(2)+'，核对成本与投放',weight:1});
      for(const a of targets(rows,p.id).filter(t=>t.level==='复核出价')){
        alerts.push({key:p.id+'-'+a.word,sku:p.id,type:'ads',title:a.word,why:'广告直接贡献 −$'+(-a.balance/100).toFixed(2)+'，检查搜索意图',weight:2,word:a.word})
      }
    }
    return alerts.sort((a,b)=>a.weight-b.weight)
  }
  function checks(sku,text){
    let rules=[
      [/water[ -]?(proof|resistant)|shock[ -]?proof|防水|防摔/i,'缺少防水或抗冲击测试'],
      [/with (a )?(free )?(charger|charging cable)|includes? (a )?(charger|cables?)|charger (is )?included|sold separately|赠送/i,'包装或另售描述超出设定'],
      [/\b(best|guaranteed|always|never|perfect|nylon|leather|magnetic)\b/i,'绝对化表述或材质、结构缺少依据'],
      [/\b(\w+)\s+\1\b/i,'连续重复的词语'],
      [/[\r\n<>]/,'标题须为纯文本单行'],
      [/[0-9]\s*(inch|cm|mm)\b/i,'标题中的尺寸需移至详情并复核']
    ];
    if(sku==='PB-01')rules.push([/\b(?!4\b|four\b)(\d+|one|two|three|five|six) (elastic )?(cable )?loops?\b/i,'弹力环数量应为 4']);
    if(sku==='PB-02')rules.push([/two.compartment|double|olive/i,'迷你款的结构或颜色不符']);
    if(sku==='PB-03')rules.push([/single.compartment|mini|olive/i,'双层款的结构或颜色不符']);
    let issues=rules.filter(([rx])=>rx.test(text)).map(r=>r[1]);
    if(text.trim().length<10||text.trim().length>120)issues.push('演示内控要求为 10–120 个字符');
    return issues
  }
  function prompt(sku){
    const p=item(sku);
    return 'Write one US-English ecommerce product title, 10 to 120 characters, plain text only. Use the exact facts below. No superlatives, unsupported performance claims, materials, sizes or accessory promises. Product sold empty. Return just the title.\\n'+p.title+'\\n'+p.facts
  }
  return {catalog,roles,item,iso,validDay,assert,fields,demo,csv,parseCSV,aggregate,period,inventory,targets,alerts,checks,prompt}
});
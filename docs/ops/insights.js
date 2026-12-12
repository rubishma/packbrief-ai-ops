// Ads 研究数据独立于经营账。CSV、浏览器预览和服务端写入共用同一套规则。
(function(root, make) {
  if(typeof module==='object') module.exports=make(require('./domain.js'));
  else root.Research=make(root.Ops);
})(globalThis, function(O){
  'use strict';
  const {assert,validDay}=O;
  const names={search:'搜索词明细',control:'活动汇总',rivals:'竞品快照',voice:'评论样本',sales:'销售与流量',stock:'商品与库存'};
  const columns={
    sku:'seller sku|sku|卖家sku',asin:'asin|child asin|子asin',units:'units ordered|销量',sessions:'sessions|会话数',revenue:'ordered product sales|商品销售额',cost:'unit cost usd|单位成本',fees:'unit fees usd|单件费用',available:'available|可售库存',inbound:'inbound|在途库存',effective:'effective date|生效日期',pack:'package contents|包装清单',
    date:'date|日期|报告日期',start:'start date|开始日期|起始日期',end:'end date|结束日期|截止日期',
    campaign:'campaign name|campaign|广告活动名称|广告活动',group:'ad group name|ad group|广告组名称|广告组',
    targeting:'targeting|投放|投放目标|投放方式|关键词',match:'match type|匹配类型|匹配方式',
    query:'customer search term|search term|用户搜索词|客户搜索词|顾客搜索词|买家搜索词',
    clicks:'clicks|点击量|点击次数',spend:'spend|cost|花费|支出|费用|广告花费',
    orders:'7 day total orders (#)|7 day total orders|7 day total orders (#) |purchases7d|7天总订单数|7天总订单数(#)|7天总订单数（#）|7天总订单数 (#)',
    sales:'7 day total sales|sales7d|7天总销售额|7天销售额',currency:'currency|currency code|货币|币种',
    country:'country|marketplace|国家/地区|国家|站点',
    code:'product id|商品编号|商品编码',name:'product name|商品名称',price:'price usd|售价美元',
    feature:'key feature|核心卖点',source:'source|来源',ref:'review id|评论编号',
    stars:'rating|星级',body:'review text|评论内容'
  };
  const base=['campaign','clicks','spend','orders','sales'];
  const required={sales:['start','end','sku','asin','units','sessions','revenue','currency'],stock:['date','sku','asin','name','pack','cost','fees','available','inbound','effective','currency'],search:[...base,'group','targeting','match','query'],control:base,
    rivals:['date','code','name','price','feature','source'],voice:['date','code','ref','stars','body']};
  function readCSV(input){
    assert(typeof input==='string'&&input.length<=600000,'文件内容过大。请按站点和日期拆分，每份最多 60 万字符。');
    const s=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    const delim=s.split('\n',1)[0].includes('\t')?'\t':',';
    const rows=[];let row=[],v='',quoted=false,closed=false,line=1,begin=1;
    for(let i=0;i<=s.length;i++){
      const c=i===s.length?'\n':s[i];
      if(quoted){
        if(c==='"'){
          if(s[i+1]==='"'){v+='"';i++}else{quoted=false;closed=true}
        }else{if(c==='\n')line++;v+=c}
      }else if(c===delim||c==='\n'){
        row.push(v.trim());v='';closed=false;
        assert(row.length<=120,'超过 120 列，请精简报表');
        if(c==='\n'){
          if(row.some(Boolean))rows.push({at:begin,values:row});
          begin=++line;row=[]
        }
      }else if(c==='"'&&!v&&!closed)quoted=true;
      else{
        assert(!closed||c===' ','第 '+begin+' 行引号后有多余字符');
        assert(c!=='"','第 '+begin+' 行引号格式错误');v+=c
      }
    }
    assert(!quoted,'第 '+begin+' 行引号未闭合');
    assert(rows.length>1&&rows.length<=2501,'需要表头和 1 至 2,500 条数据');
    return rows
  }
  const encode=(rows,safe=false)=>rows.map(r=>r.map(value=>{
    let v=String(value);
    if(safe&&typeof value==='string'&&/^[\s\uFEFF]*[=+\-@]/.test(v))v="'"+v;
    return '"'+v.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n');
  function parseDate(v,where){
    let s=v.replaceAll('/','-');
    let parts=s.match(/^(\d{1,2})-(\d{1,2})-(20\d\d)$/);
    if(parts)s=parts[3]+'-'+parts[1].padStart(2,'0')+'-'+parts[2].padStart(2,'0');
    else if(/^20\d\d-\d{1,2}-\d{1,2}$/.test(s))s=s.split('-').map(n=>n.padStart(2,'0')).join('-');
    else if(/^\d{5}$/.test(s))s=O.iso(Date.UTC(1899,11,30)+Number(s)*86400000);
    else if(/^[A-Za-z]{3} \d{1,2}, 20\d\d$/.test(v)){
      let [month,day,yr]=v.replace(',','').split(' ');
      s=yr+'-'+String('jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(month.toLowerCase())+1).padStart(2,'0')+'-'+day.padStart(2,'0')
    }
    assert(validDay(s),where+'日期无效，使用 YYYY-MM-DD 或美国月/日/年');return s
  }
  const normalize=k=>k.toLowerCase().replace(/\s*\((?:usd|\$)\)$/i,'').replace(/\s+/g,' ').trim();
  function parse(kind,input,asOf){
    assert(Object.hasOwn(names,kind),'未知数据类型');
    const ads=kind==='search'||kind==='control';
    const rows=readCSV(input),headers=rows.shift().values.map(normalize),map={};
    for(const [key,values] of Object.entries(columns)){
      const matched=headers.map((h,i)=>values.split('|').includes(h)?i:-1).filter(i=>i>=0);
      if(matched.length>1)throw Error('表头中存在重复映射 · '+key);
      if(matched.length)map[key]=matched[0]
    }
    if(ads||kind==='sales'||kind==='stock')assert(validDay(asOf),'请标明报告截至日');
    if(ads){
      assert(!(map.date!=null&&(map.start!=null||map.end!=null)),'请仅保留日期或区间的一种时间口径');
      assert(map.date!=null||(map.start!=null&&map.end!=null),'缺少日期或完整的 Start Date / End Date。');
      assert(!headers.some(h=>/\b(?:14|30) day (total )?(sales|orders)|(?:14|30)天总(订单|销售)/.test(h))||map.orders!=null&&map.sales!=null,'仅支持 7 天归因的订单与销售额')
    }
    const missing=required[kind].filter(k=>map[k]==null);
    assert(!missing.length,'缺少列 · '+missing.map(k=>columns[k].split('|')[0]).join('、'));
    const seen=new Map(),data=[];
    for(const {at,values} of rows){
      const loc='第 '+at+' 行 · ';
      assert(values.length===headers.length,loc+'列数与表头不同');
      function field(key,max=180,empty=false){
        const v=values[map[key]]??'';
        assert((empty||v)&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v),loc+key+' 为空、过长或有非法字符');
        return v.replace(/\s+/g,' ').trim()
      }
      function amount(k,cash=false){
        const raw=field(k,25).replace(cash?/^(?:USD\s*|\$)\s*/i:/^$/,'');
        assert((cash?/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/:/^(?:\d+|\d{1,3}(?:,\d{3})+)$/).test(raw),loc+k+' 需要非负'+(cash?'美元数值，最多两位小数':'整数'));
        const n=Number(raw.replaceAll(',',''));assert(n<=100000000,loc+'数值超出范围');return cash?Math.round(n*100):n
      }
      const date=parseDate(field(kind==='sales'||map.date==null?'start':'date'),loc);
      let r={at,date},identity;
      if(ads||kind==='stock'||kind==='sales'){
        if(map.currency!=null)assert(['USD','$','US$'].includes(field('currency').toUpperCase()),loc+'本批次只接受 USD');
        if(map.country!=null)assert(['US','USA','UNITED STATES','UNITED STATES OF AMERICA','AMAZON.COM','美国','ATVPDKIKX0DER'].includes(field('country').toUpperCase()),loc+'仅支持美国站');
      }
      if(kind==='sales'||kind==='stock'){
        const sku=field('sku',70),asin=field('asin',30).toUpperCase(),total=sku==='TOTAL'&&kind==='sales';
        assert(total?asin==='-':(/^[A-Z0-9]{10}$/.test(asin)&&sku!=='TOTAL'),loc+'检查 SKU、10 位 ASIN 或 TOTAL 汇总行');
        Object.assign(r,{sku,asin});identity=[sku];
        if(kind==='sales'){
          const end=parseDate(field('end'),loc);
          assert(date<=end&&end<=asOf,loc+'日期范围超出报告截至日');
          Object.assign(r,{end,units:amount('units'),sessions:amount('sessions'),revenue:amount('revenue',true)});
          assert(!data.length||date===data[0].date&&end===data[0].end,loc+'同一份销售表只能有一个报告区间')
        }else{
          const effective=parseDate(field('effective'),loc);
          assert(date<=asOf&&effective<=date,loc+'请检查快照日、成本生效日和报告截至日');
          Object.assign(r,{name:field('name'),pack:field('pack',300),cost:amount('cost',true),fees:amount('fees',true),available:amount('available'),inbound:amount('inbound'),effective})
        }
      }else if(ads){
        const end=map.date!=null?date:parseDate(field('end'),loc);
        assert(date<=end&&end<=asOf,loc+'日期范围超出报告截至日');
        Object.assign(r,{end,campaign:field('campaign'),clicks:amount('clicks'),spend:amount('spend',true),orders:amount('orders'),sales:amount('sales',true)});
        if(kind==='search')Object.assign(r,{group:field('group'),query:field('query',350),targeting:field('targeting',350,true)||'-',match:field('match',80,true)||'-'});
        identity=[date,end,r.campaign,r.group,r.targeting,r.match,r.query];
      }else if(kind==='rivals'){
        Object.assign(r,{code:field('code',70),name:field('name'),price:amount('price',true),feature:field('feature',400),source:field('source',350)});
        assert(r.price>0,loc+'价格须大于零');
        identity=[r.code,date]
      }else{
        Object.assign(r,{code:field('code',70),ref:field('ref',90),stars:amount('stars'),body:field('body',1500)});
        assert(r.stars>=1&&r.stars<=5,loc+'星级应为 1–5');
        identity=[r.code,r.ref]
      }
      const key=JSON.stringify(identity).toLowerCase();
      assert(!seen.has(key),loc+'与第 '+seen.get(key)+' 行维度重复，请检查日期与报表粒度');
      seen.set(key,at);data.push(r)
    }
    if(kind==='sales')assert(data.some(r=>r.sku!=='TOTAL'),'缺少商品明细');
    const dates=data.map(r=>r.date).sort(),end=data.map(r=>r.end||r.date).sort().at(-1);
    if(ads){
      const periods=[...new Set(data.map(r=>r.date+'|'+r.end))].sort();
      assert(!periods.some((r,i)=>i>0&&periods[i-1].slice(-10)>=r.slice(0,10)),'同一文件出现重叠的报告区间，请按同一粒度导出')
    }
    assert(JSON.stringify(data).length<=520000,'展开后的数据超过此版容量，请缩小报告周期');
    return {kind,data,start:dates[0],end,asOf:ads||kind==='sales'||kind==='stock'?asOf:null,mapping:Object.entries(map).map(([key,index])=>[headers[index],key])}
  }
  function sum(rows){
    const s={clicks:0,spend:0,orders:0,sales:0};
    for(const r of rows)for(const k of Object.keys(s))s[k]+=r[k];
    return {...s,acos:s.sales?s.spend/s.sales:null,cvr:s.clicks?s.orders/s.clicks:null}
  }
  function groups(rows,key){
    const buckets=new Map();
    for(const row of rows){
      let id=key(row);if(!buckets.has(id))buckets.set(id,[]);
      buckets.get(id).push(row)
    }
    return buckets
  }
  function intent(term){
    const s=term.trim().toLowerCase();
    if(/^b[a-z0-9]{9}$/.test(s)||/^\d{10}$/.test(s))return '商品定位';
    if(/\b(waterproof|hard shell|shockproof|leather|charger included|with charger)\b|防水|防摔|赠送/.test(s))return '性能或套装';
    if(/\b(laptop sleeve|desk|clips?|ties|wall mount|under desk|suitcase)\b|理线夹|电脑内胆/.test(s))return '其他品类';
    if(/\b(travel|flight|commut\w*|trip)\b|旅行|通勤/.test(s))return '出行场景';
    if(/\b(loops?|compartment\w*|pocket\w*|zip\w*|small|mini|large|compact)\b|夹层|尺寸/.test(s))return '结构或尺寸';
    if(/\b(cables?|cords?|chargers?|wires?)\b|线材|数据线/.test(s))return '收纳用途';
    return '通用或待判断'
  }
  const mature=b=>Date.parse(b.asOf)-Date.parse(b.end)>=7*86400000;
  function analyze(batch,limit=30,minSpend=2000,minClicks=25){
    const all=groups(batch.data,r=>JSON.stringify([r.campaign,r.group,r.query.toLowerCase()]));
    return [...all.values()].map(list=>{
      const first=list[0],tot=sum(list),type=intent(first.query);
      const settled=list.every(r=>Date.parse(batch.asOf)-Date.parse(r.end)>=7*86400000);
      let status='观察',reason='低于当前花费或点击样本门槛，暂不调价。';
      if(!settled){status='待归因';reason='包含未满 7 天的报告日期，等待完整回填。'}
      else if(tot.clicks>=minClicks&&tot.spend>=minSpend&&(!tot.sales||tot.acos>limit/100)){
        status='优先排查';reason=!tot.orders?'高花费且零单，先查搜索意图与商品是否匹配。':'广告销售成本比超过目标或缺少归因销售额，先核实成本与转化。'
      }else if(tot.clicks>=minClicks&&tot.orders>0&&tot.sales&&tot.acos<=limit/100){
        status='候选保留';reason='样本达到点击门槛，且 ACOS 未超过目标。还需核实利润和库存。'
      }
      return {...tot,query:first.query,campaign:first.campaign,group:first.group,type,status,reason,list}
    }).sort((a,b)=>b.spend-a.spend)
  }
  function reconcile(b,c){
    if(!c||!b)return {status:'未对账',notes:b?'需提供同一范围的广告活动汇总。':'需提供同一范围的搜索词明细。',rows:[]};
    if(b.start!==c.start||b.end!==c.end||b.asOf!==c.asOf||b.scope!==c.scope||b.zone!==c.zone||b.demo!==c.demo)
      return {status:'口径不一致',notes:'核对账户代号、报表时区、样本来源、起止日期和报告截至日。暂不计算差额。',rows:[]};
    const a=groups(b.data,r=>r.campaign),z=groups(c.data,r=>r.campaign);
    const rows=[...new Set([...a.keys(),...z.keys()])].sort().map(name=>{
      const part=a.get(name)||[],ctrl=z.get(name)||[];
      const s=sum(part),t=sum(ctrl);
      let diff={};for(const k of ['clicks','orders','spend','sales'])diff[k]=s[k]-t[k];
      const grain=x=>[...new Set(x.map(r=>r.date+'|'+r.end))].sort().join();
      const byDate=rs=>groups(rs,r=>r.date+'|'+r.end);
      const left=byDate(part),right=byDate(ctrl);
      const different=[...left].filter(([date,items])=>{
        const x=sum(items),y=sum(right.get(date)||[]);
        return Object.keys(diff).some(k=>x[k]!==y[k])
      }).map(([date])=>date.replace('|',' 至 '));
      const note=!part.length?'缺明细':!ctrl.length?'缺汇总':grain(part)!==grain(ctrl)?'日期覆盖不同':different.length?'数值有差异':'相符';
      return {name,s,t,diff,note,different}
    });
    return {status:rows.every(r=>r.note==='相符')?'金额与数量相符':'待核对',notes:'差额 = 搜索词明细 − 活动汇总。差异可能来自报表覆盖范围或归因回填，先核查再行动。',rows}
  }
  function rivals(batch){
    const all=groups(batch.data,r=>r.code);
    return [...all.values()].map(list=>{
      list.sort((a,b)=>a.date.localeCompare(b.date));
      const now=list.at(-1),prev=list.at(-2);
      return {now,prev,list,change:prev?(now.price-prev.price)/prev.price:null,
        changed:prev&&prev.feature!==now.feature}
    }).sort((a,b)=>Math.abs(b.change||0)-Math.abs(a.change||0))
  }
  const themes=[
    ['尺寸与适配',/\b(fit\w*|size|small|big|room|short|bulky|large|tight)\b|尺寸|太小|太大|装不下|放不下/i,'补充闭合尺寸和实测适配图'],
    ['拉链与做工',/\b(zip\w*|seam\w*|stitch\w*|broke|brea?k\w*|fray\w*)\b|拉链|做工|开线/i,'抽检拉链和缝线，记录批次'],
    ['包装与配件',/\b(missing|include\w*|included|sold separately|bundle|came with|comes with)\b|赠送|随附|配件|包装/i,'核对清单，在场景图注明道具'],
    ['分区与固定',/\b(loops?|elastic|pockets?|mesh|compartments?|dividers?|straps?)\b|弹力|分区|网袋|隔层/i,'用取放视频展示分区与固定方式'],
    ['防护与材质',/\b(water\w*|protect\w*|padding|fabric|material)\b|防水|材质|防护/i,'核实检测材料，避免无依据承诺']
  ];
  function voices(batch){
    const collect=(title,rows,action)=>({title,rows,action,negative:rows.filter(r=>r.stars<=3).length});
    const list=themes.map(([title,re,action])=>collect(title,batch.data.filter(r=>re.test(r.body)),action));
    list.push(collect('未归类',batch.data.filter(r=>!themes.some(t=>t[1].test(r.body))),'人工阅读原文，完善主题词'));
    return list.filter(r=>r.rows.length).sort((a,b)=>b.negative-a.negative||b.rows.length-a.rows.length)
  }
  function seed(){
    const a=[['Start Date','End Date','Campaign Name','Ad Group Name','Targeting','Match Type','Customer Search Term','Clicks','Spend','7 Day Total Orders (#)','7 Day Total Sales','Currency']];
    const z=[['Start Date','End Date','Campaign Name','Clicks','Spend','7 Day Total Orders (#)','7 Day Total Sales','Currency']];
    const splits=[
      [['travel cable organizer',280,20],['case for cables',145,14],['under desk cable clips',155,0],['tech pouch',200,8]],
      [['mini cable pouch',540,59],['travel cord bag',380,36],['waterproof tech pouch',130,2],['small electronics bag',324,18]],
      [['double compartment tech pouch',260,20],['large organizer for cords',98,6],['laptop sleeve',320,0],['electronics organizer',300,2],['B0DEMO1234',117,0]]
    ];
    const range=O.period(O.demo(),'',14);
    O.catalog.forEach((p,i)=>{
      const head=['2026-11-01','2026-11-14',p.id+' / US'],s=O.aggregate(range.filter(r=>r[1]===p.id));
      const usd=n=>(n/100).toFixed(2);
      z.push([...head,s.clicks,usd(s.spend),s.paid,usd(s.adSales),'USD']);
      const groups=O.targets(range,p.id),left=groups.map(g=>g.spend);
      splits[i].forEach(([term,clicks,orders],j)=>{
        const k=j<2?0:1,last=j===1||j===splits[i].length-1;
        const spend=last?left[k]:Math.round(groups[k].spend*clicks/groups[k].clicks);
        left[k]-=spend;
        a.push([...head,k?'Discovery':'Core',p.terms[k],k?'BROAD':'PHRASE',term,clicks,usd(spend),orders,usd(orders*p.price),'USD'])
      })
    });
    const b=[['Date','Product ID','Product Name','Price USD','Key Feature','Source']];
    for(const [i,name,oldPrice,nowPrice,first,second] of [
      [1,'Cedar Mini',18.99,16.99,'弹力环固定','前置线材口袋，标明空包'],
      [2,'Harbor Duo',31.50,33.50,'双层分区','双层分区，展示可拆隔板'],
      [3,'Fern Lite',24.99,24.99,'轻量旅行收纳','轻量旅行收纳']]){
      b.push(['2026-11-01','R0'+i,name,oldPrice,first,'虚拟竞品演练'],['2026-11-14','R0'+i,name,nowPrice,second,'虚拟竞品演练'])
    }
    const v=[['Date','Product ID','Review ID','Rating','Review Text']];
    [['PB-03',2,'The pocket does not fit my larger adapter.'],['PB-01',2,'I thought a charger was included.'],['PB-02',1,'The zipper broke after a week.'],
     ['PB-01',5,'Elastic loops keep my cords in place.'],['PB-02',3,'尺寸比想象中小，充电头放不下。'],['PB-03',2,'The zipper gets stuck near the seam.'],
     ['PB-02',5,'Fits in a jacket pocket.'],['PB-01',3,'配件是否随附，图片没有说清。'],['PB-03',5,'Two compartments are easy to use.'],
     ['PB-02',4,'Soft fabric, good for daily use.'],['PB-01',2,'Too small for my travel plug.'],['PB-03',4,'I like the color.']
    ].forEach(([code,rating,body],i)=>v.push(['2026-11-'+String(i+1).padStart(2,'0'),code,'EX-'+(i+1),rating,body]));
    const sales=encode([['Start Date','End Date','Seller SKU','ASIN','Units Ordered','Sessions','Ordered Product Sales','Currency'],
      ['2026-11-08','2026-11-14','KIT-S','B0DEMO0001',20,220,400,'USD'],
      ['2026-11-08','2026-11-14','KIT-M','B0DEMO0002',12,135,300,'USD'],
      ['2026-11-08','2026-11-14','KIT-L','B0DEMO0003',4,86,120,'USD'],
      ['2026-11-08','2026-11-14','TOTAL','-',36,441,820,'USD']]);
    const stock=encode([['Date','Seller SKU','ASIN','Product Name','Package Contents','Unit Cost USD','Unit Fees USD','Available','Inbound','Effective Date','Currency'],
      ['2026-11-14','KIT-S','B0DEMO0001','迷你收纳包','空包 × 1',6,4,9,50,'2026-10-01','USD'],
      ['2026-11-14','KIT-M','B0DEMO0002','标准收纳包','空包 × 1',8,5,12,0,'2026-11-11','USD']]);
    return {sales,stock,search:encode(a),control:encode(z),rivals:encode(b),voice:encode(v)}
  }
  const templates=seed(),samples={};
  for(const [kind,csv] of Object.entries(templates))
    samples[kind]={...parse(kind,csv,'2026-11-21'),scope:'DEMO-US',zone:'America/Los_Angeles',demo:true,revision:0};
  function current(state,kind){
    const x=state.study?.[kind];
    if(x)return x;
    if(kind==='stock'&&state.study?.sales||kind==='sales'&&state.study?.stock)return null;
    if(kind==='control'&&state.study?.search||kind==='search'&&state.study?.control)return null;
    return samples[kind]
  }
  function imported(cmd,rev){
    const scope=String(cmd.scope||'').trim();
    assert(/^[a-zA-Z0-9_-]{2,36}$/.test(scope)&&scope!=='DEMO-US','账户代号需为 2–36 位字母、数字、短横线或下划线，不能使用保留演练代号');
    const b=parse(cmd.kind,cmd.csv,cmd.asOf);
    const zone=cmd.zone||'America/Los_Angeles';
    assert(['America/Los_Angeles','America/Denver','America/Chicago','America/New_York','UTC'].includes(zone),'请选择报表时区');
    b.zone=zone;
    if(cmd.extracted){
      assert(typeof cmd.extracted==='string'&&validDay(cmd.extracted.slice(0,10))&&/^20\d\d-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(cmd.extracted)&&cmd.extracted.slice(0,10)>=(b.asOf||b.end),'导出时间应不早于报告截至日或末行日期');
      b.extracted=cmd.extracted
    }
    return {...b,scope,revision:rev,demo:false,fingerprint:/^[a-f0-9]{64}$/.test(cmd.fingerprint)?cmd.fingerprint:null}
  }
  function change(s,actor,cmd){
    assert(actor==='manager','仅主管可以切换调研数据源');
    s.study??={};s.studyPrevious??={};
    const kind=cmd.kind;
    assert(Object.hasOwn(names,kind),'数据类型错误');
    const last=s.study[kind]||null;
    if(cmd.type==='researchImport'){
      const next=imported(cmd,s.rev+1);
      assert(!last||last.scope!==next.scope||last.zone!==next.zone||last.asOf!==next.asOf||JSON.stringify(last.data)!==JSON.stringify(next.data),'当前文件内容与上个批次一致');
      s.studyPrevious[kind]=last;s.study[kind]=next
    }else if(cmd.type==='researchUndo'){
      assert(Object.hasOwn(s.studyPrevious,kind),'没有可回退的调研批次');
      const prev=s.studyPrevious[kind];
      if(prev)s.study[kind]={...prev,revision:s.rev+1};else delete s.study[kind];
      delete s.studyPrevious[kind]
    }else{
      assert(Object.keys(s.study).length||Object.keys(s.studyPrevious).length,'已在演练模式');
      s.study={};s.studyPrevious={}
    }
    const active=s.study[kind];
    return cmd.type==='researchClear'?'已移除调研导入和回退副本，恢复预置演练':names[kind]+' · '+(active?active.scope+' · '+active.data.length+' 条 · '+active.start+' 至 '+active.end:'取消独立批次')
  }
  function shop(sales,stock){
    if(!sales)return {rows:[],status:'待导入销售表'};
    const total=sales.data.find(r=>r.sku==='TOTAL'),items=sales.data.filter(r=>r.sku!=='TOTAL');
    const revenue=items.reduce((n,r)=>n+r.revenue,0),units=items.reduce((n,r)=>n+r.units,0);
    const same=stock&&stock.scope===sales.scope&&stock.zone===sales.zone&&stock.demo===sales.demo;
    const index=new Map(same?stock.data.map(r=>[r.sku,r]):[]);
    const rows=items.map(r=>{
      const m=index.get(r.sku);
      const issue=!stock?'缺商品表':!same?'账户或时区不一致':!m?'缺商品映射':m.asin!==r.asin?'ASIN 不符':
        m.date!==sales.end?'快照非期末':m.effective>r.date?'成本跨期':'可试算';
      const item=m?.asin===r.asin?m:null;
      const duration=(Date.parse(r.end)-Date.parse(r.date))/86400000+1;
      return {...r,item,issue,coverage:item&&item.date===sales.end&&r.units?item.available*duration/r.units:null,
        contribution:issue==='可试算'?r.revenue-r.units*(item.cost+item.fees):null}
    });
    const diff=total?revenue-total.revenue:null;
    return {rows,total,revenue,units,diff,status:!total?'缺独立总数':diff||units!==total.units?'销售差异':'销售额与销量相符'}
  }
  function compareBatch(last,next){
    if(!last)return '首批导入，暂无可比基线。';
    if(['rivals','voice'].includes(next.kind))return '按全量快照替换，请保留所需历史。';
    if(['scope','kind','zone','start','end'].some(k=>last[k]!==next[k]))return '账户、时区或范围变化，不计算环比。';
    const value=b=>b.kind==='sales'?shop(b,null).revenue:b.kind==='stock'?b.data.reduce((s,r)=>s+r.available,0):sum(b.data).spend;
    const old=value(last),now=value(next),name=next.kind==='sales'?'销售额':next.kind==='stock'?'可售库存':'广告花费';
    if(!old)return now?name+'从零增加，请复查。':'两批'+name+'均为零。';
    const delta=(now-old)/old;
    return '同范围'+name+'变化 '+(delta*100).toFixed(1)+'%。'+(Math.abs(delta)>=0.2?'变动达到 20%，请查缺行、补录或归因回填。':'')
  }
  return {compareBatch,shop,names,readCSV,encode,parse,sum,intent,analyze,reconcile,rivals,voices,templates,samples,current,imported,change,mature}
});
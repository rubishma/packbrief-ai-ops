'use strict';
(()=>{
 const byId=id=>document.getElementById(id);
 function toggle(id,attr,apply){
  const buttons=Array.from(byId(id).children);
  const select=b=>{
   buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
   apply(b.dataset[attr],b.textContent)
  };
  buttons.forEach(b=>b.onclick=()=>select(b));
  select(buttons[0])
 }
 const series=Ops.demo();
 const cash=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
 toggle('period','period',period=>{
  const r=Ops.aggregate(Ops.period(series,'',14,period==='now'?0:14));
  byId('figures').innerHTML='<div class="values">'+[['订单量',r.orders+' 单'],['净销售额',cash.format(r.net/100)],['广告费',cash.format(r.spend/100)],['贡献利润',cash.format(r.profit/100)]].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div>'
 });
 toggle('roles','tab',tab=>document.querySelectorAll('.samples article').forEach(a=>{a.hidden=tab!=='all'&&!a.dataset.kind.includes(tab)}));
 toggle('previews','sheet',(sheet,name)=>{
  const path='../portfolio/'+sheet+'.png';
  byId('preview').src=path;byId('preview').alt=name+'，打开查看大图';byId('zoom').href=path
 })
})();
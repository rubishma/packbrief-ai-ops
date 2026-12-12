'use strict';
function estimate(price,ad,reserve,sold){
  const fee=Math.floor((price*15+50)/100);
  const cap=price-fee-685-440-reserve;
  const profit=cap-ad,held=(500-sold)*685;
  return {fee,profit,cap,held,cash:sold*profit-held};
}
if(typeof module!=='undefined')module.exports=estimate;
if(typeof document!=='undefined'){
  const el=id=>document.getElementById(id),money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
  const buttons=[...document.querySelectorAll('.toggles button')];
  const presets=[[2499,400,100],[2096,400,100],[1499,400,100],[2096,700,200]];
  let reserve=100;
  function refresh(){
    const price=+el('price').value,ad=+el('ad').value,sold=+el('sold').value;
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String([price,ad,reserve].every((n,j)=>presets[i][j]===n))));
    el('pout').textContent=money(price);el('aout').textContent=money(ad);el('sout').textContent=sold+' / 500';
    const result=estimate(price,ad,reserve,sold);
    for(const id of ['profit','cap','held','cash']){
      el(id).textContent=id==='cap'&&result.cap<0?'零广告仍亏损':money(result[id]);
      el(id).classList.toggle('loss',result[id]<0);
    }
    el('terms').textContent='情景假设 · 每件到岸 $6.85、履约 $4.40、平台费 15%（'+money(result.fee)+'）、售后预留 '+money(reserve)+'。现金余量按已售贡献扣除未售货款估算，未计仓储、税务和固定费用。';
  }
  buttons.forEach((button,i)=>button.onclick=()=>{[el('price').value,el('ad').value,reserve]=presets[i];refresh()});
  for(const input of document.querySelectorAll('input'))input.oninput=refresh;
  refresh();
}
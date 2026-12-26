'use strict';
// Pure rules shared by the browser and the regression tests.
const Shift = (() => {
 const initial = () => ({updates:{},logs:[],jobs:{}});
 const status=(o,time)=>o.waybill===null?(o.due<time?'催仓':'暂缓'):o.waybill.trim()?'正常':'补号';
 function rows(sample,state){
  return sample.orders.map(o=>{
   const upd=state.updates[o.id]||{};
   const waybill=upd.waybill||o.waybill;
   const current=status({...o,waybill},sample.asOf);
   return {...o,...upd,waybill,current,original:status(o,sample.asOf)}
  })
 }
 function change(sample,state,id,action,value){
  const order=rows(sample,state).find(o=>o.id===id);
  const note=String(value).trim();
  if(!order||!['催仓','补号'].includes(order.current))throw Error('该单当前无需操作');
  if(action==='记录'){
   if(!note||note.length>120)throw Error('请填写 1 至 120 字跟进记录');
   if(order.note===note)throw Error('已保存这条记录');
   state.updates[id]={note};
  }else if(action==='补录'){
   if(!/^[A-Za-z0-9][A-Za-z0-9-]{5,29}$/.test(note))throw Error('演练运单号限 6 至 30 位字母、数字或短横线');
   if(rows(sample,state).some(r=>r.waybill?.toUpperCase()===note.toUpperCase()))throw Error('该运单号已关联其他订单，请核实');
   state.updates[id]={note:order.note||'',waybill:note};
  }else throw Error('未知操作');
  state.logs.push([id,action,note]);
 }
 const jobs=[
  ['采购','PB-02 迷你款可能断货','库存 24 件，日均 15 单，常规交期 12 天。核实 15 件在途的到货日，再对比调拨与加急成本。','goods','查看补货测算','建议补 201 件，已提交询价，待确认到货时间。'],
  ['广告','PB-03 搜索词花费异常','laptop sleeve 花费 $210.28，320 次点击没有归因订单。核实 7 天归因窗口及同组流量，再提交精确否定建议。','research','核对原始查询','已核实搜索词和包装尺寸，待主管复核。'],
  ['商品','PB-01 上架前检查','核对标题、五点、图片和短片，确认用途与包装范围一致。未经实测的防水和兼容性承诺应退回。','studio','查看送审包','已核对空包主图、配件声明及英文文案。'],
  ['客服','买家问是否附送充电器','对照单件包装清单拟英文回复。若买家报告实物缺件，先核实款式和订单，转交售后处理。','impact','查看售后复盘','Thanks for asking! Your order includes one olive pouch. The cables and charger shown in the photos are for illustration only and are not included.'],
  ['活动','新品促销前测算','原价 $24.99，品牌促销参考价 $20.96。先试算广告与库存占款，核实打样成本和利润空间再报批。','showcase/index.html#margin','调整售价与广告费','暂缓 500 件首单，先打样询价并检查拉链。']
 ];
 function update(state,index,phase,owner,due,note){
  if(!jobs[index]||!['待处理','处理中','待复核','已完成'].includes(phase))throw Error('状态无效');
  if(!owner.trim()||!/^20\d\d-\d\d-\d\d$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due)throw Error('请填写岗位和正确的截止日期');
  if(phase!=='待处理'&&!note.trim())throw Error('请记录处理动作或结果，再更新进度');
  const record={phase,owner:owner.trim(),due,note:note.trim()};
  if(JSON.stringify(record)===JSON.stringify(state.jobs[index]))throw Error('已经保存，无需重复提交');
  state.jobs[index]=record;state.logs.push([jobs[index][0],phase,owner+' / '+due+' / '+record.note])
 }
 function job(state,index){return state.jobs[index]||{owner:jobs[index][0],phase:'待处理',due:'2026-12-12',note:''}}
 function report(sample,state){
  const data=rows(sample,state);
  const need=data.filter(r=>r.current!=='正常');
  const lines=['PackBrief   模拟交班记录','发货核对时点（北京时间） '+sample.asOf,
  '订单 '+data.length+' 笔   '+['正常','催仓','补号','暂缓'].map(t=>t+' '+data.filter(r=>r.current===t).length).join('   '),'','订单待办',...need.map(r=>[r.id,r.current,r.due,r.note||(r.current==='暂缓'?'截止后复查':'待联系')].join('   ')),
  '','运营交接（独立演练任务）',...jobs.map((j,i)=>{let t=job(state,i);return [j[1],t.owner,t.due,t.phase,t.note||j[2]].join('   ')}),
  '','变更记录',...state.logs.map((r,i)=>(i+1)+'. '+r.join('   '))];
  return lines.join('\r\n')
 }
 return {initial,rows,change,jobs,update,job,report}
})();
if(typeof module==='object')module.exports=Shift;

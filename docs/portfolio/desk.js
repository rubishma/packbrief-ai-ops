'use strict';
const $=id=>document.getElementById(id),key='packbrief:shift:20261212';
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let state=Shift.initial(),mode='orders';
try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.updates&&saved?.jobs&&Array.isArray(saved.logs))state=saved}catch{}
const rows=()=>Shift.rows(dispatchSample,state);
function draw(){
 const data=rows();
 $('metrics').innerHTML=[['订单总数',data.length],...['催仓','补号','暂缓','正常'].map(k=>[k,data.filter(r=>r.current===k).length])].map(([k,n])=>'<div>'+k+'<strong>'+n+'</strong></div>').join('');
 for(const b of $('modes').children){
  b.setAttribute('aria-pressed',String(mode===b.dataset.mode));
  $(b.dataset.mode).hidden=mode!==b.dataset.mode
 }
 const filter=$('filter').value;
 const visible=data.filter(r=>r.id.includes($('q').value.trim().toUpperCase())&&(filter==='全部'||r.current===filter||filter==='待跟进'&&['催仓','补号'].includes(r.current)));
 $('list').innerHTML=visible.map(r=>`<div class="line"><div><b>${r.id}</b><span>截止 ${r.due.slice(11)}</span></div><div><strong class="badge">${r.current}</strong><span>${esc(r.waybill??'无出库记录')||'未回传运单号'}</span></div><div class="remark">${esc(r.note)|| (r.current==='正常'?'已核对':r.current==='暂缓'?'截止后复查':'待联系')}</div><div class="actions">${['催仓','补号'].includes(r.current)?'<button data-id="'+r.id+'" data-kind="记录">记进度</button><button data-id="'+r.id+'" data-kind="补录" class="primary">补录运单</button>':''}</div></div>`).join('')||'<p>当前条件下没有订单。</p>';
 $('queue').innerHTML=Shift.jobs.map((j,i)=>{
 const t=Shift.job(state,i);
 return `<article class="sheet"><div class="heading"><h3>${j[1]}</h3><strong class="badge">${esc(t.phase)}</strong></div><p>${j[2]}</p><div class="remark">${esc(t.owner)}　/　${esc(t.due)} ${t.phase!=='已完成'&&t.due<'2026-12-12'?'已逾期':''}　 ${esc(t.note)}</div><div class="actions"><button data-job="${i}">更新任务</button><a href="../${j[3].includes('/')?j[3]:'index.html#'+j[3]}">${j[4]} ↗</a></div></article>`
 }).join('');
 $('brief').textContent=Shift.report(dispatchSample,state);
}
function persist(message){
 try{localStorage.setItem(key,JSON.stringify(state));$('notice').textContent=message}
 catch{$('notice').textContent=message+' 浏览器未能保存，请在关闭前导出。'}
 draw()
}
function openEdit(title,content,action,button){
 $('subject').textContent=title;$('fields').innerHTML=content;$('error').textContent='';$('save').textContent=button;
 $('editor').onsubmit=e=>{e.preventDefault();try{action();$('modal').close()}catch(error){$('error').textContent=error.message}};
 $('modal').showModal()
}
$('close').onclick=()=>$('modal').close();
$('filter').onchange=$('q').oninput=draw;
$('modes').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;$('notice').textContent='';draw()}};
$('list').onclick=e=>{
 const {id,kind}=e.target.dataset;if(!id)return;
 const rec=rows().find(o=>o.id===id),isTrack=kind==='补录';
 openEdit(id+'　'+(isTrack?'补录运单':'跟进记录'),isTrack?
 '<p>模拟仓库已确认出库。填写回传单号后重新核对，原始记录保留在交班日志中。</p><label>演练运单号<input id="entry" required maxlength="30" value="SF826'+id.slice(-3)+'"></label>':
 '<label>沟通结果与下次跟进时间<textarea id="entry" maxlength="120" required placeholder="例如，已请仓库核查漏扫，14 点复查。">'+esc(rec.note)+'</textarea></label>',
 ()=>{Shift.change(dispatchSample,state,id,kind,$('entry').value);persist(isTrack?id+' 已核对，移入正常订单。':id+' 已保存跟进记录，仍待回执。')},isTrack?'确认回传并复核':'保存跟进')
};
$('queue').onclick=e=>{
 if(e.target.dataset.job===undefined)return;
 const i=Number(e.target.dataset.job),t=Shift.job(state,i),j=Shift.jobs[i];
 openEdit(j[1],`<label>跟进岗位<input required maxlength="24" id="owner" value="${esc(t.owner)}"></label><label>截止日<input type="date" id="due" required value="${esc(t.due)}"></label><label>状态<select id="phase">${['待处理','处理中','待复核','已完成'].map(x=>'<option '+(t.phase===x?'selected':'')+'>'+x+'</option>').join('')}</select></label><label>处理记录或回执<textarea maxlength="500" id="note">${esc(t.note)}</textarea></label><p>参考写法　${j[5]}</p>`,
 ()=>{Shift.update(state,i,$('phase').value,$('owner').value,$('due').value,$('note').value);persist(j[0]+'任务已更新。')},'保存交接')
};
$('reset').onclick=()=>openEdit('恢复初始样本','<p>将清空本浏览器内本次值班演练的记录。需要保留时请先导出。</p>',()=>{
 state=Shift.initial();$('q').value='';$('filter').value='待跟进';mode='orders';persist('已恢复初始样本。')
},'确定重置');
$('download').onclick=()=>{
 const a=document.createElement('a');a.download='PackBrief-交班记录.txt';
 a.href=URL.createObjectURL(new Blob(['\uFEFF',Shift.report(dispatchSample,state)],{type:'text/plain;charset=utf-8'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
};
draw();

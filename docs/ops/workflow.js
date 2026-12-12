// 权限和状态迁移在服务端重新校验，不信任浏览器传入的作者或审批结果。
(function (root, build){
  if(typeof module==='object')module.exports=build(require('./domain.js'),require('./insights.js'),require('./studio.js'),require('./impact.js'));
  else root.Flow=build(root.Ops,root.Research,root.Studio,root.Impact);
})(globalThis,function(O,R,S,I){
  'use strict';
  const {assert}=O;
  const statuses={open:'待处理',active:'处理中',review:'待审批',done:'已通过',returned:'已退回'};
  const kinds={stock:'库存',ads:'投放',copy:'文案',profit:'利润',other:'其他'};
  const commands={...I.commands,...S.commands,researchImport:'导入调研报表',researchUndo:'回退调研批次',researchClear:'恢复调研样例',inventory:'更新库存参数',propose:'文案送审',create:'新建任务',start:'开始处理',submit:'提交审核',approve:'审核通过',reject:'退回修改',import:'导入经营日报',rollback:'回退数据批次'};
  function clean(value,max=500){
    assert(typeof value==='string' && value.trim().length>0 && value.length<=max,'内容不能为空或超过 '+max+' 个字符');
    return value.trim()
  }
  function init(){
    return {rev:0,inventory:{},data:O.demo(),batch:'预置演练',previous:null,
      tasks:[
        {id:1,sku:'PB-01',kind:'copy',title:'核对“仅售空包”的标题与包装声明',owner:'内容运营',due:'2026-11-18',priority:'P1',brief:'移除配件另售的暗示，英文标题只保留有证据的商品结构。',key:'',status:'review',by:'operator',evidence:O.item('PB-01').title,note:'',source:'预置演练',submittedBy:'operator'},
        {id:2,sku:'PB-03',kind:'ads',title:'复核双层款的搜索词',owner:'投放运营',due:'2026-11-17',priority:'P1',brief:'查看泛词广告直接贡献，先排查低意图流量。',key:'',status:'active',by:'operator',evidence:'',note:'',source:'预置演练'}
      ],events:[]}
  }
  function studySource(s){
    const b=R.current(s,'search'),c=R.current(s,'control');
    return b?'搜索词 '+b.scope+' v'+b.revision+' / 汇总 '+(c?c.scope+' v'+c.revision:'未提供'):'搜索词缺失'
  }
  function apply(state,actor,cmd,at=new Date().toISOString()){
    assert(['manager','operator'].includes(actor),'访客没有写入权限');
    assert(cmd && Number.isInteger(cmd.rev)&&cmd.rev===state.rev,'版本冲突，请刷新后重新操作');
    assert(Object.hasOwn(commands,cmd.type),'未知操作');
    const s=structuredClone(state);
    let t=null, detail='',before='',after='';
    if(Object.hasOwn(I.commands,cmd.type)){
      detail=I.update(s,actor,cmd,at)
    }else if(Object.hasOwn(S.commands,cmd.type)){
      if(cmd.type==='studioCheck'&&cmd.result==='符合预期'){
        const {r,info,record}=I.batch(s,'R'+cmd.id),last=record.reviews?.at(-1);
        assert(r.visible&&info&&!info.blocks.length&&!info.risks.length&&info.delta<=0,'请先核验页面、补齐窗口并排除干扰，咨询率升高时不可判定符合预期');
        assert(last?.decision?.action==='通过'&&last.batch===record.rev&&last.plan==='保留当前版','请先完成当前批次的复盘审批')
      }
      before=S.phase(S.get(s));detail=S.change(s,actor,cmd,at);after=S.phase(S.get(s))
    }else if(cmd.type.startsWith('research')){
      detail=R.change(s,actor,cmd)
    }else if(cmd.type==='inventory'){
      assert(actor==='manager','仅主管可更新库存参数');
      const p=O.item(cmd.sku);assert(p,'商品不存在');
      const values={};
      for(const k of ['stock','inbound','lead','buffer']){
        const v=cmd[k];
        assert(Number.isInteger(v)&&v>=0&&v<=(['lead','buffer'].includes(k)?365:999999),'数量或天数无效');
        values[k]=v
      }
      s.inventory??={};
      const prior=s.inventory[p.id]||p;
      const format=x=>[x.stock,x.inbound,x.lead,x.buffer].join(' / ');
      before=format(prior);after=format(values);assert(before!==after,'库存参数未变更');
      detail=p.id+' 现货 / 在途 / 交期 / 安全天数，从 '+before+' 改为 '+after+'。'+clean(cmd.reason,200);
      s.inventory[p.id]={...values,rev:s.rev+1}
    }else if(cmd.type==='import'||cmd.type==='rollback'){
      assert(actor==='manager','仅主管可切换数据批次');
      const old={data:s.data,batch:s.batch};
      before=s.batch;
      if(cmd.type==='import'){
        const data=O.parseCSV(cmd.csv);
        assert(O.csv(data)!==O.csv(s.data),'该批次与当前数据完全一致，无需重复导入');
        s.data=data;s.batch='导入 #'+(s.rev+1)+' · '+clean(cmd.name,90);
      }else{
        assert(s.previous,'没有可以回退的批次');
        s.data=s.previous.data;s.batch=s.previous.batch
      }
      s.previous=old;
      after=s.batch;detail=s.data.length+' 条记录 · '+s.data[0][0]+' 至 '+s.data.at(-1)[0]
    }else if(cmd.type==='propose'){
      assert(actor==='operator' && cmd.confirmed===true,'运营需核实商品事实后送审');
      const p=O.item(cmd.sku);assert(p,'无效的商品');
      detail=clean(cmd.text,120);
      const flags=O.checks(p.id,detail);assert(!flags.length,flags.join('，'));
      assert(!s.tasks.some(x=>x.kind==='copy'&&x.status==='review'&&x.sku===p.id&&x.evidence===detail),'此版本已在待审队列中');
      t={id:s.tasks.length+1,kind:'copy',sku:p.id,owner:'内容运营',due:O.iso(Date.parse(at)+2*86400000),title:p.name+' · 英文标题复核',priority:'P1',
        brief:'运营已勾选事实核对，主管需复核颜色、结构与售卖范围。',key:'',status:'review',by:actor,evidence:detail,note:'',source:s.batch,submittedBy:actor,submitBatch:s.batch};
      s.tasks.unshift(t);after='review'
    }else if(cmd.type==='create'){
      const study=cmd.sku==='调研';
      if(study)assert(cmd.kind==='ads'&&R.current(s,'search'),'需要有效搜索词批次');
      assert((study||O.item(cmd.sku))&&Object.hasOwn(kinds,cmd.kind)&&['P0','P1','P2'].includes(cmd.priority),'商品或任务类型不正确');
      assert(O.validDay(cmd.due),'请设置有效截止日期');
      const key=cmd.key?clean(cmd.key,120):'';
      assert(!key||!s.tasks.some(r=>r.key===key&&r.status!=='done'),'该预警已有未完成的任务');
      t={id:s.tasks.length+1,kind:cmd.kind,sku:cmd.sku,owner:clean(cmd.owner,40),due:cmd.due,title:clean(cmd.title,100),priority:cmd.priority,
        brief:clean(cmd.brief,1200),key,status:'open',by:actor,evidence:'',note:'',source:study?studySource(s):s.batch};
      s.tasks.unshift(t);after=t.status;detail=t.title
    }else{
      t=s.tasks.find(t=>t.id===cmd.id);assert(t,'任务不存在');
      before=t.status;
      switch(cmd.type){
        case 'start':
          assert(['open','returned'].includes(t.status),'任务无法开始');t.status='active';detail='跟进人 · '+t.owner;break;
        case 'submit':
          assert(actor==='operator','请由运营提交处理结果');
          assert(t.status==='active','需先开始处理');detail=clean(cmd.text,1200);
          if(t.kind==='copy'){
            const errors=O.checks(t.sku,detail);
            assert(!errors.length,errors.join('，'))
          }
          t.evidence=detail;t.submittedBy=actor;t.submitBatch=t.sku==='调研'?studySource(s):s.batch;t.stockRevision=s.inventory?.[t.sku]?.rev||0;t.status='review';break;
        case 'approve':
        case 'reject':
          assert(actor==='manager'&&t.submittedBy!==actor,'仅允许另一位主管审核运营提交的结果');
          assert(t.status==='review','该任务不在待审批状态');
          if(cmd.type==='approve'&&t.sku==='调研'){
            assert(R.current(s,'search')&&t.submitBatch===studySource(s),'调研批次已变化，请退回后重新核对')
          }else if(cmd.type==='approve'&&t.kind!=='copy')assert(t.submitBatch===s.batch,'日报批次已变化，请退回后重新核对数据');
          if(cmd.type==='approve'&&t.kind==='stock')assert(t.stockRevision===(s.inventory?.[t.sku]?.rev||0),'库存已变化，请退回后重新测算');
          detail=clean(cmd.text);t.note=detail;t.status=cmd.type==='approve'?'done':'returned';break
      }
      after=t.status
    }
    s.rev++;
    const event={rev:s.rev,at,actor,type:cmd.type,id:t?.id||0,detail,before,after};
    s.events.unshift(event);
    // 客户端只需最近 300 条，服务端完整事件表单独保留。
    s.events=s.events.slice(0,300);
    return s
  }
  return {init,apply,kinds,statuses,commands}
});
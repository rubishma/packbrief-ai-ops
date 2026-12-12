const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../docs/ops/studio'),F=require('../docs/ops/workflow');
const initial=()=>F.init();
const act=(s,type,props={},role='operator',at='2026-12-12T09:00:00Z')=>F.apply(s,role,{rev:s.rev,type,...props},at);
const save=(s,data=S.sample(1),variant='variant')=>act(s,'studioSave',{data,variant,origin:'人工修订',note:'检查'});
const submit=s=>act(s,'studioSubmit',{checked:S.selected(S.get(s).draft.variant)});
const review=(s,decision='approved',extra={})=>act(s,'studioReview',{decision,id:s.studio.versions.length,note:'核查依据',checked:S.fields.concat(S.latest(s.studio).files),target:'b2',...extra},'manager');
const fact=(s,valid,key='F5')=>act(s,'studioFact',{key,date:'2026-12-12',source:'包装卡修订',owner:'核查员',valid,note:'重新确认包装'},'manager');
test('PB-01 两稿各十项，事实和所选场景可追溯',()=>{
 for(const n of [0,1]){
  const w=submit(save(initial(),S.sample(n),n?'variant':'use')).studio,v=S.latest(w);
  assert.equal(Object.keys(v.data).length,10);
  assert.deepEqual(v.refs.pack,['F5']);assert.equal(v.files[2],n?'variant':'use');
  assert.ok(S.affected(w,'F5').includes('15 秒短片'));
  assert.deepEqual(S.parseOutput(JSON.stringify(v.data)),v.data)
 }
 assert.throws(()=>S.parseOutput('{"title":"partial"}'))
});
test('防水、材质、跨款、数量、赠品、适配与外尺寸反例无法送审',()=>{
 for(const text of ['Waterproof','Water-resistant','Nylon','PB-02','Thule','Six elastic loops','Includes a charger','With free cables','Fits an iPad','Interior dimensions 20 x 12 x 5 cm','Pack of 2','Ocean Blue','Magnetic']) {
  const d=S.sample();d.detail+=' '+text;
  const s=save(initial(),d);
  assert.ok(S.issues(d,s.studio.facts).length,text);
  assert.throws(()=>submit(s),undefined,text);
  assert.equal(s.studio.versions.length,0)
 }
});
test('无效字段与无效素材不落库',()=>{
 for(const key of S.fields)assert.throws(()=>save(initial(),{...S.sample(),[key]:''}));
 assert.throws(()=>save(initial(),S.sample(),'fake'));
 assert.throws(()=>act(initial(),'studioSubmit',{checked:['main']}));
 assert.throws(()=>act(initial(),'studioSave',{},'viewer'));
 assert.throws(()=>act(initial(),'studioSave',{},'manager'))
});
test('运营与主管分权，送审快照锁定，核准需逐项确认',()=>{
 const s=submit(initial());
 assert.throws(()=>submit(s));assert.throws(()=>save(s));
 assert.throws(()=>act(s,'studioReview',{id:1,decision:'approved'}));
 assert.throws(()=>review(s,'approved',{id:2}));
 assert.throws(()=>review(s,'approved',{checked:['title']}));
 assert.throws(()=>review(s,'returned',{target:'missing'}));
 const a=review(s);assert.equal(S.pack(a.studio,1).valid,true);
 assert.equal(S.pack(s.studio,1).valid,false);assert.throws(()=>review(a));
 assert.equal(S.pack(save(a).studio,1).valid,false)
});
test('退回重提、旧稿复用不会覆盖审核历史',()=>{
 const r=review(submit(initial()),'returned'),a=review(submit(save(r)));
 assert.equal(a.studio.versions.length,2);
 const snap=structuredClone(a.studio.versions);
 const b=act(a,'studioRestore',{id:1,note:'复用首版'});
 assert.deepEqual(b.studio.versions,snap);assert.deepEqual(b.studio.draft.data,S.sample());
 assert.equal(S.phase(b.studio),'draft');assert.equal(S.pack(b.studio,2).valid,false)
});
test('证据暂停与核准修订使在审稿和旧核准包失效，证据恢复需重审',()=>{
 const s=submit(initial()),a=review(s);
 assert.throws(()=>review(fact(s,true)));
 const hold=fact(a,false);assert.equal(S.phase(hold.studio),'stale');
 assert.equal(S.pack(hold.studio,1).valid,false);assert.throws(()=>submit(hold));
 const ok=review(submit(fact(hold,true)));
 assert.equal(S.pack(ok.studio,2).valid,true);
 assert.equal(ok.studio.versions[0].facts.F5.rev,1);
 assert.equal(ok.studio.versions[1].facts.F5.rev,3)
});
test('模拟回执独立于审批，检查复查日期和返工状态',()=>{
 const s=submit(initial()),receipt={id:1,due:'2026-12-14',ref:'SIM-01',note:'手工模拟'};
 assert.throws(()=>act(s,'studioReceipt',receipt));
 const a=act(review(s),'studioReceipt',receipt),c={id:1,note:'图片需更新',result:'需返工'};
 assert.throws(()=>act(a,'studioCheck',c,'manager'));
 assert.throws(()=>save(a));
 const b=act(a,'studioCheck',c,'manager','2026-12-14T11:00:00Z');
 assert.equal(S.phase(b.studio),'closed');assert.equal(S.pack(b.studio,1).valid,false)
});
test('十组盲评去重，质量未通过不能选优，无计时不记为节省',()=>{
 const score={i:0,pick:1,pass:[false,true],note:'核对',ms:[0,1200]};
 assert.throws(()=>act(initial(),'studioScore',{...score,pick:0}));
 let s=act(initial(),'studioScore',score);
 assert.throws(()=>act(s,'studioScore',score));
 for(let i=1;i<10;i++)s=act(s,'studioScore',{...score,i});
 const m=S.summarize(s.studio.scores);
 assert.equal(m[0].median,null);assert.equal(m[1].median,1200);assert.equal(m[1].wins,10)
});
test('清单指纹与仓库实际素材一致',()=>{
 const fs=require('node:fs'),crypto=require('node:crypto');
 for(const [key,v] of Object.entries(S.assets)){
  const hash=crypto.createHash('sha256').update(fs.readFileSync(__dirname+'/../docs/assets/'+v[1])).digest('hex');
  assert.equal(S.fingerprints[key],hash)
 }
});test('提交后修改事实内容或素材指纹，旧核准版本失效且证据快照保留',()=>{
 const w=review(submit(initial())).studio;
 const hash=structuredClone(w);hash.versions[0].hashes.main='changed';
 assert.equal(S.phase(hash),'stale');assert.equal(S.pack(hash,1).valid,false);
 w.versions[0].evidence.F5[1]='旧包装定义';
 const pack=S.pack(w,1);
 assert.equal(pack.valid,false);assert.equal(pack.facts.F5[1],'旧包装定义')
});
test('外部文案严格解析并记录工具和本次修改窗口，不接受伪造耗时',()=>{
 const json=JSON.stringify(S.sample());
 assert.deepEqual(S.parseOutput('```json\n'+json+'\n```'),S.sample());
 assert.throws(()=>S.parseOutput(JSON.stringify({...S.sample(),title:null})));
 const cmd={data:S.sample(),origin:'外部 AI 草稿',variant:'use',note:'测试',metrics:{tool:'fixture',editMs:3500}};
 const a=submit(act(initial(),'studioSave',cmd));
 assert.deepEqual(a.studio.versions[0].metrics,cmd.metrics);
 assert.throws(()=>act(initial(),'studioSave',{...cmd,metrics:{editMs:-1}}))
});
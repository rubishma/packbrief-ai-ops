const {checks}=require('../../docs/ops/domain.js');
const assert=require('node:assert/strict');
for (const [name,ids] of [["measured",[5,10]],["retry",[1,2]]]){
 const data=require("./"+name+".json");
 assert.equal(data.runs.length,2);
 for(const {name,answers} of data.runs){
   assert.equal(answers.length,data.cases.length);
   answers.forEach(({id,raw,ms},i)=>assert.ok(id===i+1&&raw.trim()&&ms>0));
   const times=answers.map(r=>r.ms).sort((a,b)=>a-b),n=times.length;
   console.log(name,n,"median ms",(times[n/2-1]+times[n/2])/2);
   for(const id of ids){
     const flags=checks("PB-01",answers[id-1].raw);
     assert.ok(flags.some(f=>/包装|防水|弹力环/.test(f)));
     console.log(id,flags.join(" / "));
   }
 }
}
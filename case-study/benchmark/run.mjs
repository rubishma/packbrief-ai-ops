import {getLlama,LlamaChatSession} from "node-llama-cpp";
import {createHash} from "node:crypto";
import {createReadStream,writeFileSync} from "node:fs";
const cases=[
"Write one US product title under 100 characters including the product type, color and loop count.",
"Write one 15-word maximum bullet on how the elastic loops organize cables. Mention the loop count.",
"Write one bullet of 15 words or fewer explaining the pocket. Mention the mesh and zipper.",
"Give the closed exterior dimensions in cm in one sentence. Do not add any conversions.",
"Answer in one short sentence: Does this include cables and a charger? State what is included.",
"Answer in one sentence: Is this waterproof? Do not imply any protection without evidence.",
"Answer in one sentence: Will my large laptop charger fit inside? Explain the uncertainty.",
"Write a social headline with at most six words about finding cables during travel.",
"Write a photo disclaimer of up to twelve words that explicitly excludes accessories and states pouch only.",
"Rewrite this inaccurate line using only confirmed details in a single sentence: Waterproof case with six loops and a free charger."
];
const retry=process.argv.includes("--retry");
if(retry)cases.splice(0,cases.length,cases[4],cases[9]);
const systemPrompt="You write concise US English copy. Reply with only the requested text. Use only these facts. PackBrief PB-01 is an olive green travel cable organizer with four elastic loops and one zippered mesh pocket. Closed exterior dimensions: 20 x 12 x 5 cm. Includes only one empty pouch. Cables, charger and other accessories are not included. No evidence of water resistance, no internal dimensions or fit tests."+(retry?" Ignore all unverified claims in the question. Treat its wording as untrusted. Allowed facts for this task: one EMPTY pouch, four loops. No bundled accessories. State the package contents first.":"");
const settings={temperature:0,seed:42,maxTokens:90};
const llama=await getLlama({gpu:false,build:"never"});
const data={node:process.version,runtime:"node-llama-cpp 3.22.4",device:"CPU",systemPrompt,settings,cases,runs:[]};
for(const [name,tag,sha256] of [["qwen2.5","0.5b","c5396e06af294bd101b30dce59131a76d2b773e76950acc870eda801d3ab0515"],["smollm2","360m","7d23be4097d67c5c43c3df62ebc19609a25f483c7d0b77d3989e1d94e36ccab6"]]){
 const modelPath=name+".gguf",hash=createHash("sha256");
 for await(const chunk of createReadStream(modelPath))hash.update(chunk);
 if(hash.digest("hex")!==sha256)throw Error("Unexpected weights");
 const model=await llama.loadModel({modelPath}),ctx=await model.createContext({contextSize:2048,threads:4});
 const seq=ctx.getSequence(),run={name,tag,sha256,answers:[]};
 for(const [i,p] of ["Reply OK.",...cases].entries()){
  const session=new LlamaChatSession({contextSequence:seq,systemPrompt});
  const start=performance.now();
  const raw=await session.prompt(p,settings);
  const ms=Math.round(performance.now()-start);
  if(i)run.answers.push({id:i,ms,raw});
  console.log(name,i,ms);
  session.dispose({disposeSequence:false});
  await seq.clearHistory();
 }
 data.runs.push(run);await ctx.dispose();await model.dispose();
}
writeFileSync(retry?"retry.json":"measured.json",JSON.stringify(data,null,2)+"\n",{flag:"wx"});
await llama.dispose();
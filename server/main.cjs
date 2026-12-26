'use strict';
// 仅在 IPv4 loopback 启动。无第三方运行依赖。
const http=require('node:http'), fs=require('node:fs'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {randomBytes,scryptSync,timingSafeEqual}=require('node:crypto');
const O=require('../docs/ops/domain.js'),Flow=require('../docs/ops/workflow.js');
const Impact=require('../docs/ops/impact.js');
const Studio=require('../docs/ops/studio.js');
const web=path.resolve(__dirname,'../docs');
const mime={'.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','.pdf':'application/pdf','.webp':'image/webp','.jpg':'image/jpeg','.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.mp4':'video/mp4','.csv':'text/csv'};
const token=()=>randomBytes(24).toString('hex');
function createApp({filename=':memory:',credentials,model='',generate=localGenerate}){
  const db=new DatabaseSync(filename),sessions=new Map(),users=new Map(),attempts=new Map();
  for(const role of Object.keys(O.roles)){
    const password=credentials[role],salt=randomBytes(16);
    if(!password||password.length<12)throw Error('演练密码至少 12 位');
    users.set(role,{salt,digest:scryptSync(password,salt,32)})
  }
  if(new Set(Object.values(credentials)).size!==3)throw Error('三个角色需使用不同密码');
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK (id = 1), body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS events (revision INTEGER PRIMARY KEY, body TEXT NOT NULL)');
  db.prepare('INSERT OR IGNORE INTO workspace VALUES (1,?)').run(JSON.stringify(Flow.init()));
  const load=()=>JSON.parse(db.prepare('SELECT body FROM workspace WHERE id=1').get().body);
  function commit(role,cmd){
    db.exec('BEGIN IMMEDIATE');
    try{
      const next=Flow.apply(load(),role,cmd);
      db.prepare('UPDATE workspace SET body=? WHERE id=1').run(JSON.stringify(next));
      db.prepare('INSERT INTO events VALUES (?,?)').run(next.rev,JSON.stringify(next.events[0]));
      db.exec('COMMIT');return next
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  const app=http.createServer(async (req,res)=>{
    const base='127.0.0.1:'+app.address().port;
    function send(code,obj){
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify(obj))
    }
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
    try{
      if(req.headers.host!==base||(req.headers.origin&&req.headers.origin!=='http://'+base))return send(403,{error:'仅允许本机同源请求'});
      const url=new URL(req.url,'http://'+base).pathname;
      if(!url.startsWith('/api/')){
        if(req.method!=='GET'&&req.method!=='HEAD')return send(405,{error:'只读资源'});
        const file=path.resolve(web,'.'+(url==='/'?'/index.html':decodeURIComponent(url)));
        const type=mime[path.extname(file)];
        if(!file.startsWith(web+path.sep)||!type||!fs.existsSync(file)||!fs.statSync(file).isFile())return send(404,{error:'资源不存在'});
        res.setHeader('Content-Type',type);res.setHeader('Cache-Control','no-store');
        if(type==='text/html')return res.end(fs.readFileSync(file,'utf8').replace('data-engine="static"','data-engine="service"'));
        const size=fs.statSync(file).size,range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
        const start=range?+range[1]:0,end=range?.[2]?Math.min(+range[2],size-1):size-1;
        if(start>end)return send(416,{error:'区间无效'});
        if(range){res.statusCode=206;res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)}
        res.setHeader('Accept-Ranges','bytes');res.setHeader('Content-Length',end-start+1);
        if(req.method==='HEAD')return res.end();
        return fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
      }
      let body={};
      if(req.method==='POST'){
        if(req.headers.origin!=='http://'+base||req.headers['content-type']!=='application/json')return send(403,{error:'请求来源或格式不符'});
        let chunks=[],size=0;
        for await(const chunk of req){size+=chunk.length;if(size>(url==='/api/commands'?2500000:160000))return send(413,{error:'请求体过大'});chunks.push(chunk)}
        try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return send(400,{error:'无效 JSON'})}
        if(size>160000&&!['researchImport','impactImport','impactTools'].includes(body?.type))return send(413,{error:'请求体过大'});
        if(!body||typeof body!=='object')return send(400,{error:'请求格式错误'})
      }
      const sessionId=/(?:^|;\s*)pb=([a-f0-9]{48})/.exec(req.headers.cookie||'')?.[1];
      const now=Date.now();
      for(const [id,s] of sessions)if(s.until<=now)sessions.delete(id);
      if(url==='/api/login'&&req.method==='POST'){
        const u=users.get(body.role);
        if(!u)return send(401,{error:'角色或密码不匹配'});
        const failed=(attempts.get(body.role)||[]).filter(t=>now-t<60000);
        if(failed.length>=6)return send(429,{error:'请稍后再试'});
        if(typeof body.password!=='string'||body.password.length>200||!timingSafeEqual(u.digest,scryptSync(body.password,u.salt,32))){
          attempts.set(body.role,[...failed,now]);return send(401,{error:'角色或密码不匹配'})
        }
        attempts.delete(body.role);sessions.delete(sessionId);
        const id=token();sessions.set(id,{role:body.role,until:now+8*3600000});
        res.setHeader('Set-Cookie','pb='+id+'; Path=/; Max-Age=28800; HttpOnly; SameSite=Strict');
        return send(200,{ok:true})
      }
      const user=sessions.get(sessionId);
      if(!user)return send(401,{error:'请登录，或重新验证过期的会话'});
      const role=user.role;
      if(url==='/api/logout'&&req.method==='POST'){
        sessions.delete(sessionId);res.setHeader('Set-Cookie','pb=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict');
        return send(200,{ok:true})
      }
      if(url==='/api/state'&&req.method==='GET')return send(200,{state:load(),role,ai:!!model});
      if(url==='/api/events'&&req.method==='GET'&&role==='manager')return send(200,db.prepare('SELECT body FROM events ORDER BY revision DESC').all().map(r=>JSON.parse(r.body)));
      if(url==='/api/commands'&&req.method==='POST'){
        if(role==='viewer')return send(403,{error:'访客只读'});
        try{return send(200,{state:commit(role,body)})}
        catch(e){return send(e.message.startsWith('版本冲突')?409:422,{error:e.message})}
      }
      if(url==='/api/weekly'&&req.method==='POST'&&role!=='viewer'){
        if(!model)return send(503,{error:'本地模型未启用'});
        const s=load();
        if(s.rev!==body.rev)return send(409,{error:'请刷新工作区'});
        try{
          const {info}=Impact.batch(s,body.key),keys=Impact.priorities(info);
          const payload={status:info.status,risks:info.risks,choices:keys.map(k=>[k,Impact.recommendations[k]])};
          const query='按运营优先级排序。仅返回含全部候选标识的 JSON 字符串数组，每个标识恰好一次，不增加任何内容。'+JSON.stringify(payload);
          const order=Impact.rank(info,await generate(model,query,150));
          return send(200,{order,rev:s.rev})
        }catch{return send(502,{error:'模型排序不可用，请使用规则周报'})}
      }
      if(url==='/api/listing'&&req.method==='POST'&&role==='operator'){
        if(!model)return send(503,{error:'本地模型未启用'});
        const s=load(),w=Studio.get(s);
        if(s.rev!==body.rev)return send(409,{error:'工作区已更新，请刷新'});
        if(Studio.ids.some(id=>!w.facts[id].valid))return send(422,{error:'有待核实证据'});
        try{
          const data=Studio.parseOutput(await generate(model,Studio.prompt(w),1000));
          return send(200,{data,model,issues:Studio.issues(data,w.facts),rev:s.rev})
        }catch{return send(502,{error:'本地模型未返回完整 JSON，原稿未改变'})}
      }
      if(url==='/api/title'&&req.method==='POST'&&role!=='viewer'){
        if(!model)return send(503,{error:'本地模型未启用'});
        if(!O.item(body.sku))return send(400,{error:'无效商品'});
        try{
          const answer=await generate(model,O.prompt(body.sku));
          if(typeof answer!=='string'||!answer.trim()||answer.length>2000)throw Error();
          return send(200,{title:answer.trim(),model})
        }catch{return send(502,{error:'无法取得有效本地模型结果，请检查服务或使用预置稿'})}
      }
      return send(403,{error:'操作不可用'})
    }catch{if(!res.headersSent)send(500,{error:'服务读取失败，请检查本地数据库'});else res.destroy()}
  });
  app.on('close',()=>db.close());return app
}
async function localGenerate(model,prompt,budget=110){
  const r=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,prompt,stream:false,options:{temperature:0.25,num_predict:budget}}),signal:AbortSignal.timeout(60000)});
  if(!r.ok)throw Error('local model offline');
  return (await r.json()).response
}
if(require.main===module){
  const dir=path.resolve(__dirname,'../runtime');
  fs.mkdirSync(dir,{recursive:true});
  const credentials={};
  for(const role of Object.keys(O.roles)){
    const provisioned=process.env['PB_'+role.toUpperCase()+'_PASSWORD'];
    credentials[role]=provisioned||token().slice(0,16);
    if(process.env.PB_STARTUP_CHECK!=='1')console.log(O.roles[role],provisioned?'环境变量已配置':'临时密码 '+credentials[role])
  }
  const app=createApp({filename:path.join(dir,'workspace.sqlite'),credentials,model:process.env.PB_OLLAMA_MODEL||''});
  const checking=process.env.PB_STARTUP_CHECK==='1';
  app.listen(checking?0:Number(process.env.PORT||8787),'127.0.0.1',async()=>{
    const url='http://127.0.0.1:'+app.address().port;
    if(!checking){console.log('PackBrief  '+url);return}
    try{
      const index=await (await fetch(url)).text();
      if(!index.includes('data-engine="service"')||(await fetch(url+'/api/state')).status!==401)throw Error('Startup check failed');
      console.log('PackBrief startup OK')
    }finally{app.close()}
  })
}
module.exports={createApp};
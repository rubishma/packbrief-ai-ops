// Small STORE-mode ZIP writer. The four artwork files are already compressed.
const Bundle=(()=>{
 const utf8=new TextEncoder();
 const table=Array.from({length:256},(_,i)=>{
   for(let j=0;j<8;j++)i=i&1?(i>>>1)^0xedb88320:i>>>1;
   return i>>>0
 });
 function crc(bytes){
   let n=0xffffffff;
   for(const b of bytes)n=table[(n^b)&255]^(n>>>8);
   return (n^0xffffffff)>>>0
 }
 function bytes(...fields){
   const out=new Uint8Array(fields.reduce((n,x)=>n+(Array.isArray(x)?4:2),0));
   const v=new DataView(out.buffer);let i=0;
   for(const x of fields){
     if(Array.isArray(x)){v.setUint32(i,x[0],true);i+=4}
     else{v.setUint16(i,x,true);i+=2}
   }
   return out
 }
 function zip(files){
   let local=[],dir=[],offset=0,len=0;
   for(const [path,data] of files){
     const name=utf8.encode(path),size=[data.length];
     const base=[20,2048,0,0,33,[crc(data)],size,size,name.length,0];
     const header=bytes([0x04034b50],...base);
     const record=bytes([0x02014b50],20,...base,0,0,0,[0],[offset]);
     local.push(header,name,data);dir.push(record,name);
     offset+=header.length+name.length+data.length;len+=record.length+name.length
   }
   return new Blob([...local,...dir,bytes([0x06054b50],0,0,files.length,files.length,[len],[offset],0)],{type:'application/zip'})
 }
 async function build(b,brief){
   const files=[['review.md',utf8.encode(brief)],['manifest.json',utf8.encode(JSON.stringify(b,null,2))]];
   for(const item of b.media){
     const r=await fetch(item.path.slice(5),{cache:'no-store'});
     if(!r.ok)throw Error('素材读取失败，未生成交付包');
     const data=new Uint8Array(await r.arrayBuffer());
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
     if(hash!==item.sha256)throw Error('素材与送审指纹不符，请重新审核');
     files.push([item.path,data])
   }
   return zip(files)
 }
 return {build}
})();
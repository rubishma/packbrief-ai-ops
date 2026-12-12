// 只读第一张普通工作表。按需解压，不解析公式、超链接或外部关系。
const SheetInput=(()=>{
  const check=(ok,msg='工作簿损坏或格式不支持，请另存为 UTF-8 CSV')=>{if(!ok)throw Error(msg)};
  const decoder=new TextDecoder('utf-8',{fatal:true});
  async function workbook(buf){
    const view=new DataView(buf),u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    let end=buf.byteLength-22;
    while(end>=0&&u32(end)!==0x06054b50)end--;
    check(end>=0&&u16(end+10)<=400);
    const index=new Map();let pos=u32(end+16);
    for(let n=u16(end+10);n;n--){
      check(u32(pos)===0x02014b50&&!(u16(pos+8)&1));
      const len=u16(pos+28),name=decoder.decode(new Uint8Array(buf,pos+46,len));
      check(!index.has(name)&&!name.endsWith('vbaProject.bin'));
      index.set(name,{size:u32(pos+24),packed:u32(pos+20),offset:u32(pos+42),method:u16(pos+10)});
      pos+=46+len+u16(pos+30)+u16(pos+32)
    }
    let budget=10*1024*1024;
    async function xml(path){
      const ent=index.get(path);check(ent);
      const {offset,size,packed,method}=ent;
      check(size<=budget&&(method===0||method===8)&&u32(offset)===0x04034b50);
      budget-=size;
      const start=offset+30+u16(offset+26)+u16(offset+28);
      check(start+packed<=end);
      let stream=new Blob([buf.slice(start,start+packed)]).stream();
      if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
      const reader=stream.getReader(),bytes=new Uint8Array(size);let used=0;
      for(;;){
        const {done,value}=await reader.read();if(done)break;
        if(used+value.length>size){await reader.cancel();throw Error('压缩长度异常')}
        bytes.set(value,used);used+=value.length
      }
      check(used===size);
      const text=decoder.decode(bytes);check(!/<!DOCTYPE|<!ENTITY/i.test(text));
      const doc=new DOMParser().parseFromString(text,'application/xml');
      check(!doc.querySelector('parsererror'));return doc
    }
    const book=await xml('xl/workbook.xml'),first=book.querySelector('sheet');
    check(first&&(!first.hasAttribute('state')||first.getAttribute('state')==='visible'),'请将可见数据表放在第一张');
    check(!/^(true|1)$/i.test(book.querySelector('workbookPr')?.getAttribute('date1904')),'请使用 1900 日期系统或导出 CSV');
    const rels=await xml('xl/_rels/workbook.xml.rels');
    const rel=[...rels.querySelectorAll('Relationship')].find(x=>x.getAttribute('Id')===first.getAttribute('r:id'));
    const target=rel?.getAttribute('Target');
    check(/^(\/xl\/)?worksheets\/[\w.-]+\.xml$/.test(target)&&!rel.hasAttribute('TargetMode'));
    const text=node=>[...node.querySelectorAll('t')].map(x=>x.textContent).join('');
    const strings=index.has('xl/sharedStrings.xml')?[...(await xml('xl/sharedStrings.xml')).querySelectorAll('si')].map(text):[];
    const doc=await xml(target.startsWith('/')?target.slice(1):'xl/'+target);
    check(!doc.querySelector('f, mergeCell'),'不接受公式或合并单元格，请将报表粘贴为值后再试');
    const rows=[];let width=0,chars=0;
    for(const row of doc.querySelectorAll('sheetData > row')){
      const i=Number(row.getAttribute('r'));
      check(Number.isInteger(i)&&i>rows.length&&i<=2501,'请保留表头及最多 2,500 行');
      while(rows.length<i)rows.push([]);
      const values=rows[i-1];
      for(const c of row.querySelectorAll('c')){
        const value=c.querySelector('v')?.textContent??'',type=c.getAttribute('t');
        check([null,'n','s','inlineStr','str','d'].includes(type),'出现布尔值或错误单元格，请核对第 '+i+' 行');
        let cell=type==='s'?strings[Number(value)]:type==='inlineStr'?text(c):value;
        check(typeof cell==='string');
        if(!cell)continue;
        // Excel may serialize 33.98 as 33.979999999999997. Only remove binary noise.
        if((!type||type==='n')&&/^\d+\.\d{12,}$/.test(cell)){
          const x=Number(cell),rounded=Math.round(x*100)/100;
          if(Math.abs(x-rounded)<=Number.EPSILON*Math.max(1,x)*2)cell=String(rounded)
        }
        const letters=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0];check(letters);
        const j=[...letters].reduce((s,l)=>26*s+l.charCodeAt(0)-64,0);
        chars+=cell.length;
        check(j<=120&&chars<=600000&&!values[j-1],'工作表过大或单元格位置重复');
        values[j-1]=cell;width=Math.max(width,j)
      }
    }
    check(width&&rows[0].length===width,'第一行必须为完整表头');
    return Research.encode(rows.map(row=>Array.from({length:width},(_,i)=>row[i]??'')))
  }
  async function read(file){
    check(file&&file.size&&file.size<=8388608,'请选择 8 MB 以内的文件');
    if(/\.xlsx$/i.test(file.name))return workbook(await file.arrayBuffer());
    check(/\.(csv|tsv)$/i.test(file.name),'仅支持 CSV、TSV 或 XLSX');
    try{return decoder.decode(await file.arrayBuffer())}catch{throw Error('请将文本另存为 UTF-8 编码')}
  }
  return {read}
})();
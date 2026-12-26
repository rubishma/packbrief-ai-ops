// Run from repository root. Windows fonts, @napi-rs/canvas, sharp and FFmpeg.
'use strict';
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events');
const sharp=require('sharp');
const ink='#182219',cream='#fff9ef',accent='#ff5919';
const photos={};
let cv,c,W,H;
function format(w,h){cv=createCanvas(w,h);W=w;H=h;c=cv.getContext('2d');c.imageSmoothingQuality='high'}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function gradient(x,y,w,h,a,b,horizontal=false){
 const g=c.createLinearGradient(x,y,horizontal?x+w:x,horizontal?y:y+h);
 g.addColorStop(0,a);g.addColorStop(1,b);rect(x,y,w,h,g)
}
function type(s,x,y,px,color=ink,font='Bold',spacing=-.045,align='left'){
 c.font=px+'px '+font;c.letterSpacing=(px*spacing)+'px';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)
}
function logo(x,y,s,color=ink){
 c.save();c.translate(x,y);c.scale(s/44,s/44);c.transform(1,0,-.35,1,0,0);
 for(let i=0;i<3;i++)rect(i*13,-31,9,31,accent);
 c.restore();type('PackBrief',x+s*1.24,y,s,color,'Bold',-.06)
}
function micro(s,x,y,px,col=ink,align='left'){type(s,x,y,px,col,'Bold',.105,align)}
function photo(id,x=0,y=0,w=W,h=H,z=1,u=.5,v=.5){
 let img=photos[id],k=Math.max(w/img.width,h/img.height)*z;
 let sw=w/k,sh=h/k;
 c.drawImage(img,(img.width-sw)*u,(img.height-sh)*v,sw,sh,x,y,w,h)
}
function fadeBottom(){gradient(0,H*.74,W,H*.26,'#0b100900','#0b1009ee')}
function line(x1,y1,x2,y2,col,width=2){
 c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
function disclaimer(y,px=38,col=cream){
 type('Pouch only. Accessories not included.',W/2,y,px,col,'Regular',-.012,'center')
}
function output(path){fs.writeFileSync('docs/'+path+'.png',cv.toBuffer('image/png'))}
async function artwork(){
 format(1080,1920);
 for(const use of [false,true]){
  photo(use?'packed':'gate');
  gradient(0,0,W,565,'#fff9eea8','#fff9ee00');
  logo(115,107,47);micro('PB–01   /   OLIVE',1008,103,24,ink,'right');
  line(115,151,1007,151,'#18221960');
  type(use?'Four loops.':'Ready for',110,328,139);
  type(use?'One glance.':'boarding.',110,473,143,ink,'Italic',-.055);
  fadeBottom();
  micro(use?'04   /   ELASTIC LOOPS':'01   /   TRAVEL TECH POUCH',75,1680,29,cream);
  line(75,1725,1005,1725,'#fffbf18a');
  type('Pouch only. Accessories not included.',75,1810,46,cream,'Regular',-.02);
  output('showcase/'+(use?'loops':'gate'));
 }
 format(1600,1600);
 for(const variant of [false,true]){
  rect(0,0,W,H,ink);photo('packed',204,262,1192,1070,1,.5,.592);
    logo(74,109,52,cream);micro('PB–01   /   OLIVE',1524,102,31,cream,'right');
  type('A place for every cord.',69,221,98,cream);

  if(variant)type('Closed exterior   7.9 × 4.7 × 2.0 in   /   20 × 12 × 5 cm',76,1414,49,cream,'Regular',-.02);
  line(76,1445,1524,1445,'#fff9ed90');
  type('Pouch only. Accessories not included.',76,1540,60,cream);
  output('assets/'+(variant?'variant':'use'));
 }
 rect(0,0,W,H,'#e9d7c3');photo('closed',0,0,W,1340,1,.5,.445);
 gradient(0,0,W,500,'#fff6e9dd','#fff6e900');
 logo(80,108,52);micro('PB–01   /   OLIVE',1520,103,30,ink,'right');
 type('Closed dimensions',76,270,105);
 type('7.9 × 4.7 × 2.0 in',78,374,73,ink,'Regular',-.025);
 type('20 × 12 × 5 cm',81,449,55,ink,'Regular',-.02);
 rect(0,1340,W,260,ink);
 micro('INTERIOR',80,1405,32,'#ffad77');
 type('4 elastic loops   /   1 zippered mesh pocket',78,1468,60,cream);
 type('Exterior size only. Check interior fit separately.',78,1550,46,cream,'Regular',-.015);
 output('assets/size');
 format(1080,1920);paint(.5,true);await sharp(cv.toBuffer('image/png')).resize(720).webp({quality:87}).toFile('docs/showcase/intro.webp');
 format(1920,1080);photo('terminal');gradient(0,0,1110,H,'#fff5eae6','#fff5ea00',true);
 logo(112,141,52);type('Ready for',106,469,170);
 type('boarding.',100,653,174,ink,'Italic',-.06);
 micro('PB–01   /   TRAVEL TECH POUCH',112,903,32);
 output('assets/poster');
 await sharp('docs/assets/poster.png').resize(1540).jpeg({quality:89,mozjpeg:true}).toFile('docs/showcase/cover.jpg');
 await sharp('tools/media/terminal.webp').resize(1440).webp({quality:88}).toFile('docs/showcase/terminal.webp');
 await sharp('tools/media/gate.webp').resize(800).webp({quality:87}).toFile('docs/showcase/mobile.webp');
 for(let name of ['gate','loops','size','use'])await sharp('docs/'+(name==='size'||name==='use'?'assets/':'showcase/')+name+'.png').resize(720).webp({quality:87}).toFile('docs/showcase/'+name+'.webp')
}
const clamp=p=>Math.min(1,Math.max(p,0)),ease=p=>1-(1-clamp(p))**4;
function reveal(text,x,y,s,time,col=ink,face='Bold',align='left'){
 const amount=ease(time/.58);
 c.save();c.beginPath();c.rect(0,y-s,W,s*1.29);c.clip();
 type(text,x,y+(1-amount)*s*1.38,s,col,face,-.05,align);
 c.restore()
}
function tint(t){
 c.save();c.globalCompositeOperation='screen';c.translate(W*(-.85+2.35*t),0);c.transform(1,0,-.28,1,0,0);
 gradient(0,0,W*.36,H,'#ffb95b00','#ffd28c38',true);gradient(W*.36,0,W*.19,H,'#ffd28c38','#ffb95b00',true);c.restore()
}
function pass(t,d,col){
 const p=clamp((t-d+.21)/.42);
 if(p>0&&p<1){
  c.save();c.translate((W+H*.28+W*.68)*p-W*.68,0);c.transform(1,0,-.28,1,0,0);
  for(let i=0;i<3;i++)rect(i*.225*W,0,W*.21,H,i===2?accent:col);
  c.restore()
 }
}
function paint(t,V){
 const cuts=V?[0,1.5,4,6,8.5,10.5,12.5,16]:[0,1.5,4,6,8.5,10.5,12.5,15];
 const j=cuts.findIndex(a=>a>t)-1,b=cuts[j],d=cuts[j+1]-b,s=t-b,q=s/d;
 const x=V?104:119;
 if(j===0){
  photo('mesh',0,0,W,H,1.22-.15*q,V?.06+.26*q:.2,.36);tint(q);
  gradient(0,0,W,H,'#09130800','#081409cc');
  logo(x,H*.8,V?107:128,cream);micro('PB–01    /    TRAVEL TECH POUCH',x,H*.8+92,32,cream)
 }else if(j===1||j===6){
  const last=j===6;
  photo(V?'gate':'terminal',0,0,W,H,1+(last?.045*(1-q):.056*q),.55,.54);
  if(V)gradient(0,0,W,580,'#fff6eedd','#fff6ee00');
  else gradient(0,0,1070,H,'#fff4e7ef','#fff4ea00',true);
  tint(q);
  if(last){
   logo(x,V?208:297,V?81:85);
   reveal('Travel Tech',x,V?373:500,V?111:132,s);
   reveal('Pouch',x,V?493:631,V?118:136,s-.1,ink,'Italic');
   micro('PB–01    /    OLIVE',x,V?578:733,32);
   if(V){fadeBottom();rect(0,1500,W,420,'#111b12de');micro('CLOSED   /   20 × 12 × 5 CM',W/2,1591,32,cream,'center');disclaimer(1685,44)}
   else{type('Pouch only. Accessories not included.',x,895,43,ink,'Regular',-.02)}
  }else{
   micro('PB–01    /    OLIVE',x,V?175:254,32);
   reveal('Ready for',x,V?341:478,V?137:175,s);
   reveal('boarding.',x,V?485:657,V?145:178,s-.105,ink,'Italic')
  }
 }else if(j===2){
  // Four close-ups cut on the beat, then the same loops in a single view.
  const n=Math.min(3,Math.floor(s*2)),p=s*2-n;
  rect(0,0,W,H,ink);
  const gutter=V?8:12,tw=(W-gutter*3)/4,th=V?960:745,top=V?438:133;
  const im=photos.cords;
  for(let i=0;i<4;i++){
   const h=V?1040:330,w=h*tw/th;
   c.save();c.globalAlpha=i<=n?1:.19;
   c.drawImage(im,im.width*(.157+.225*i)-w/2,(V?957:835)-h/2,w,h,i*(tw+gutter),top,tw,th);c.restore();
   if(i<=n)rect(i*(tw+gutter),top+th,tw*(i<n?1:ease(p)),10,accent)
  }
  if(V){type('0'+(n+1),x,337,235,cream);micro('ELASTIC LOOPS',939,335,32,cream,'right')}
  else{micro('0'+(n+1)+'    /    04      ELASTIC LOOPS',x,86,32,cream)}
  disclaimer(V?1598:987,V?44:42)
 }else if(j===3){
  if(V){
   photo('cords',0,0,W,H,1.055-.055*q,.49,.6);
   gradient(0,0,W,678,'#13180fe6','#0d170f00');
   reveal('Four loops.',x,291,134,s,cream);
   reveal('One glance.',x,429,138,s-.1,cream,'Italic');
  }else{
   photo('packed',0,0,W,H,1.09-.075*q,.49,.362);
   gradient(0,0,W,380,'#13180fe6','#0d170f00');reveal('Four loops. One glance.',x,192,107,s,cream)
  }
  gradient(0,H*.70,W,H*.30,'#0b100900','#0b1009ff');rect(0,V?1550:894,W,V?370:186,'#111b12da');disclaimer(V?1650:980,V?44:43)
 }else if(j===4){
  if(V){
   photo('packed',0,0,W,H,1+.05*q);gradient(0,0,W,550,'#fff6e9b5','#fff6e900');
   reveal('Zip up the',x,296,132,s);reveal('little things.',x,432,135,s-.08,ink,'Italic')
  }else{
   photo('packed',0,0,W,H,1.10+.048*q,.43,.726);
   gradient(0,0,W,440,'#0b1009fc','#0b100900');reveal('Zip up the little things.',x,182,99,s,cream)
  }
  gradient(0,H*.73,W,H*.27,'#0b100900','#0b1009ff');rect(0,V?1550:894,W,V?370:186,'#111b12da');disclaimer(V?1650:980,V?44:43);
 }else{
  photo('mesh',0,0,W,H,1.14-.14*q,V?.305+.12*q:.25,.5);tint(q);
  gradient(0,0,W,H,'#0b100900','#0b1009e6');
  micro('01    /    STORAGE',x,H*.61,34,cream);
  reveal('Zippered',x,H*.61+150,139,s,cream);
  reveal('mesh pocket.',x,H*.61+283,131,s-.09,cream,'Italic')
 }
 if(j===0||j===1)pass(t,1.5,cream);
 if(j===5||j===6)pass(t,12.5,ink)
}
async function render(V){
 const fps=30,seconds=V?16:15;
 format(V?1080:1920,V?1920:1080);
 const out=V?'docs/showcase/boarding.mp4':'docs/assets/packbrief.mp4';
 const ff=spawn(process.env.FF||'ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba',
 '-video_size',W+'x'+H,'-framerate',String(fps),'-i','pipe:0','-i','tools/media/travel.m4a',
 '-t',String(seconds),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
 '-c:v','libx264','-crf','20','-preset','fast','-threads','5','-g','60',
 '-af','highpass=f=35,volume=3dB,afade=t=out:st='+(seconds-.62)+':d=0.61','-c:a','aac','-b:a','160k',
 '-movflags','+faststart',out],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const exit=once(ff,'close');
 for(let i=0;i<seconds*fps;i++){
  paint(i/fps,V);if(!ff.stdin.write(cv.data()))await once(ff.stdin,'drain')
 }
 ff.stdin.end();if((await exit)[0])throw Error(out);console.log(out,fs.statSync(out).size)
}
(async()=>{
 for(const [name,file] of Object.entries({Bold:'arialbd',Regular:'arial',Italic:'georgiai'})){
  if(!GlobalFonts.registerFromPath('C:/Windows/Fonts/'+file+'.ttf',name))throw Error(file)
 }
 for(let n of ['gate','packed','closed','cords','mesh','terminal'])photos[n]=await loadImage('tools/media/'+n+'.webp');
 if(!process.argv.includes('--video'))await artwork();
 if(!process.argv.includes('--stills'))for(const vertical of [true,false])await render(vertical)
})().catch(e=>{console.error(e);process.exitCode=1})
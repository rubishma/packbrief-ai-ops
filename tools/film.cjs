const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),{spawn,spawnSync}=require('child_process');
const dir='docs/assets/', ff=process.env.FF||'ffmpeg';
fs.mkdirSync('render',{recursive:true});
const cv=createCanvas(1280,720), c=cv.getContext('2d'), white='#fcfaf1',lime='#dafa8d',pine='#163d31',deep='#102e24',orange='#ff8247';
const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)));
function box(x,y,w,h,r,fill,line,width=2){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}}
function txt(s,x,y,size,color,b=700){c.fillStyle=color;c.font=b+' '+size+'px Arial';c.fillText(s,x,y)}
function cord(i,x,y,a,sc){
 c.save();c.translate(x,y);c.rotate(a);c.scale(sc,sc);
 for(let j=0;j<3;j++){box(-36+j*6,-95,57,184,28,null,'#23322b55',14);box(-36+j*6,-96,57,184,28,null,['#e8e9db','#ff945e','#cdccc2','#fbfaf5'][i],10)}
 box(-7,-76,14,118,6,['#fff','#ff8247','#ddd','#fff'][i]);box(-13,-76,26,34,5,'#fff');box(-10,-92,20,18,3,'#adb9b4');box(-6,-88,12,4,2,pine);c.restore()
}
function frame(t,scene,main){
 let card=t>=10, end=t>=13, k=ease((t-2.55)/1.1),lift=ease((t-7)/1.3);
 c.fillStyle=end?'#fff':pine;c.fillRect(0,0,1280,720);
 if(card){
  let img=end?main:scene, w=end?600:840,h=end?600:560,x=end?628:500,y=end?60:80;
  if(!end){c.save();c.beginPath();c.roundRect(x,y,w,h,36);c.clip()}
  c.drawImage(img,x,y,w,h);if(!end)c.restore()
 } else{
  c.save();c.translate(865,372+40*lift);c.scale(.94,.94);
  c.globalAlpha=k;
  box(-325,-210,650,420,72,'#627342','#0c2a20',14);box(-301,-185,602,370,53,'#9ba676','#3b4a30',8);box(-332,110,19,82,9,orange);
  for(let i=0;i<4;i++)box(-269+i*142,-143,112,291,32,'#768759'); c.globalAlpha=1;
  for(let i=0;i<4;i++){
   let q=ease((t-2.85-i*.44)/1.19),x=([-172,126,-107,129][i]+Math.sin(t*2+i)*14)*(1-q)+(-214+i*142)*q,y=([-142,102,126,-134][i]+Math.cos(t*2+i)*16)*(1-q);
   if(i===1)y-=lift*198;
   cord(i,x,y,([-.6,1.18,-1.24,.83][i]+.13*Math.sin(t*2))*(1-q),1.18);
   c.globalAlpha=q;box(-278+i*142,-19,128,65,6,'#344527','#273c26',3);box(-272+i*142,-14,116,55,2,null,'#62734c');c.globalAlpha=1
  }
  c.restore()
 }
 const color=end?pine:white,accent=end?'#496643':lime;
 txt('PACKBRIEF     /     FIELD SERIES',68,83,19,accent);
 let lines=t<2.85?['Four cords.','One mess.']:t<7?['One loop','per cable.']:t<10?['Find the','right one.']:t<13?['A place for','the extras.']:['Travel Cable','Organizer'];
 let start=t<2.85?0:t<7?2.85:t<10?7:t<13?10:13;
 c.save();c.translate(0,20*(1-ease((t-start)*3.9)));
 lines.forEach((v,i)=>txt(v,65,312+85*i,end?76:72,i?accent:color));c.restore();
 txt(t<2.85?'Skip the search.':t<7?'4 elastic loops':t<10?'Lift it out and go.':t<13?'1 zippered mesh pocket':'Pouch only. No accessories included.',69,474,24,color,400);
 txt('OLIVE     /     PB-01',68,635,18,accent);
 if(!end)txt('Accessories shown for illustration only.',68,671,17,white,400);
 txt('CONCEPT FILM',1066,679,15,end?pine:white);box(0,712,1280*t/15,8,0,orange)
}
async function run(){
 let scene=await loadImage(dir+'scene.png'),main=await loadImage(dir+'main.png');
 const rate=44100,pcm=Buffer.alloc(rate*15*2);
 for(let i=0;i<rate*15;i++){
  const t=i/rate, b=Math.floor(t*4),u=t-b/4;
  const f=[261.63,329.63,392,493.88,293.66,392,440,329.63][Math.floor(b/2)%8]*(b%2?2:1);
  const s=Math.sin(2*Math.PI*f*u)+.15*Math.sin(4*Math.PI*f*u);
  const bass=Math.sin(2*Math.PI*[130.81,110,87.31,98][Math.floor(t/2)%4]*t);
  const v=(s*Math.exp(-u*17)*(b%2?.16:.72)+bass*.52*Math.exp(-u*8)*(b%4?0:1))*Math.min(1,u*120,(.25-u)*120,(15-t)*1.4);
  pcm.writeInt16LE(Math.round(v*6500),2*i)
 }
 fs.writeFileSync('render/music.pcm',pcm);
 const proc=spawn(ff,['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r','30','-i','-','-f','s16le','-ar','44100','-ac','1','-i','render/music.pcm','-c:v','libx264','-threads','4','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','-c:a','aac','-b:a','128k','render/packbrief.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true});
 proc.on('close',code=>{console.log('ffmpeg exit',code);process.exitCode=code||0});
 for(let i=0;i<450;i++){frame(i/30,scene,main);
 if([45,175,264,340,426].includes(i))fs.writeFileSync('render/frame'+i+'.png',cv.toBuffer('image/png'));
 if(i===175)fs.writeFileSync('render/poster.png',cv.toBuffer('image/png'));
 if(!proc.stdin.write(Buffer.from(cv.data())))await new Promise(res=>proc.stdin.once('drain',res))}
 proc.stdin.end()
}
run().catch(e=>{console.error(e);process.exit(1)})
'use strict';
const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d')
const W=640,H=180,letters=[],glyphs='.:;+=ixvrczuwm8#%@/\\~'
const {sin,cos,exp,min,max,abs,floor,PI}=Math
const frame=ctx.createImageData(3840,2160),pixels=new Uint32Array(frame.data.buffer)
const masks=[],colors=new Uint32Array(256*16)
let field
const clamp=t=>min(1,max(0,t))
const soft=t=>clamp(t)**2*(3-2*clamp(t))
const hash=i=>((i*16807.1723)%997)/997
function build(img){
 const s=document.createElement('canvas')
 s.width=1280;s.height=360
 const c=s.getContext('2d')
 c.drawImage(img,0,0,s.width,s.height)
 field=c.getImageData(0,0,s.width,s.height).data
 c.font='bold 11px monospace'
 for(const ch of glyphs){
  c.clearRect(0,0,12,12);c.fillText(ch,0,10)
  masks.push(c.getImageData(0,0,6,12).data.filter((_,i)=>i%4===3).map(v=>v>>4))
 }
 for(let v=0;v<256;v++)for(let a=0;a<16;a++)
  colors[v*16+a]=min(255,v*(.78+.047*a)+a*1.5)|0
}
// The coordinates below follow the original 1672 x 941 illustration.
function paint(t,air,strength){
 const gust=(s)=>.42*sin(1.33*s+.72*sin(.69*s))+.25*sin(3.03*s)+
  1.09*exp(-((s-5.2)**2)/1.9)+1.35*exp(-((s-16.9)**2)/3)+.85*exp(-((s-25.3)**2)/1.3)
 const wind=gust(air),flutter=sin(air*8.2+wind*2)
 const tail=sin(air*4.6)*(.18+.82*exp(-((air-10)**2)/4)+.8*exp(-((air-23)**2)/3))
 const shafts=sin(t*.38)
 for(let j=0;j<H;j++){
  const y=(j+.5)*941/H
  let row=j*46080
  for(let i=0;i<W;i++){
   const x=(i+.5)*1672/W,n=j*W+i
   let u=x,v=y,light=1,mark=-1
   const skyline=492-33*soft((x-700)/360)-70*soft((x-1170)/90)-183*soft((x-1300)/118)
   if(y<skyline && x<1640){
    // Faster high cirrus, lower cloud banks and a nearly stationary rainbow.
    const sky=soft((skyline-y)/46)*soft((1640-x)/65)
    const arc=y-.00048*(x-934)**2
    const bow=soft((x-430)/110)*soft((x<1400?240:205)-arc)*soft((arc-12)/32)
    const drift=(.56+.53*(1-y/500))*(1-.94*bow)
    const flow=(t*3.65+5*sin(t*.37+y*.019))*drift
    u+=sky*flow*soft((1670-x)/140)
    v+=sky*soft(y/38)*drift*(7*sin(.31*t+x*.008)+.19*t+4*cos(.023*y+.013*x+t*.42))
    light+=sky*(.038*sin(x*.008+y*.016+t*.42)+bow*.064*sin(t*.37-x*.004))
   }else if(y>510&&y<770&&x>300&&x<584){
    if(x<405&&y<589){
     const loose=soft((388-x)/54)*soft((x-310)/26)*soft((589-y)/17)*soft((y-516)/15)
     v+=loose*(wind*7+3.5*sin(x*.13+air*6.3)+flutter)
     u+=loose*wind*5
    }else if(x<404&&y<675){
     const hem=soft((380-x)/44)*soft((x-300)/23)*soft((y-596)/32)*soft((675-y)/19)
     u+=hem*wind*7;v+=hem*(wind*6+4*sin(air*4+x*.09))
    }else if(x>410&&y>680){
     const tuft=soft((x-476)/74)*soft((584-x)/22)*soft((y-680)/24)*soft((767-y)/23)
     v+=tuft*(tail*18+wind*4);u+=tuft*wind*4
    }else if(x>410&&x<503&&y>607){
     const ear=soft((y-607)/14)*soft((684-y)/22)
     u+=ear*(wind*3+2*sin(air*5+y*.15))
     v+=1.9*sin(2.1*air)*ear
    }
   }
   const hill=659+.126*x
   if(y>hill-64 && !(x>315&&x<573&&y<752)){
    const a=air+x*.003-y*.0015
    const g=gust(a)*strength, depth=soft((y-hill+64)/72)
    u+=depth*(9*g+4*sin(x*.037+y*.041+a*2.8)+2*sin(a*5.2+y*.14))
    v+=depth*(3.3*g+2*cos(x*.08+a*3.4))
    light+=depth*(.073*g+.08*sin(x*.013+y*.021+a*1.4))
   }
   if(y>478&&y<635&&((x>1382&&x<1456)||(x>1264&&x<1297))){
    const fall=soft((y-490)/21)*soft((623-y)/20)
    light+=fall*(.16*sin(y*.21+x*.16-9*t)+.09*cos(y*.33-14*t))
    if(fall>.5&&sin(x+y*.17-8*t)>.6)mark=18
   }
   if(y>465&&y<hill)light+=.053*sin(x*.008+y*.006+t*.48+shafts)
   // Smooth sub-cell sampling prevents character jitter on slow movements.
   const fx=min(1278.99,max(0,u*1280/1672-.5)),fy=min(358.99,max(0,v*360/941-.5))
   const p=((fy|0)*1280+(fx|0))*4,ax=fx%1,ay=fy%1
   const channel=k=>min(255,light*((field[p+k]*(1-ax)+field[p+k+4]*ax)*(1-ay)+(field[p+k+5120]*(1-ax)+field[p+k+5124]*ax)*ay))|0
   const r=channel(0),g=channel(1),b=channel(2)
   if(mark<0)mark=min(17,((r+g*2+b)*.016+hash(n)*1.6)|0)
   const mask=masks[mark];letters[n]=glyphs[mark]
   if(typeof recordedInk!=="undefined")recordedInk[n]=r|(g<<8)|(b<<16)
   let off=row+i*6,k=0
   for(let cy=0;cy<12;cy++,off+=3834)for(let cx=0;cx<6;cx++){
    const a=mask[k++]
    pixels[off++]=0xff000000|colors[16*r+a]|colors[16*g+a]<<8|colors[16*b+a]<<16
   }
  }
 }
 ctx.putImageData(frame,0,0)
 ctx.save();ctx.scale(3840/1672,2160/941)
 // Curved strands anchored at the crown, then drifting grass seeds.
 for(let i=0;i<16;i++){
  const phase=air*4+i*1.3
  ctx.fillStyle=i%3?'#342f29':'#594331'
  ctx.font='bold 8px monospace'
  for(let k=0;k<9;k++){
   const f=k/8
   ctx.fillText('~',364-4*k-hash(i)*9*f,544+i*2.1-f*(wind*7+4*sin(phase+f*3)+i*.35))
  }
 }
 for(let i=1;i<90;i++){
  const age=(air*(.027+.034*hash(i*3))+hash(i*7))%1
  const x=1750*hash(i*11)-age*470-14*wind
  const y=745+170*hash(i*17)-age*(80+210*hash(i*13))+18*sin(age*13+i)
  ctx.globalAlpha=.84*sin(PI*age)
  ctx.font=(6+hash(i*5)*10)+'px monospace';ctx.fillStyle='#fff5c8'
  ctx.fillText(sin(i+air*3)>0?'/':'~',x,y)
 }
 ctx.restore()
}
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let time=0,air=0,last=0,ready=false;
function render(){
  const strength=Number($('#wind').value);
  paint(time,air,strength);
  $('#play').textContent=playing?'Ⅱ  정지':'▶  재생';
}
function loop(now){
  if(playing && !document.hidden && now-last>=50){
    const dt=Math.min(.1,(now-last)/1000);
    last=now;time+=dt;air+=dt*Number($('#wind').value);
    render();
  }
  requestAnimationFrame(loop);
}
const img=new Image();
img.onload=()=>{build(img);ready=true;render();requestAnimationFrame(loop)};
img.src=source;
$('#play').onclick=()=>{playing=!playing;render()};
$('#wind').oninput=render;
function download(data,name){
  if(!data)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(data);a.download='rainbow.'+name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('#save').onclick=()=>canvas.toBlob(blob=>download(blob,'png'));
$('#txt').onclick=()=>download(new Blob([letters.join('').match(/.{640}/g).join('\n')],{type:'text/plain'}),'txt');
const stage=$('section');
if(!document.fullscreenEnabled) $('#full').hidden=true;
$('#full').onclick=()=>stage.requestFullscreen();
$('#exit').onclick=()=>document.exitFullscreen();
let scale=1,px=.55,py=.6,drag;
function position(){
  px=Math.max(0,Math.min(1,px));py=Math.max(0,Math.min(1,py));
  canvas.style.transform='translate('+(1-scale)*px*100+'%,'+(1-scale)*py*100+'%) scale('+scale+')';
  canvas.style.cursor=scale===1?'zoom-in':'grab';
  $('#zoom').textContent=scale===4?'원래 크기':'확대 ×'+scale*2;
}
$('#zoom').onclick=()=>{scale=scale===4?1:scale*2;position()};
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag=[e.clientX,e.clientY,px,py];
};
canvas.onpointermove=e=>{
  if(!drag||scale===1)return;
  px=drag[2]-(e.clientX-drag[0])/canvas.clientWidth/(scale-1);
  py=drag[3]-(e.clientY-drag[1])/canvas.clientHeight/(scale-1);
  position();
};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<4){
    if(scale===1){px=e.offsetX/canvas.clientWidth;py=e.offsetY/canvas.clientHeight}
    $('#zoom').click();
  }
  drag=null;
};

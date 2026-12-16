'use strict';
const $ = s => document.querySelector(s);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const W=640,H=180, dx=6,dy=12;
const layer=document.createElement('canvas');
layer.width=canvas.width; layer.height=canvas.height;
const base=layer.getContext('2d');
const letters=[], water=[], branches=[];
const {sin,cos,floor}=Math;
const ramp='.:;!i+frtxo*ahkO8#%@';
const hash=n=>((Math.imul(n^12345,2654435761)>>>0)/4294967296);
const rgb=(r,g,b)=>'rgb('+Math.round(r)+','+Math.round(g)+','+Math.round(b)+')';

function cell(c,n,ch,r,g,b,tint=.56){
  const x=n%W*dx,y=floor(n/W)*dy;
  letters[n]=ch;
  if(typeof recordedInk!=="undefined"){
    recordedInk[n]=Math.min(255,Math.max(0,Math.round(r)))|(Math.min(255,Math.max(0,Math.round(g)))<<8)|(Math.min(255,Math.max(0,Math.round(b)))<<16);
    recordedStyle[n]=tint>.6?1:0
  }
  c.fillStyle=rgb(r*tint,g*tint,b*tint);
  c.fillRect(x,y,dx,dy);
  c.fillStyle=rgb(r*1.52,g*1.52,b*1.52);
  c.fillText(ch,x,y+9);
}

function build(img){
  const sample=document.createElement('canvas');
  sample.width=W; sample.height=H;
  const s=sample.getContext('2d');
  s.imageSmoothingQuality='high';
  s.drawImage(img,0,0,W,H);
  const p=s.getImageData(0,0,W,H).data;
  base.font=ctx.font='bold 11px monospace';
  for(let n=0;n<W*H;n++){
    const x=n%W/W,y=floor(n/W)/H;
    let [r,g,b]=p.subarray(n*4,n*4+3);
    const light=(r*.25+g*.65+b*.1)/255;
    const post=x>.555&&x<.583&&y>.622&&y<.746;
    const edge=p[n*4+5]-p[n*4+1];
    let ch=ramp[Math.min(ramp.length-1,floor(light*18+hash(n)*2))];
    if(Math.abs(edge)>37 && light<.7) ch=edge>0?'/':'\\';
    if(post&&r>g*1.25){
      g*=.68;b*=.75;
      ch=y<.64||y>.713?'=':light>.5?'#':'M';
    }
    cell(base,n,ch,r,g,b);
    const side=.31+Math.max(0,y-.43)*.30;
    if(!post&&y>.409&&y<.672&&x>side+.025&&x<1-side-.025
      &&(b>r+12||Math.min(r,g,b)>210)){
      water.push({n,x,y,r,g,b,phase:hash(n)*6.28});
    }else if(y<.6&&g>b*1.45&&g>r*.88&&g>80&&hash(n*13)<.12){
      branches.push({n,x,y,r,g,b,ch});
    }
  }
}
function breeze(x,y,t){
  return .6*sin(x*14+y*8-t*1.5)+.4*cos(x*23-y*13-t*2.1);
}
function paint(t,air,strength){
  ctx.drawImage(layer,0,0);
  for(const {n,x,y,r,g,b,phase} of water){
    const depth=(y-.409)*3.8;
    const wave=sin(128*y-4*t+3*sin(20*x+t))+ .55*cos(235*y+28*x-2.6*t);
    const sparkle=Math.max(0,sin(phase+3*t+wave)*.82+wave*.26-.44);
    const k=wave*13+sparkle*140;
    cell(ctx,n,sparkle>.52?'@':sparkle>.27?'*':wave>.65?'=':wave<-.5?'~':'-',
      r+k,g+k,b+k*(.45+depth*.3),.82);
  }
  for(const {n,x,y,r,g,b,ch} of branches){
    const gust=breeze(x,y,air)*strength;
    const f=1+.13*gust;
    cell(ctx,n,gust>.55?'/':gust<-.55?'\\':ch,r*f,g*f,b*f);
  }
  // Each leaf follows the same travelling gust with its own fall and roll.
  for(let i=0;i<17;i++){
    const age=(air*(.043+.027*hash(i))+hash(i*7+3))%1;
    const u=hash(i*31+7)*.84;
    const v=.06+age*.88;
    const drift=breeze(u,v,air);
    const x=u+.28*age+.043*sin(age*11+i)+.016*drift;
    const y=v+.047*sin(age*18+i)+.022*drift;
    const roll=cos(air*2.8+i);
    ctx.save();
    ctx.translate(x*canvas.width,y*canvas.height);
    ctx.rotate(roll*.9+drift);
    ctx.scale(1+hash(i*15)*1.5,.45+Math.abs(roll)*1.35);
    ctx.globalAlpha=Math.min(1,age*9,(1-age)*8);
    ctx.fillStyle=roll>0?'#e8d35b':'#839637';
    ctx.fillText('<//>',-13,0);
    ctx.restore();
  }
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
  a.href=URL.createObjectURL(data);a.download='summer.'+name;a.click();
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

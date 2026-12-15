'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d')
const W=360,H=270,letters=[],palette='.:;i!+t/xzvcoaw#%M@'
const {sin,cos,PI,abs,sqrt,min,max,pow,floor}=Math
const clamp=x=>min(1,max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const noise=i=>abs((sin(i*34.371)*5874.231)%1)
const paper=document.createElement('canvas')
paper.width=720;paper.height=1080
const c=paper.getContext('2d'), masks=[], lut=new Uint32Array(4096)
const frame=ctx.createImageData(canvas.width,canvas.height),data=new Uint32Array(frame.data.buffer)
const stridePx=canvas.width,pitch=stridePx/W
let sheet
function build(img){
 sheet=document.createElement("canvas");sheet.width=3072;sheet.height=1536;sheet.getContext("2d").drawImage(img,0,0)
 c.font='bold 11px monospace'
 for(const ch of palette){
  c.clearRect(0,0,10,12);c.fillText(ch,0,10)
  const a=c.getImageData(0,0,6,12).data,m=[]
  for(let y=0;y<12;y+=6/pitch)for(let x=0;x<6;x+=6/pitch){
   const k=(y*6+x)*4+3
   m.push(pitch===6?a[k]>>4:(a[k]+a[k+4]+a[k+24]+a[k+28])>>6)
  }
  masks.push(m)
 }
 for(let v=0;v<256;v++)for(let j=0;j<16;j++)lut[16*v+j]=min(255,v*(.84+.035*j)+j*.66)|0
}
function printFrame(){
 const a=c.getImageData(0,0,720,1080).data
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const p=(y*2880+x*2)*4,n=y*W+x
  const avg=k=>(a[k]+a[k+4]+a[k+2880]+a[k+2884]+a[k+5760]+a[k+5764]+a[k+8640]+a[k+8644])>>3
  const r=avg(p),g=avg(p+1),b=avg(p+2)
  const id=min(18,((r+2*g+b)*.0176+((n*53)%101)*.012)|0)
  const m=masks[id];letters[n]=palette[id]
  let q=y*2*pitch*stridePx+x*pitch,k=0
  for(let j=0;j<2*pitch;j++,q+=stridePx-pitch)for(let i=0;i<pitch;i++){
   const v=m[k++];data[q++]=0xff000000|lut[r*16+v]|lut[g*16+v]<<8|lut[b*16+v]<<16
  }
 }
 ctx.putImageData(frame,0,0)
}
function line(color,w,...xy){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(xy[0],xy[1])
 for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
 c.stroke()
}
function oval(x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fill()
}
function poly(color,...p){
 c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fillStyle=color;c.fill()
}
function camera(x,y,z,roll=0){
 c.translate(240,360);c.rotate(roll);c.scale(z,z);c.translate(-x,-y)
}
// Atlas: the original finish, four reaction shots, and a clean track plate.
function shot(id,x=240,y=360,z=1,roll=0){
 c.save();camera(x,y,z,roll)
 if(id===0||id===5)c.drawImage(sheet,id===0?0:2048,0,1024,1536,0,0,480,720)
 else c.drawImage(sheet,1024+((id-1)%2)*512+2,floor((id-1)/2)*768+2,508,764,0,0,480,720)
 c.restore()
}
function dust(t,x,y,spread,amount){
 for(let i=1;i<=amount;i++){
  const age=(t*(.8+noise(i)*1.2)+noise(i+345))%1
  const u=(noise(i+80)-.5)*spread
  oval(x+u*(.3+age),y-age*(1-age)*spread*noise(i+55),1+age*2,1+age*2,'rgba(255,241,205,'+(.94*(1-age))+')')
 }
}
function strokes(t,force){
 c.save();c.translate(240,336)
 for(let i=1;i<72;i++){
  const a=noise(i)*PI*2,d=143+((t*730+noise(i+10)*330)%330)
  line('rgba(255,253,223,'+(.34*force)+')',.5+noise(i)*1.9,d*cos(a),d*sin(a),(d+110*force)*cos(a),(d+110*force)*sin(a))
 }
 c.restore()
}
const skin='#efb185',shade='#ba7659',pants='#242334',shirt='#19505a'
function limb(x,y,u,v,w,color){
 line('#362b32',w+2,x,y,u,v);line(color,w,x,y,u,v)
 line('#fff1cb77',w*.14,x+w*.32,y,u+w*.32,v)
}
function shoe(x,y,z){
 c.save();c.translate(x,y);c.scale(z,z)
 oval(0,4,17,10,'#54443f');oval(0,0,17,10,'#fff3df')
 line('#aaa6a2',3,-12,1,0,-2,12,1);line('#a8a19c',2,-6,-6,6,-6)
 c.restore()
}
function pair(t,phase,fall){
 const stride=sin(phase),lift=cos(phase),bounce=abs(lift)*9
 const pelvis=422-bounce+fall*124
 const tied=597-63*max(0,lift)+11*stride
 oval(228,612,120,15,'#573c4d55')
 // Inside arms are behind both necks.
 line('#123b47',22,189,pelvis-87+fall*40,240,pelvis-95+fall*40,291,pelvis-87+fall*40)
 for(const side of [-1,1]){
  const x=240+side*48+side*fall*15+stride*6
  const shoulder=pelvis-101+fall*40+side*stride*8
  const loose=596-64*max(0,-lift)-11*stride
  for(const outer of [false,true]){
   const hip=x+(outer?17:-17)*side
   const ax=240+side*(outer?72+stride*12+fall*38:10)
   const ay=outer?loose:tied
   const reach=outer?-stride:stride
   const ky=(pelvis+ay)*.5-36*max(0,reach)-fall*14
   const kx=(hip+ax)/2+side*(outer?12+reach*8+fall*14:5+reach*6)
   limb(kx,ky,ax,ay-14,19,shade)
   limb(ax,ay-28,ax,ay-7,19,'#fff6e4')
   limb(hip,pelvis,kx,ky,29,skin)
   limb(hip,pelvis-8,hip*.28+kx*.72,pelvis*.28+ky*.72,36,pants)
   shoe(ax,ay,1+.11*reach)
  }
  const swing=sin(phase+.6)*21
  const elbow=x+side*(61+swing*.43),ey=shoulder+37+side*swing
  const hand=x+side*(87+swing*.68),hy=shoulder+43+side*swing*2+fall*70
  limb(elbow,ey,hand,hy,14,skin)
  oval(hand,hy,9,8,skin)
  for(let finger=0;finger<4;finger++){
   line(skin,2.4,hand+side*4,hy-5+finger*3,hand+side*(12+finger%2*3),hy-10+finger*6)
  }
  // Texture the shorts, sleeve, collar and moving folds with the finish painting.
  c.save();c.translate(x,pelvis)
  c.beginPath();c.moveTo(-35,-14);c.lineTo(35,-14);c.lineTo(32,24);c.lineTo(-35,24);c.closePath();c.clip()
  c.drawImage(sheet,side<0?363:570,824,157,52,-36,-15,73,40);c.restore()
  c.save();c.translate(x+side*20,shoulder+15)
  c.rotate(Math.atan2(ey-shoulder-15,abs(elbow-x)-20)*side)
  c.scale(side*Math.hypot(elbow-x-side*20,ey-shoulder-15)/39,1)
  poly('#0f3540',-8,-21,36,-16,48,11,34,21,-8,12)
  poly('#225760',-6,-20,35,-15,43,5,29,9,-6,4)
  line('#44737b',2,2,-18,29,-14,41,-6)
  line('#122e39',2,37,-12,29,15)
  c.restore()
  c.save();c.translate(x,shoulder);c.rotate(.085*stride-side*.035)
  c.beginPath();c.moveTo(-30,0);c.lineTo(27,-2);c.lineTo(40,15)
  c.lineTo(31,62);c.lineTo(38,102);c.lineTo(10,107);c.lineTo(-21,101)
  c.lineTo(-40,104);c.lineTo(-33,76);c.lineTo(-41,14);c.closePath();c.clip()
  c.drawImage(sheet,side<0?366:567,side<0?651:669,167,170,-42,-3,84,112)
  poly('#071c293d',-36,64,21,37,-23,67,19,71,-31,88)
  line('#a7d3cc',1.4,20,0,32,5,39,13)
  c.restore()
  limb(x,shoulder-12,x,shoulder+5,21,skin)
  const grip=x+side*27
  oval(grip,shoulder+5,9,7,shade)
  for(let finger=0;finger<4;finger++)line(skin,3.3,grip-6+finger*4,shoulder+2,grip-5+finger*4,shoulder+11-abs(finger-1)*2)
  const hx=x+8*sin(phase)+side*fall*14,yy=shoulder-31+fall*21
  if(side===1)for(let k=0;k<16;k++){
   c.beginPath();c.moveTo(hx+8,yy-22)
   const wave=sin(t*13+k*.09)
   c.bezierCurveTo(hx+48,yy-75+k*2,hx+48+wave*14,yy+wave*44+k,hx+75+13*sin(k*1.4),yy-23+sin(t*12+k*.08)*23)
   c.strokeStyle=['#2c2326','#3e2a28','#674338','#2e2326'][k%4];c.lineWidth=1.9;c.stroke()
  }
  c.save();c.translate(hx,yy);c.rotate(side*.09+fall*side*.44)
  c.beginPath();c.moveTo(-30,-4);c.quadraticCurveTo(-32,-39,1,-38)
  c.quadraticCurveTo(38,-36,30,7);c.lineTo(21,20);c.quadraticCurveTo(0,51,-22,22);c.closePath();c.clip()
  c.drawImage(sheet,side<0?399:625,side<0?506:515,138,159,-33,-38,66,76)
  c.restore()
 }
 line('#ffc520',10,221,tied-17,259,tied-17)
 line('#ffdf54',5,241,tied-17,228,tied-29,242,tied-16,252,tied-25)
}
function race(t,z,focus,phase,fall=0){
 const roll=.042*sin(t*4)+.17*fall
 shot(5,240+12*sin(t*2),343,1.26+.06*sin(t),roll)
 c.save();camera(240+6*sin(phase),focus,z,roll)
 for(let k=0;k<4;k++){
  const y=400+((t*470+105*k)%420)
  line('#fff9daaa',3,15,y,85,y);line('#fff9daaa',3,395,y,465,y)
 }
 pair(t,phase,fall);dust(t*2,240,615,180+fall*210,75);c.restore()
 strokes(t,.58+fall*.4)
}
function confetti(t,count){
 for(let i=1;i<count;i++){
  const a=(noise(i)*2+t*(.33+.33*noise(i+5)))%1
  const x=noise(i+67)*560-40+sin(6*a+i)*38
  line(['#ff5551','#ffdd56','#fffbed','#61dcf1'][i%4],2.8,x,a*760-20,x+8*cos(i+a*18),a*760-15)
 }
}
function finish(t){
 const hit=ease((t-21)/.52),tilt=ease((t-22.45)/1.4)
 const z=1+.15*(1-ease((t-19.3)/1.24))+.65*hit+1.36*tilt
 c.save();camera(240+24*tilt,360-80*hit-158*tilt,z,tilt*.12)
 shot(0)
 if(hit>0){
  // Restore the track under the fabric, then let each broken end recoil.
  for(let x=0;x<480;x+=3){
   const y=419-.00039*(x-208)**2
   c.drawImage(sheet,x*1024/480,(y-21)*1536/720,7,18,x,y-10,3.2,21)
  }
  for(const s of [-1,1]){
   c.beginPath()
   for(let j=0;j<=80;j++){
    const x=240+s*(240-j*3*(1-.85*hit))
    const y=419-.00039*(x-208)**2+hit*(sin(j*.13+t*9)*14+82*j/80)
    j?c.lineTo(x,y):c.moveTo(x,y)
   }
   c.strokeStyle='#ed393d';c.lineWidth=10;c.stroke()
  }
 }
 dust(t*.6,233,614,260,125)
 c.restore()
 if(hit)confetti(t,95)
}
function flight(t){
 const d=t-23.55,up=ease(d/1.72),zoom=ease((d-2)/2.4)
 const bg=c.createLinearGradient(0,0,0,720)
 bg.addColorStop(0,'#093e96');bg.addColorStop(1,'#42bafa')
 c.fillStyle=bg;c.fillRect(0,0,480,720)
 c.save()
 const mag=1.12+up*.64+zoom*.74
 c.translate(240,380+up*187+zoom*125);c.scale(mag,mag)
 c.translate(-240-58*up,-297+220*up)
 shot(5)
 const blend=c.createLinearGradient(0,-2,0,43)
 blend.addColorStop(0,'#1054ae');blend.addColorStop(1,'rgba(16,84,174,0)')
 c.fillStyle=blend;c.fillRect(0,-1,480,45)
 const above=c.createLinearGradient(0,-440,0,0)
 above.addColorStop(0,'#06267e');above.addColorStop(1,'#1054ae')
 c.fillStyle=above;c.fillRect(0,-440,480,440)
 c.restore()
 const x=60+245*up+285*ease((d-4.2)/2.4),y=503-170*up-343*ease((d-4.2)/2.4)
 const size=.13+.32*up+1.42*zoom
 c.save();c.translate(x,y);c.rotate(.71+.12*sin(d));c.scale(size,size)
 for(const s of [-1,1]){
  for(let j=0;j<120;j++){
   const w=1.65+j*.22
   oval(s*(16+j*.12)+2*sin(j*.25+d),18+6*j,w,7,'rgba(255,255,255,.65)')
  }
 }
 c.fillStyle='#fefcf3';c.beginPath();c.ellipse(0,0,5.2,46,0,0,2*PI);c.fill()
 for(const s of [-1,1]){
  poly('#f5fcff',0,-16,47*s,10,47*s,14,0,4)
  poly('#e1efff',0,26,17*s,39,17*s,42,0,36)
  oval(s*17,-6,3,8,'#aecbea')
 }
 line('#ff7140',2,0,27,0,42);c.restore()
 // Two moving cloud banks pass in front of the aircraft.
 for(let i=0;i<65;i++){
  const f=d-1.58
  const px=240+(i%2?1:-1)*(80+180*f)+noise(i)*250-125
  const py=282+noise(i+27)*192+f*295
  const radius=40+noise(i+36)*125
  const cloud=c.createRadialGradient(px,py,0,px,py,radius)
  cloud.addColorStop(0,'rgba(255,255,255,.57)');cloud.addColorStop(1,'rgba(226,244,255,0)')
  c.fillStyle=cloud;c.fillRect(px-radius,py-radius,2*radius,2*radius)
 }
}
function paint(t){
 t%=30
 c.setTransform(1.5,0,0,1.5,0,0);c.lineCap='round';c.lineJoin='round'
 c.fillStyle='#4785ce';c.fillRect(0,0,480,720)
 if(t<1.54)shot(1,240,365,1.03+.11*t)
 else if(t<2.25)shot(1,240,553,2.65+.35*sin(9*t))
 else if(t<5.95)race(t,.75+(t-2.25)*.26,425,12*t)
 else if(t<6.9)race(t,2.7,543,13*t)
 else if(t<7.56){
  const fall=ease((t-6.9)/.64)
  race(t,1.57,432+fall*65,89.7+fall*2,fall)
 }else if(t<9.56){
  const f=t-7.56
  shot(2,240,360,1.12+.29*exp(-f*4),-.038+.06*sin(f*27)*exp(-f*4))
  dust(f*.43,228,545,480,185)
 }else if(t<11.95){
  const f=ease((t-9.56)/2.39)
  shot(3,192+55*f,421-83*f,1.52-.34*f)
 }else if(t<13.27||t>=17.1&&t<17.83){
  shot(4,241+11*sin(t*7),342+18*sin(t*12),1.21+.06*sin(t*9),.054*sin(t*8))
  confetti(t,54)
 }else if(t<14.32){
  const f=1-ease((t-13.27)/1.05)
  race(t,1.34,425+f*69,1.3+f*.3,f)
 }else if(t<16.1)race(t,1.04+.29*(t-14.32),421,13.5*t)
 else if(t<17.1)race(t,2.9,541,13.5*t)
 else if(t<19.3)race(t,1.36+.28*(t-17.83),391,14.7*t)
 else if(t<23.55)finish(t)
 else flight(t)
 if(t>2.25&&t<7.56||t>13.27&&t<19.3){
  const sun=c.createLinearGradient(0,680,480,0)
  sun.addColorStop(0,'rgba(17,35,91,.23)');sun.addColorStop(.6,'rgba(253,188,102,.03)');sun.addColorStop(1,'rgba(255,244,186,.54)')
  c.fillStyle=sun;c.fillRect(0,0,480,720)
 }
 const flash=max(0,...[2.25,7.56,13.27,19.3,21.02,23.55].map(start=>1-abs(start-t)/.16))
 c.fillStyle='rgba(255,248,218,'+max(.86*flash,ease((t-29.4)/.6))+')';c.fillRect(0,0,480,720)
 printFrame()
}
const exp=Math.exp
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let time=0,air=0,last=0,ready=false;
function render(){
  const strength=Number($('#wind').value);
  paint(time,air,strength);
  $('#play').textContent=playing?'Ⅱ  정지':'▶  재생';
}
function loop(now){
  if(playing && !document.hidden && now-last>=33){
    const dt=Math.min(.25,(now-last)/1000);
    last=now;time+=dt*Number($('#wind').value);air+=dt*Number($('#wind').value);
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
  a.href=URL.createObjectURL(data);a.download='sprint.'+name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('#save').onclick=()=>canvas.toBlob(blob=>download(blob,'png'));
$('#txt').onclick=()=>download(new Blob([letters.join('').match(/.{360}/g).join('\n')],{type:'text/plain'}),'txt');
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

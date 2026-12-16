'use strict'
const $=q=>document.querySelector(q),canvas=$('canvas'),ctx=canvas.getContext('2d')
const {min,max,round,floor,sin,cos,PI,abs}=Math
const C=640,R=240,N=C*R,tau=2*PI
const frame=ctx.createImageData(3840,2880),pixels=new Uint32Array(frame.data.buffer)
const cells=new Uint8Array(N),masks=[],palette=new Uint8Array(8192),skyInk=new Uint8Array(N)
const alphabet='.:;!=+irvxouaz8#%@'
const hash=i=>(Math.imul(i^7617,2654435761)>>>0)/4294967296
const byte=v=>min(255,max(0,round(v)))
let field
function stamp(n,symbol,r,g,b){
 cells[n]=symbol
 if(typeof recordedInk!=='undefined')recordedInk[n]=r|g<<8|b<<16
 const mask=masks[symbol]
 let p=floor(n/C)*46080+n%C*6,k=0
 const mode=skyInk[n]*4096
 r=r*16+mode;g=g*16+mode;b=b*16+mode
 for(let y=0;y<12;y++,p+=3834)for(let x=0;x<6;x++){
   const a=mask[k++]
   pixels[p++]=0xff000000|palette[r+a]|palette[g+a]<<8|palette[b+a]<<16
 }
}
const smooth=v=>{v=min(1,max(0,v));return v*v*(3-2*v)}
const high=new Float32Array(N),low=new Float32Array(N)
const sky=[],haze=new Float32Array(N)
// Measure the departing light across each row without carrying the roof or moon.
function atmosphere(){
 for(let y=0;y<175;y++){
   const start=y*C
   for(let x=0;x<C;x++){
     const n=start+x,p=(y*1280+x)*8
     const r=field[p],g=field[p+1],b=field[p+2]
     const roof=y<43&&x>410&&b<106
     const moon=abs(x-416)<5&&abs(y-34)<3&&r>64
     haze[n]=roof||moon||y>145&&b<118?(x?haze[n-1]:25):r
   }
 }
 // Remove the blue-to-gold gradient. Share the ends of the strip so there is
 // no vertical join as the next cloud crosses the left edge.
 function blur(source,radius){
   const out=new Float32Array(N)
   for(let y=0;y<175;y++){
     const start=y*C,at=x=>source[start+min(C-1,max(0,x))]
     let sum=0
     for(let d=-radius;d<=radius;d++)sum+=at(d)
     for(let x=0;x<C;x++){
       out[start+x]=sum/(2*radius+1)
       sum+=at(x+radius+1)-at(x-radius)
     }
   }
   return out
 }
 const ground=blur(blur(haze,74),74),near=blur(haze,10)
 for(let n=0;n<175*C;n++){
   const x=n%C,y=floor(n/C)
   const fade=smooth(min(x,C-1-x)/39)*smooth((168-y)/25)
   high[n]=(haze[n]-ground[n])*fade
   low[n]=(near[n]-ground[n])*fade
 }
}
function sample(layer,x,y){
 const col=(x+2*C)%C,i=floor(col),j=floor(abs(y)),u=col-i,v=abs(y)-j
 const a=j*C+i,b=j*C+(i+1)%C
 return (layer[a]+u*(layer[b]-layer[a]))*(1-v)+(layer[a+C]+u*(layer[b+C]-layer[a+C]))*v
}
function build(image){
 const sample=document.createElement('canvas')
 sample.width=1280;sample.height=480
 const c=sample.getContext('2d')
 c.drawImage(image,0,0,1280,480)
 field=c.getImageData(0,0,1280,480).data
 atmosphere()
 c.font='bold 11px monospace'
 for(let code=32;code<127;code++){
   c.clearRect(0,0,12,12);c.fillText(String.fromCharCode(code),0,10)
   masks[code]=c.getImageData(0,0,6,12).data.filter((_,i)=>i%4===3).map(a=>a>>4)
 }
 for(let v=0;v<256;v++)for(let a=0;a<16;a++){
   palette[v*16+a]=min(255,v*(.78+.047*a)+a*1.5)
   palette[4096+v*16+a]=min(255,v*(.91+.019*a)+a*.4)
 }
 for(let n=0;n<N;n++){
   const x=n%C,y=floor(n/C),p=(y*1280+x)*8
   const mean=k=>round((field[p+k]+field[p+k+4]+field[p+k+5120]+field[p+k+5124])/4)
   const r=mean(0),g=mean(1),b=mean(2),light=(r+2*g+b)/4
   const roof=y<42&&x>409&&b<117
   const moon=abs(x-416)<5&&abs(y-34)<3&&r>50
   const weight=roof||moon?0:smooth((165-y)/30)
   if(!roof&&light>65||weight>0){
     skyInk[n]=1
     if(typeof recordedStyle!=='undefined')recordedStyle[n]=1
     if(weight>0)sky.push({x,y,n,r,g,b,weight,grain:hash(n*353)*2.5})
   }
   const symbol=alphabet.charCodeAt(min(17,floor(light*.079+hash(n)*2)))
   if(moon)stamp(n,41,byte(r*1.6),byte(g*1.28),255)
   else stamp(n,symbol,r,g,b)
 }

}
function paint(t,raw=false){
 const a=tau*t/30
 // One high bank crosses the frame. The lower bank follows at half speed,
 // exchanging two strips at mid-flight to return seamlessly to the first.
 const fast=C*(t/30+.009*sin(2*a)-.006*sin(a))
 const slow=fast/2,blend=smooth((t-10)/12)
 const sway=Float32Array.from({length:C},(_,x)=>1.8*(sin(x*.021-2*a)-sin(x*.021)))
 const row=Float32Array.from({length:R},(_,y)=>6*(sin(y*.047+a)-sin(y*.047)))
 for(const {x,y,n,r,g,b,weight,grain} of sky){
   const u=x-fast+row[y],v=y+sway[x]
   const upper=sample(high,u,v)-high[n]
   const lower=y<80?0:sample(low,x-slow,y)*(1-blend)+sample(low,x-slow+C/2,y)*blend-low[n]
   const depth=smooth((y-80)/56)
   const delta=weight*(upper*(1-depth)+lower*depth)
   const red=byte(r+delta),green=byte(g+delta*.56),blue=byte(b+delta*.21)
   const mark=alphabet.charCodeAt(min(17,floor((red+green*2+blue)*.017+grain)))
   stamp(n,mark,red,green,blue)
 }
 if(raw===true)return frame.data
 ctx.putImageData(frame,0,0)
}
let playing=true,time=0,last=0,zoom=1
function tick(ms){
 if(ms-last>=50){
   if(playing){time=(time+min(.15,(ms-last)/1000)*Number($('#wind').value))%30;paint(time)}
   last=ms
 }
 requestAnimationFrame(tick)
}
$('#play').textContent='일시정지'
$('#play').onclick=()=>{$('#play').textContent=(playing=!playing)?'일시정지':'재생'}
function focusAt(x,y){canvas.style.transformOrigin=x+'% '+y+'%';canvas.style.transform='scale('+zoom+')'}
canvas.onclick=e=>{zoom=zoom===1?2:1;focusAt(e.offsetX*100/canvas.clientWidth,e.offsetY*100/canvas.clientHeight);$('#zoom').textContent=zoom===1?'확대 ×2':'원래 크기'}
$('#zoom').onclick=()=>canvas.onclick({offsetX:canvas.clientWidth/2,offsetY:canvas.clientHeight/2})
$('#full').onclick=()=>$('section').requestFullscreen()
$('#exit').onclick=()=>document.exitFullscreen()
function save(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='crescent.'+name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('#save').onclick=()=>canvas.toBlob(b=>save(b,'png'))
$('#txt').onclick=()=>save(new Blob([new TextDecoder().decode(cells).match(/.{640}/g).join('\n')]),'txt')
const photo=new Image();photo.onload=()=>{build(photo);paint(0);requestAnimationFrame(tick)};photo.src=source

'use strict'
const $=q=>document.querySelector(q),canvas=$('canvas'),ctx=canvas.getContext('2d')
const {min,max,round,floor,sin,cos,PI,abs}=Math
const C=480,R=320,N=C*R,tau=2*PI
const frame=ctx.createImageData(2880,3840),pixels=new Uint32Array(frame.data.buffer)
const cells=new Uint8Array(N),masks=[],palette=new Uint8Array(8192),skyInk=new Uint8Array(N)
const stars=[],heading=[],back=new Uint32Array(N)
const alphabet='.:;!=+irvxouaz8#%@'
const hash=i=>(Math.imul(i^7617,2654435761)>>>0)/4294967296
const byte=v=>min(255,max(0,round(v)))
let field,jet
function stamp(n,symbol,r,g,b){
 cells[n]=symbol
 if(typeof recordedInk!=='undefined')recordedInk[n]=r|g<<8|b<<16
 const mask=masks[symbol]
 let p=floor(n/C)*34560+n%C*6,k=0
 const mode=skyInk[n]*4096
 r=r*16+mode;g=g*16+mode;b=b*16+mode
 for(let y=0;y<12;y++,p+=2874)for(let x=0;x<6;x++){
   const a=mask[k++]
   pixels[p++]=0xff000000|palette[r+a]|palette[g+a]<<8|palette[b+a]<<16
 }
}
// HL7626 at Frankfurt, tjdarmstadt, CC BY 2.0. Livery reference, reconstructed for flight.
// https://commons.wikimedia.org/wiki/File:Asiana_Airlines_Airbus_A380-800_(HL7626)_at_Frankfurt_Airport.jpg
const smooth=v=>{const u=min(1,max(0,v));return u*u*(3-2*u)}
function sample(image,w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 const c=el.getContext('2d')
 c.imageSmoothingQuality='high'
 c.drawImage(image,0,0,w,h)
 return c.getImageData(0,0,w,h).data
}
function build([sky,aircraft]){
 field=sample(sky,1280,640)
 jet=sample(aircraft,960,320)
 const el=document.createElement('canvas')
 el.width=960;el.height=1280
 const c=el.getContext('2d')
 c.font='bold 11px monospace'
 for(let code=32;code<127;code++){
   c.clearRect(0,0,12,12);c.fillText(String.fromCharCode(code),0,10)
   masks[code]=c.getImageData(0,0,6,12).data.filter((_,i)=>i%4===3).map(a=>a>>4)
 }
 for(let v=0;v<256;v++)for(let a=0;a<16;a++){
   palette[v*16+a]=min(255,v*(.78+.047*a)+a*1.5)
   palette[4096+v*16+a]=min(255,v*(.91+.019*a)+a*.4)
 }
 // Build a letterpress mask, then discard the typeset canvas. Every mark is a glyph.
 c.clearRect(0,0,960,1280)
 c.fillStyle='#fff';c.textAlign='center'
 c.font='76px FrauncesItalic';c.fillText('Thank you',480,208)
 c.font='114px FrauncesSoft';c.fillText('ASIANA!',480,330)
 const type=c.getImageData(0,0,960,420).data
 for(let y=0;y<100;y++)for(let x=0;x<C;x++){
   let strength=0
   for(let j=0;j<4;j++)for(let i=0;i<2;i++)strength+=type[4*((y*4+j)*960+x*2+i)+3]
   if(strength>60)heading.push([y*C+x,strength/2040,y<56?0:1])
 }
 let state=7626
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<1880;i++){
   const x=random()*C,y=random()*177
   const stripe=abs(y+.21*x-110)<16
   if(i<520&&!stripe)continue
   stars.push([x,y,random()*tau,random()**4,random()*2])
 }
 for(let n=0;n<N;n++){
   skyInk[n]=1
   if(typeof recordedStyle!=='undefined')recordedStyle[n]=1
 }
}
function color(n,r,g,b){
 back[n]=byte(r)|byte(g)<<8|byte(b)<<16
}
function glow(n,r,g,b,k,symbol){
 if(n<0||n>=N)return
 const p=back[n]
 color(n,(p&255)+k*(r-(p&255)),(p>>8&255)+k*(g-(p>>8&255)),(p>>16)+k*(b-(p>>16)))
 if(k>.18)cells[n]=symbol
}
function skyAt(t,night){
 // A tracking camera passes the nearby cloud tops faster than the horizon.
 const distance=t*41+42*sin(t*.19)
 for(let y=0;y<R;y++){
   const depth=smooth((y-198)/115)
   const speed=y<204?.035:1.23
   const sweep=distance*speed+35*sin(t*.116)+depth*9*sin(t*.63)
   const sunset=smooth((y-90)/111)
   const nightMix=night*(1-.11*sunset)
   const v=min(638,y*2+depth*(4*sin(t*.53+y*.043)+2*cos(t*.71)))
   const j=floor(v),fy=v-j
   for(let x=0;x<C;x++){
     const n=y*C+x
     const pos=x+350+sweep+depth*4*sin(x*.014+t*.64)
     const u=pos%1140
     const i=floor(u),fx=u-i,p=(j*1280+i)*4
     const at=k=>(field[p+k]*(1-fx)+field[p+k+4]*fx)*(1-fy)+
       (field[p+5120+k]*(1-fx)+field[p+5124+k]*fx)*fy
     let r=at(0),g=at(1),b=at(2)
     if(u<138){
       const mix=smooth(u/138),q=p+4560
       r+= (field[q]-r)*(1-mix);g+=(field[q+1]-g)*(1-mix);b+=(field[q+2]-b)*(1-mix)
     }
     const cloud=y>198?(.2*r+.3*g+.1*b):0
     const haze=nightMix*sunset
     color(n,r*(1-.89*nightMix)+haze*7+nightMix*(5+cloud*.17),
       g*(1-.924*nightMix)+haze*8+nightMix*(7+cloud*.23),
       b*(1-.46*nightMix)+nightMix*(19+cloud*.34))
     cells[n]=alphabet.charCodeAt(min(17,2*floor((r+g+b)*.008)+floor(hash(n*97)*2)))
   }
 }
 for(const [x,y,seed,power,rate] of stars){
   const light=(.18+.82*night)*(.68+.25*sin(t*(1+rate)+seed)+.07*sin(t*4+seed))
   const n=floor(y)*C+floor((x+C-t*.79)%C)
   const alpha=light*(.28+power*.86)*(1-smooth((y-135)/40))
   glow(n,255,245,229,alpha,power>.76?42:46)
   if(power>.96)for(const k of [-1,1,-C,C])glow(n+k,196,213,255,alpha*.27,43)
 }
}
function airliner(t,night){
 // Ease into a parallel tracking shot, then let the jet pull ahead.
 const entry=1-min(1,t/6),exit=max(0,(t-23)/6.8)
 const cx=181+4.18*t-380*entry*entry+366*exit*exit
 const cy=177-t*1.72+1.2*sin(t*.88)-exit*22
 const width=299+116*sin(PI*t/30)-67*exit
 const angle=.042+.026*sin(t*.47)+.078*exit
 const c=cos(angle),s=sin(angle)
 const scale=960/width
 const bank=1+.055*sin(.54*t)
 const beacon=max(0,1-abs(t%1.38-.065)*13)
 for(let y=max(0,floor(cy-width*.135));y<min(R,cy+width*.135);y++){
   for(let x=max(0,floor(cx-width*.53));x<min(C,cx+width*.53);x++){
     const dx=x-cx,dy=(y-cy)*2
     const u=480+(c*dx-s*dy)*scale
     const v=160+(s*dx+c*dy)*scale/bank
     if(u<0||v<0||u>=959||v>=319)continue
     const i=floor(u),j=floor(v),p=(j*960+i)*4,fx=u-i,fy=v-j
     if(!jet[p+3]&&!jet[p+7]&&!jet[p+3843]&&!jet[p+3847])continue
     const at=k=>(jet[p+k]*(1-fx)+jet[p+k+4]*fx)*(1-fy)+
       (jet[p+3840+k]*(1-fx)+jet[p+3844+k]*fx)*fy
     const alpha=smooth((at(3)-36)/199)
     if(!alpha)continue
     const edge=max(0,1-abs(u-78-t*47)/94)**4
     const sun=1.04-night*.42+.21*edge
     const light=beacon*max(0,1-abs(u-133)/17-abs(v-115)/10)
     const r=at(0)*sun+light*140,g=at(1)*(sun+.06*night)+light*65,b=at(2)*(sun+.19*night)
     const code=alphabet.charCodeAt(min(17,floor((r+2*g+b)*.018)))
     glow(y*C+x,r,g,b,alpha,code)
   }
 }
}
function paint(t,raw=false){
 const night=smooth((t-11.2)/15)
 skyAt(t,night)
 airliner(t,night)
 for(const [n,alpha,line] of heading){
   const k=alpha*smooth((t-14.5-line*1.55)/2.8)
   if(k>0)glow(n,255,line?244:219,line?222:183,k,64)
 }
 for(let n=0;n<N;n++){
   const v=back[n]
   stamp(n,cells[n],v&255,v>>8&255,v>>16)
 }
 if(raw===true)return frame.data
 ctx.putImageData(frame,0,0)
}
function loadFlight(data,ready){
 const faces=['FrauncesSoft','FrauncesItalic'].map(name=>document.fonts.load('76px '+name).then(loaded=>{if(!loaded.length)throw Error(name)}))
 Promise.all([...faces,...data.map(url=>new Promise((resolve,reject)=>{
   const photo=new Image()
   photo.onload=()=>resolve(photo)
   photo.onerror=reject
   photo.src=url
 }))]).then(results=>ready(results.slice(faces.length)))
}
let playing=true,time=0,last=0,zoom=1
function tick(ms){
 if(ms-last>=40){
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
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='asiana.'+name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('#save').onclick=()=>canvas.toBlob(b=>save(b,'png'))
$('#txt').onclick=()=>save(new Blob([new TextDecoder().decode(cells).match(/.{480}/g).join('\n')]),'txt')
loadFlight(source,images=>{build(images);paint(0);requestAnimationFrame(tick)})

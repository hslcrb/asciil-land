'use strict'
const $=q=>document.querySelector(q),canvas=$('canvas'),ctx=canvas.getContext('2d')
const {min,max,round,floor,sin,cos,PI,abs}=Math
const C=640,R=240,N=C*R,tau=2*PI
const frame=ctx.createImageData(3840,2880),pixels=new Uint32Array(frame.data.buffer)
const cells=new Uint8Array(N),masks=[],palette=new Uint8Array(4096)
const stars=[],waves=[],clouds=[],deck=[],lamps=[]
const alphabet='.:;!=+irvxouaz8#%@'
const hash=i=>(Math.imul(i^7617,2654435761)>>>0)/4294967296
const byte=v=>min(255,max(0,round(v)))
let field,base,letters
function stamp(n,symbol,r,g,b){
 cells[n]=symbol
 if(typeof recordedInk!=='undefined')recordedInk[n]=r|g<<8|b<<16
 const mask=masks[symbol]
 let p=floor(n/C)*46080+n%C*6,k=0
 r*=16;g*=16;b*=16
 for(let y=0;y<12;y++,p+=3834)for(let x=0;x<6;x++){
   const a=mask[k++]
   pixels[p++]=0xff000000|palette[r+a]|palette[g+a]<<8|palette[b+a]<<16
 }
}
// The light on a narrow cable can be much brighter than its surroundings.
function readLight(x,y){
 const u=max(0,min(1278,2*x)),v=max(0,min(478,2*y))
 const i=floor(u),j=floor(v),p=4*(1280*j+i),fx=u-i,fy=v-j
 const at=k=>(field[p+k]*(1-fx)+field[p+4+k]*fx)*(1-fy)+
   (field[p+5120+k]*(1-fx)+field[p+5124+k]*fx)*fy
 return [at(0),at(1),at(2)]
}
function build(image){
 const sample=document.createElement('canvas')
 sample.width=1280;sample.height=480
 const c=sample.getContext('2d')
 c.drawImage(image,0,0,1280,480)
 field=c.getImageData(0,0,1280,480).data
 c.font='bold 11px monospace'
 for(let code=32;code<127;code++){
   c.clearRect(0,0,12,12);c.fillText(String.fromCharCode(code),0,10)
   masks[code]=c.getImageData(0,0,6,12).data.filter((_,i)=>i%4===3).map(a=>a>>4)
 }
 for(let v=0;v<256;v++)for(let a=0;a<16;a++)
   palette[v*16+a]=min(255,v*(.78+.047*a)+a*1.5)
 for(let n=0;n<N;n++){
   const x=n%C,y=floor(n/C),p=(y*1280+x)*8
   const mean=k=>round((field[p+k]+field[p+k+4]+field[p+k+5120]+field[p+k+5124])/4)
   const r=mean(0),g=mean(1),b=mean(2),light=(r+2*g+b)/4
   const symbol=alphabet.charCodeAt(min(17,floor(light*.083+hash(n)*2)))
   stamp(n,symbol,r,g,b)
   const item={n,x,y,r,g,b,symbol,seed:tau*hash(n*157)}
   const shore=169+x*.016
   // Keep the mast and the raised bow above the moving wake.
   if(x>=503&&x<=585&&y>=165&&y<=192&&(
      (y>=183&&y<=190+(x-503)*.025&&x>=503+(y-183)*.5)||
      (x>516&&x<567&&y>=176)||(x>534&&x<554&&y>=165)))deck.push(item)
   else if(y>shore)waves.push(item)
   else if(y<min(148-x*.107,x<101?140:x<147?116:x<238?87:135)){
     const peak=max(field[p+1],field[p+5],field[p+5121],field[p+5125])
     if(peak>68&&peak>g+18)stars.push({...item,peak})
     else if((x<102&&y<141||x>524&&y<78)&&g>24)clouds.push(item)
   }else if(light>165&&hash(n)<.33)lamps.push(item)
 }
 base=pixels.slice();letters=cells.slice()
}
function paint(t,raw=false){
 pixels.set(base);cells.set(letters)
 const a=t*tau/30
 // Three crossing swells with different wavelengths and travel times.
 for(const {n,x,y,seed,symbol} of waves){
   const d=(y-169-x*.016)/71
   const swell=sin(y*.63+x*.025-7*a+.54*sin(3*a+x*.02))
   const ripple=sin(y*1.82-x*.071+13*a+.64*swell)
   const crest=cos(x*.145+y*.91-19*a+.85*ripple)
   const dx=(1+2.1*d)*(swell*.76+ripple*.38)
   const dy=(.18+d*.69)*(ripple+.44*crest+.65*swell)
   const [r,g,b]=readLight(x+.25+dx,max(170+x*.016,y+.25+dy))
   const flare=max(0,(crest+ripple+.55*swell-1.51))*min(95,g*.95)
   const k=1+.18*crest+.15*swell+.06*sin(seed+17*a)
   const ch=flare>38?42:crest>.84?126:ripple<-.81?45:symbol
   stamp(n,ch,byte(r*k+flare),byte(g*k+flare),byte(b*k+flare*.87))
 }
 // The cabin rises and rolls as a unit. Leave the upper mast almost still.
 const lift=.59*sin(8*a+.32*sin(3*a))+.21*sin(13*a)
 for(const {n,x,y,symbol} of deck){
   const dy=(lift+.29*sin(5*a)*(x-544)/40)*min(1,(y-165)/12)
   const [r,g,b]=readLight(x+.25+.26*cos(8*a),y+.25+dy)
   stamp(n,symbol,byte(r),byte(g),byte(b))
 }
 for(const {n,x,y,symbol} of clouds){
   const [r,g,b]=readLight(x+.25+3*sin(a+y*.024)+.6*sin(3*a+x*.03),y+.25+.65*sin(2*a+x*.03))
   stamp(n,symbol,byte(r),byte(g),byte(b))
 }
 for(const {n,r,g,b,seed,peak} of stars){
   const pulse=.5+.32*sin(seed+round(4+seed)*a)+.18*cos(13*a+seed*7)
   const shine=(peak-g)*pulse*1.45
   stamp(n,pulse>.77?42:pulse>.47?43:46,byte(r+shine),byte(g+shine),byte(b+shine))
 }
 for(const {n,r,g,b,seed,symbol,x} of lamps){
   const k=.975+.07*sin(seed+4*a)+.11*cos(3*a-x*.02)
   stamp(n,symbol,byte(k*r),byte(k*g),byte(k*b))
 }
 // A single short trail across the open patch above the left tower.
 const flight=(t-12.4)/2.7
 if(flight>0&&flight<1){
   for(let i=0;i<76;i++){
     const x=round(213-133*flight)+i,y=round(25+29*flight-i*.218)
     const v=sin(PI*flight)**2*(1-i/76)**3
     const n=y*C+x,[r,g,b]=readLight(x,y)
     stamp(n,i===0?42:47,byte(r+v*245),byte(g+v*201),byte(b+v*235))
   }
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
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='gwangan.'+name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('#save').onclick=()=>canvas.toBlob(b=>save(b,'png'))
$('#txt').onclick=()=>save(new Blob([new TextDecoder().decode(cells).match(/.{640}/g).join('\n')]),'txt')
const photo=new Image();photo.onload=()=>{build(photo);paint(0);requestAnimationFrame(tick)};photo.src=source

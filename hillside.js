'use strict'
const $=q=>document.querySelector(q),canvas=$('canvas'),ctx=canvas.getContext('2d')
const {min,max,round,floor,sin,cos,PI,abs}=Math
const C=640,R=240,N=C*R,tau=2*PI
const frame=ctx.createImageData(3840,2880),pixels=new Uint32Array(frame.data.buffer)
const cells=new Uint8Array(N),masks=[],palette=new Uint8Array(8192),skyInk=new Uint8Array(N)
const foliage=[],glints=[],clouds=[],cable=[],sunlit=[]
const alphabet='.:;!=+irvxouaz8#%@'
const hash=i=>(Math.imul(i^7617,2654435761)>>>0)/4294967296
const byte=v=>min(255,max(0,round(v)))
let field,base,letters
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
// Bilinear sampling on the colour field behind the character grid.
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
 for(let v=0;v<256;v++)for(let a=0;a<16;a++){
   palette[v*16+a]=min(255,v*(.78+.047*a)+a*1.5)
   palette[4096+v*16+a]=min(255,v*(.91+.019*a)+a*.4)
 }
 for(let n=0;n<N;n++){
   const x=n%C,y=floor(n/C),p=(y*1280+x)*8
   const mean=k=>round((field[p+k]+field[p+k+4]+field[p+k+5120]+field[p+k+5124])/4)
   const r=mean(0),g=mean(1),b=mean(2),light=(r+2*g+b)/4
   const symbol=alphabet.charCodeAt(min(17,floor(light*.083+hash(n)*2)))
   stamp(n,symbol,r,g,b)
   const item={n,x,y,r,g,b,symbol,seed:tau*hash(n*157)}
   const X=(x+.5)*1447/C,Y=(y+.5)*1087/R
   const ridge=heightAt(silhouette,X)
   const wire=Y-heightAt(span,X)
   const sky=X<1340&&Y<ridge-3&&b>145&&b>=g-4
   item.wire=wire
   if(sky){
     skyInk[n]=1
     if(typeof recordedStyle!=="undefined")recordedStyle[n]=1
     item.travel=142*min(1,max(.08,(571-Y)/300))*(1-.0006*Y)
     item.room=min(1,(ridge-Y-3)/20)
     clouds.push(item)
   }else if(abs(wire)<11&&X<1229)cable.push(item)
   else if((X>835&&X<1050&&Y>603+(X-835)*.054&&Y<609+(X-835)*.27||
     X>818&&X<895&&Y>586&&Y<595)&&b>r+22&&g>r+7&&g>140)glints.push(item)
   else if(g>r*.94&&g>b*1.035&&g>36&&(
      (X<760&&Y<510+.16*X&&Y>ridge-8)||
      (X<312&&Y>578+.4*X&&Y<653+.55*X)||
      (X<106&&Y>870&&Y<965)||
      (X>1190&&X<1340&&Y>423&&Y<604))){
     item.near=Y>585||X>1100
     foliage.push(item)
   }else if(Y>ridge&&Y<830&&X<1334&&light>110)sunlit.push(item)
 }
 base=pixels.slice();letters=cells.slice()
 // Build a sampling layer without the cable. Its shadow is drawn only once.
 for(let i=0;i<1089;i++){
   const center=heightAt(span,(i+.5)*1447/1280)*480/1087-.5
   const radius=i>480?4:3
   const a=round(center)-radius,z=round(center)+radius
   for(let y=max(0,a+1);y<z;y++){
     const p=(1280*y+i)*4
     const u=a<0?1:(y-a)/(z-a)
     for(let k=0;k<3;k++){
       field[p+k]=field[4*(max(0,a)*1280+i)+k]*(1-u)+field[4*(z*1280+i)+k]*u
     }
   }
 }
}
// Landmarks in the 1447 × 1087 reference, with sag measured along the cable.
const span=[[0,828],[80,788],[160,748],[240,703],[320,654],[400,602],
 [480,549],[540,508],[600,465],[680,407],[760,348],[840,288],
 [920,228],[1000,170],[1080,109],[1160,48],[1222,0],[1447,-177]]
const silhouette=[[0,332],[135,309],[162,316],[207,348],[257,347],[309,368],
 [421,437],[539,502],[661,562],[720,562],[820,579],[980,574],[1116,564],
 [1137,466],[1165,465],[1238,450],[1260,425],[1346,422],[1447,0]]
function heightAt(points,x){
 let i=1
 while(i<points.length-1&&points[i][0]<x)i++
 const [u,a]=points[i-1],[v,b]=points[i]
 return a+(b-a)*(x-u)/(v-u)
}
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
function breeze(a,x){
 const front=2*a-x*.009
 return (.61+.33*sin(front)+.13*cos(3*a+x*.02))*
   (sin(7*a-x*.016)+.55*sin(13*a+x*.021)+.31*cos(19*a-x*.009))
}
function shade(item,r,g,b,mark=item.symbol){
 stamp(item.n,mark,byte(r),byte(g),byte(b))
}
function paint(t,raw=false){
 pixels.set(base);cells.set(letters)
 const u=t/30,a=tau*u
 const swing=x=>sin(PI*x/541)*(.55*breeze(a,x)+.34*sin(5*a-x*.004))
 const offset=Float32Array.from({length:C},(_,x)=>swing(x))
 // Faster high clouds travel over the lower bank. A second bank enters at the loop seam.
 for(const item of clouds){
   const {x,y,n,travel,wire,room,r,g,b}=item
   const q=x+.25,stir=sin(x*.027-y*.06-3*a)
   const v=abs(y+.25+room*(stir*1.22+.91*sin(2*a+x*.036)))
   const drift=travel*(u+.013*sin(2*a))+.94*stir*room
   const back=smooth((u-.66+.036*sin(.013*x+.04*y))/.30)
   const sample=pos=>{
     const h=pos<0?pos+475:pos
     const col=h>591?1182-h:h
     const ceiling=heightAt(silhouette,col*1447/C)*R/1087-2.5
     const safeY=min(v,ceiling)
     return readLight(col,safeY)
   }
   const front=sample(q-drift)
   if(q-drift<0&&q-drift>-34){
     const edge=sample(drift-q),weight=smooth((drift-q)/34)
     for(let k=0;k<3;k++)front[k]=edge[k]+(front[k]-edge[k])*weight
   }
   const next=back?sample(q-drift+travel):front
   const ink=(k,base)=>{
     const moving=front[k]+(next[k]-front[k])*back
     return abs(wire)<12?moving:base+(moving-base)*room
   }
   const red=ink(0,r),green=ink(1,g),blue=ink(2,b)
   const edge=abs(wire-offset[x]*3.3)
   const cover=smooth((6-edge)/4.5)
   const mark=cover>.45?47:alphabet.charCodeAt(min(17,floor((red+2*green+blue)*.014+hash(n*353)*4.8)))
   shade(item,red+(22-red)*cover,green+(26-green)*cover,blue+(39-blue)*cover,mark)
 }
 for(const item of cable){
   const {x,y,wire}=item
   const width=2.25+x*.004
   const cover=smooth((width+1.6-abs(wire-offset[x]*3.3))/3.2)
   const [r,g,b]=readLight(x+.25,y+.25)
   shade(item,r+(22-r)*cover,g+(25-g)*cover,b+(34-b)*cover,cover>.46?47:item.symbol)
 }
 // Branch groups lean with the wind. Individual leaves turn in the light.
 for(const item of foliage){
   const {x,y,r,g,b,seed,near,symbol}=item
   const gust=breeze(a,x+y*.38)
   const flutter=sin(31*a+seed+.75*gust)+.46*sin(46*a-y*.26+seed)
   const tilt=(near?1:.45)*(.88*gust+.38*sin(11*a-y*.2+x*.074)+.17*flutter)
   const [p,q,s]=readLight(x+.25-tilt,y+.25+tilt*.28)
   const f=(near?.105:.054)*(flutter+.6*gust)
   const mix=near?.74:.52
   const mark=tilt>.78?47:tilt<-.78?92:symbol
   shade(item,r*(1-mix+f)+p*mix,g*(1-mix+f)+q*mix,b*(1-mix+f)+s*mix,mark)
 }
 for(const item of glints){
   const {x,y,seed,r,g,b}=item
   const swell=sin(13*a+.38*x+y*2.5)
   const light=max(0,.64*sin(23*a+seed)+.45*swell+.22*cos(37*a+x*.8))
   const flash=light**4*110
   shade(item,r+flash+11*swell,g+flash+8*swell,b+flash,flash>39?42:swell>.25?126:45)
 }
 for(const item of sunlit){
   const {x,y,r,g,b}=item
   const sun=.98+.042*sin(x*.012+y*.031-2*a)+.015*cos(x*.036-a)
   shade(item,r*sun,g*sun,b*sun)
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
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='hillside.'+name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('#save').onclick=()=>canvas.toBlob(b=>save(b,'png'))
$('#txt').onclick=()=>save(new Blob([new TextDecoder().decode(cells).match(/.{640}/g).join('\n')]),'txt')
const photo=new Image();photo.onload=()=>{build(photo);paint(0);requestAnimationFrame(tick)};photo.src=source

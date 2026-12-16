'use strict'
const $=q=>document.querySelector(q),canvas=$('canvas'),ctx=canvas.getContext('2d')
const {min,max,sin,cos,PI,round,abs}=Math
const cols=640,rows=240,count=cols*rows
const frame=ctx.createImageData(3840,2880),pixels=new Uint32Array(frame.data.buffer)
const sky=new Uint8Array(count),cells=new Uint8Array(count),rgb=new Uint8Array(count*3),mask=[],palette=new Uint8Array(8192)
const ramp='.:;+=ixvrczuwm8#%@',clouds=[]
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
// Silhouette measured in the photographer's coordinates. Feather inside the sky only.
const roof=[[0,656],[75,717],[114,694],[129,675],[186,556],[187,550],[288,339]]
function clearance(x,y){
 if(y>750||x<340)return 0
 let left=0
 for(let k=1;k<roof.length;k++){
   const [a,b]=roof[k-1],[c,d]=roof[k]
   if(y<=c){left=b+(d-b)*(y-a)/(c-a);break}
 }
 return min((x-left)*.64,(286+.682*(x-335)-y)*.8,693+.29*(1144-x)-y)
}
function draw(n,r,g,b,symbol){
 cells[n]=symbol
 if(typeof recordedInk!=="undefined"){recordedInk[n]=r|(g<<8)|(b<<16);recordedStyle[n]=sky[n]}
 const a=mask[symbol]
 let p=(n/cols|0)*46080+n%cols*6,k=0
 const offset=sky[n]?4096:0
 r=r*16+offset;g=g*16+offset;b=b*16+offset
 for(let j=0;j<12;j++,p+=3834)for(let i=0;i<6;i++){
   const m=a[k++]
   pixels[p++]=0xff000000|palette[r+m]|palette[g+m]<<8|palette[b+m]<<16
 }
}
function build(data){
 const el=document.createElement('canvas')
 el.width=12;el.height=12
 const c=el.getContext('2d',{willReadFrequently:true})
 c.font='bold 11px monospace'
 for(const ch of ramp+'|/-\\'){
   c.clearRect(0,0,12,12);c.fillText(ch,0,10)
   mask[ch.charCodeAt(0)]=c.getImageData(0,0,6,12).data.filter((_,i)=>i%4===3).map(a=>a>>4)
 }
 for(let v=0;v<256;v++)for(let a=0;a<16;a++)
   palette[v*16+a]=min(255,v*(.78+.047*a)+a*1.5)
 for(let k=0;k<rgb.length;k++)rgb[k]=parseInt(data.slice(2*k,2*k+2),16)
 for(let v=0;v<256;v++)for(let a=0;a<16;a++)
   palette[4096+v*16+a]=min(255,max(0,(v-180)*1.15+180)*( .874+.027*a)+a*.55)
 let seed=2197
 for(let n=0;n<count;n++){
   const i=n%cols,j=n/cols|0,x=(i+.5)*1144/cols,y=(j+.5)*858/rows
   const edge=clearance(x,y),p=n*3,r=rgb[p],g=rgb[p+1],b=rgb[p+2]
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const grain=seed/4294967296
   sky[n]=edge>6?1:0
   const dx=rgb[p+4]-rgb[p-2],dy=rgb[p+1921]-rgb[p-1919]
   let ch=ramp[min(17,((r+2*g+b)*.016+grain*1.6)|0)]
   if(abs(dx)+abs(dy)>85)ch=abs(dx)>abs(dy)*2?'|':abs(dy)>abs(dx)*2?'-':dx*dy>0?'/':'\\'
   draw(n,r,g,b,ch.charCodeAt(0))
   if(edge>10){
     const f=ease((edge-10)/82)
     clouds.push({n,i,j,grain,f,speed:f*(.77+.48*cos(j*.022)+.21*sin(i*.037+j*.051)),phase:.028*i+.043*j})
   }
 }
}
function sample(i,j,k){
 const p=((j|0)*cols+(i|0))*3+k,a=i%1,b=j%1
 return (rgb[p]*(1-a)+rgb[p+3]*a)*(1-b)+(rgb[p+1920]*(1-a)+rgb[p+1923]*a)*b
}
// Two ages of the same wind field overlap. No backward playback at the loop seam.
function paint(t,raw=false){
 const u=t/30,angle=u*2*PI,mix=ease(u)
 for(let q=0;q<clouds.length;q++){
   const {n,i,j,grain,f,speed,phase}=clouds[q]
   const drift=38*speed,eddy=f*(sin(phase+angle)-sin(phase))*1.8
   const reflect=x=>x>639?1278-x:x
   const ax=reflect(i+drift*u+eddy),bx=reflect(i+drift*(u-1)+eddy)
   const y=abs(j+f*(cos(phase*.7+angle)-cos(phase*.7))*1.1)
   const light=1+f*(.021*(sin(phase*.44+angle)-sin(phase*.44))+.012*(cos(phase-angle*2)-cos(phase)))
   const channel=k=>min(255,round(light*(sample(ax,y,k)*(1-mix)+sample(bx,y,k)*mix)))
   const r=channel(0),g=channel(1),b=channel(2)
   draw(n,r,g,b,cells[n])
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
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='busan.'+name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('#save').onclick=()=>canvas.toBlob(b=>save(b,'png'))
$('#txt').onclick=()=>save(new Blob([new TextDecoder().decode(cells).match(/.{640}/g).join('\n')]),'txt')
build(source);paint(0);requestAnimationFrame(tick)

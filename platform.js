// The only output primitive is a rasterized printable ASCII glyph.
// All distances in the station are in the original photographer's coordinates.
const $=q=>document.querySelector(q),canvas=$('canvas'),ctx=canvas.getContext('2d')
const {sin,cos,abs,max,min,floor,round,pow,PI}=Math
const W=3840,H=2880,C=640,R=240
const frame=ctx.createImageData(W,H),pixels=new Uint32Array(frame.data.buffer)
const cells=new Uint8Array(C*R),glyph=[],lut=new Uint8Array(256*256)
let base,letters,engine
function surface(w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d')
}
function build(data){
 const atlas=surface(6,12)
 atlas.font='bold 10px monospace'
 atlas.textAlign='center'
 for(let code=32;code<=126;code++){
   atlas.clearRect(0,0,6,12);atlas.fillStyle='#fff';atlas.fillText(String.fromCharCode(code),3,9.5)
   const m=atlas.getImageData(0,0,6,12).data
   glyph[code]=Uint16Array.from({length:72},(_,i)=>256*round(max(m[i*4+3],.25*(m[((i+6)%72)*4+3]+m[((i+66)%72)*4+3]))))
 }
 for(let a=0;a<256;a++)for(let v=0;v<256;v++)
   lut[a*256+v]=min(255,5+v*(.105+2.1*pow(a/255,.7)))
 for(let i=0;i<C*R;i++){
   const rgb=parseInt(data.ink.slice(i*3,i*3+3),16)
   stamp(i,data.rows.charCodeAt(i),(rgb>>8)*17,((rgb>>4)&15)*17,(rgb&15)*17)
 }
 base=pixels.slice();letters=cells.slice()
 engine=powerCar()
}
function stamp(i,code,r,g,b){
 cells[i]=code
 if(typeof recordedInk!=="undefined")recordedInk[i]=r|(g<<8)|(b<<16)
 let k=floor(i/C)*W*12+i%C*6
 const mask=glyph[code]
 for(let j=0;j<72;j+=6,k+=W-6)for(let a=j;a<j+6;a++){
   const m=mask[a]
   pixels[k++]=0xff000000|lut[m+r]|lut[m+g]<<8|lut[m+b]<<16
 }
}
// Cross-section map sampled along the two vanishing rails. Never composited as an image.
function powerCar(){
 const c=surface(900,256)
 function path(d,color,line,width=1){
   c.beginPath()
   for(const [op,...args] of d)c[op](...args)
   if(color){c.fillStyle=color;c.fill()}
   if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
 }
 const draw=(s,...args)=>path(s.replaceAll('Z',' Z').split(' ').map(p=>[({M:'moveTo',L:'lineTo',C:'bezierCurveTo',Q:'quadraticCurveTo',Z:'closePath'})[p[0]],...p.slice(1).split(',').map(Number)]),...args)
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function grad(...colors){
   const g=c.createLinearGradient(0,0,0,230)
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 const steel=grad('#737876','#fbffff','#b7c0c6','#ece8dd','#babcb9','#646e79','#292d36')
 const blue=grad('#6c9cdf','#154897','#102b63','#071638','#182639')
 box(94,178,806,42,'#161b23')
 for(const u of [170,226,490,547,737,792]){
   for(const [r,col] of [[23,'#080a11'],[20,'#383f46'],[15,'#191e25'],[6,'#52545a']]){
     c.beginPath();c.arc(u,216,r,0,2*PI);c.fillStyle=col;c.fill()
   }
   box(u-25,201,48,7,'#111922')
   box(u-24,206,49,9,'#20242b')
   box(u-25,215,50,3,'#343941')
   box(u-9,209,18,13,'#141924')
 }
 draw('M2,182 Q16,139,94,85 C163,28,200,6,277,5 L900,5 L900,186 L280,193 Q210,204,185,222 Q56,235,9,207 Q-3,199,2,182',steel,'#292f38',2)
 c.save();c.clip()
 draw('M0,149 C69,148,96,190,178,184 L900,154 L900,237 L0,237',grad('#eeeeef','#abb1b6','#797e83','#303943'),'#535b63')
 draw('M0,164 Q60,161,91,174 Q69,204,10,201Z','#959ea4')
 draw('M60,76 Q135,80,171,93 C222,105,258,62,331,59 L900,58 L900,-8 L52,-8Z',blue)
 draw('M97,75 Q200,3,293,15 L900,15 L900,18 L295,18 Q214,7,97,75','#93bbe9')
 draw('M120,79 Q216,27,270,24 Q204,36,120,79','#5486c5')
 draw('M91,78 L152,81 Q186,49,227,23 Q160,22,91,78','#111b2d','#05142f',4)
 draw('M102,72 L149,75 L207,31 Q160,35,102,72',grad('#e8f3ff','#627789','#152539'))
 draw('M111,73 L166,51 M142,75 L187,54',null,'#101727',2)
 draw('M197,79 Q257,36,299,33 L303,56 Q258,62,218,81Z','#081328','#4875af',2)
 draw('M221,72 L295,38 L296,42Z','#576978')
 draw('M34,128 Q64,101,90,89 Q138,88,160,100 L103,151 Q67,136,34,137Z','#dbdfe0','#737e8b')
 draw('M42,128 L85,96 L94,96 L64,130Z M82,135 L132,96 L151,99 L103,142Z','#263348','#121f36',2)
 draw('M48,126 L87,99 L65,126Z M88,134 L137,101 L113,129 L100,137Z','#fffdea','#bfd9e7',3)
 for(let j=0;j<5;j++)draw('M'+(65+j*3)+',135 L'+(75+j*3)+',124',null,'#56606c',1.5)
 draw('M13,151 Q110,153,116,186 Q123,215,91,225 M159,100 L191,111 L192,211 M254,86 L255,198',null,'#555a5e',1.3)
 draw('M133,193 L175,191 L166,212 L121,215Z',null,'#222932',1.6)
 box(333,19,43,167,'#3d4855');box(335,20,39,163,steel);box(335,20,39,39,blue)
 box(344,30,20,42,'#112337');box(366,94,5,13,'#696f70')
 box(390,11,236,38,'#141e2a')
 for(let i=391;i<626;i+=5)box(i,13,2,35,'#394453')
 for(let i=389;i<626;i+=60)box(i,12,4,37,'#09121d')
 box(395,68,225,78,'#838785');box(397,70,221,74,steel)
 for(let j=0;j<8;j++)box(390,158+j*3,220,1,'#20262d')
 box(637,0,13,205,'#131821');box(653,50,250,60,'#153865')
 for(let i=722;i<900;i+=67){box(i,60,54,38,'#091927');box(i+3,63,48,30,'#7d908b')}
 c.font='bold italic 32px sans-serif';c.fillStyle='#063375';c.fillText('KTX',257,124)
 draw('M303,123 L325,96 L320,106Z','#be302a','#ac2331',2)
 c.font='bold 14px monospace';c.fillStyle='#323b45';c.fillText('412',205,137)
 c.restore()
 return c.getImageData(0,0,900,256).data
}
// A planted foot spends half the stride behind the moving hip. Knees lead the return.
function walker(x0,speed,h,phase,coat,bag,t){
 const x=x0+t*speed,y=484+x*.044,s=h*(.8+x*.00022),d=speed<0?-1:1
 const a=phase+PI*t*abs(speed)/(s*41),bob=1.6*cos(a*2)
 function stroke(u,v,p,q,r,ink){
   const A=x+d*u*s,B=y+v*s,D=(p-u)*s*d,E=(q-v)*s,F=D*D+E*E||1
   for(let j=max(0,floor((min(B,B+E)-r*s)*R/928));j<min(R,(max(B,B+E)+r*s)*R/928);j++)
   for(let i=max(0,floor((min(A,A+D)-r*s)*C/1236));i<min(C,(max(A,A+D)+r*s)*C/1236);i++){
     const X=(i+.5)*1236/C,Y=(j+.5)*928/R
     if((X>248&&X<358&&Y>405)||(X>205&&X<219&&Y>405)||(X>540&&X<546&&Y>406))continue
     if(Y>467&&((Y<476||i%6===0)&&X>649&&X<825||X>868&&X<1009&&(Y<472||i%6===0)||X>1027&&X<1128&&(Y<487||i%6===0)))continue
     const k=max(0,min(1,((X-A)*D+(Y-B)*E)/F))
     if((X-A-k*D)**2+(Y-B-k*E)**2<(s*r)**2)stamp(j*C+i,ink>60?43:77,ink,ink+4,ink+11)
   }
 }
 stroke(-16,-1,14,-1,2,46)
 for(let m of [-1,1]){
   const f=m*sin(a),lift=max(0,m*cos(a)),ank=-20*f,foot=-4-11*lift
   stroke(0,-46+bob,ank*.5+9*lift,-25,5,21)
   stroke(ank*.5+9*lift,-25,ank,foot,4,17)
   stroke(ank-1,foot,ank+7,foot+1,2.9,10)
 }
 if(bag){stroke(-17,-43,-31,-20,1.8,28);stroke(-34,-21,-38,-8,8,38);stroke(-40,-3,-39,-3,3,15)}
 stroke(1,-74+bob,0,-48+bob,11,coat)
 stroke(3,-91+bob,3,-86+bob,8,16);stroke(8,-88+bob,9,-85+bob,3,65)
 stroke(-2,-71+bob,-7,-53+bob,8,coat)
 const arm=bag?-16:16*sin(a)
 stroke(0,-72+bob,arm*.65,-57+bob,4,coat+10)
 stroke(arm*.65,-57+bob,arm,-43+bob-abs(arm)*.22,3.7,coat+6)
}
const ramp='.:;-~!+ilxurjcfXYU0OZ8MW#%@'
function paint(t,raw=false){
 pixels.set(base);cells.set(letters)
 walker(113,34,.94,1,34,true,t)
 walker(635,-24,1.03,4,21,false,t)
 walker(834,29,.88,2,50,false,t)
 walker(1190,-36,.98,0,23,true,t)
 walker(1075,-27,.91,3,47,false,t)
 const nose=209+1080*max(0,1-(t-1.9)/25)**1.78
 for(let i=max(0,floor(nose*C/1236));i<C;i++){
   const x=(i+.5)*1236/C,u=floor((x-nose)*1.41*1309/(1100+nose)/(1+x/1100))
   if(u<0||u>=900)continue
   const roof=375-x*.09,scale=1+x/850
   for(let j=floor(roof*R/928);j<R;j++){
     const v=floor(((j+.5)*928/R-roof)/scale)
     if(v<0)continue
     if(v>=250)break
     const k=(v*900+u)*4
     if(engine[k+3]<120){
       if(v>218&&v<241&&u>48)stamp(j*C+i,58,16,18,22)
       continue
     }
     const glint=sin(x*.019+v*.021)**16
     const glow=max(0,1-((u-107)**2+(v-122)**2)/600)**3
     const light=.86+.13*glint+glow*.78+.11*max(0,1-u/200)
     const r=min(255,round(engine[k]*light)),g=min(255,round(engine[k+1]*light)),b=min(255,round(engine[k+2]*light+3))
     const diff=abs(engine[k+1]-engine[k+5])
     const code=diff>60?47:ramp.charCodeAt(floor((r+g*2+b)*ramp.length/1024))
     stamp(j*C+i,code,r,g,b)
   }
 }
 if(raw===true)return frame.data
 ctx.putImageData(frame,0,0);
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
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='platform.'+name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('#save').onclick=()=>canvas.toBlob(b=>save(b,'png'))
$('#txt').onclick=()=>save(new Blob([new TextDecoder().decode(cells).match(/.{640}/g).join('\n')]),'txt')
build(source);paint(0);requestAnimationFrame(tick)

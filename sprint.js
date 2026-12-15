'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d')
const {sin,cos,max,min,abs,exp,floor,round}=Math
const W=180,H=180,N=360,letters=[],ink=new Uint32Array(W*H)
let cells,parts,back
const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const at=(x,y)=>min(359,max(0,floor(x)))+360*min(359,max(0,floor(y)))
const rand=i=>abs(sin(i*453.1)*645.31%1)
const words=new Map()
const stride=canvas.width,cw=stride/W,ch=canvas.height/H
const frame=ctx.createImageData(stride,canvas.height),bits=new Uint32Array(frame.data.buffer)
const paper=0xff140b06
const key=(letter,color)=>letter.charCodeAt(0)*16777216+color
// Rasterize only real ASCII glyphs. Every cell has the very same dark backing.
function glyph(code){
 let mask=words.get(code)
 if(mask)return mask
 ctx.clearRect(0,0,cw,ch)
 ctx.fillStyle='white';ctx.font='bold '+(ch*1.14)+'px monospace';ctx.textBaseline='alphabetic'
 ctx.fillText(String.fromCharCode(code),0,ch*.82,cw)
 const a=ctx.getImageData(0,0,cw,ch).data
 mask=[]
 for(let k=3;k<a.length;k+=4)if(a[k]>12)mask.push(((k>>2)%cw)+floor((k>>2)/cw)*stride,a[k])
 words.set(code,mask);return mask
}
function display(){
 bits.fill(paper)
 for(let n=0;n<W*H;n++){
  const val=ink[n],code=val>>>24
  letters[n]=String.fromCharCode(code)
  const m=glyph(code),o=floor(n/W)*ch*stride+n%W*cw
  const r=(val>>16)&255,g=(val>>8)&255,b=val&255
  for(let k=0;k<m.length;k+=2){
   const a=min(255,m[k+1]*1.85)
   bits[o+m[k]]=0xff000000|((r*a)>>8)|(((g*a)>>8)<<8)|(((b*a)>>8)<<16)
  }
 }
 ctx.putImageData(frame,0,0)
}
function build(text){
 cells=new Uint32Array(N*N);parts=new Uint8Array(N*N)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const n=j*N+i,color=parseInt(text.ink[j].slice(i*3,i*3+3),16)
  const bright=a=>min(255,round(19*a+10))
  cells[n]=key(text.chars[j][i],(bright(color>>8)<<16)|(bright((color>>4)&15)<<8)|bright(color&15))
  parts[n]=Number(text.mask[j][i])
 }
 back=cells.slice()
 for(let n=0;n<cells.length;n++)if(parts[n]){
  const x=n%N,y=floor(n/N),jitter=(n*13%7)-3
  const u=y>226?((x*11%54)+236):y>160?((x*7%31)+316):((x*5%47)+294)
  back[n]=cells[at(u,y+jitter*.36)]
 }
}
function type(x,y,line,color){
 x=round(x);y=round(y)
 if(y<0||y>=H)return
 for(let k=0;k<line.length;k++)if(x+k>=0&&x+k<W&&line[k]!==' ')ink[y*W+x+k]=key(line[k],color)
}
function jet(t){
 const u=smooth((t-23.5)/6.3),x=34+130*u,y=155-137*u
 const scale=1+smooth((t-25)/2)*2
 for(const side of [-1,1])for(let k=0;k<155;k++){
  const w=round(1+k*.036)
  type(x-k+side*scale*2+sin(k*.075)*.55,y+k+side*scale,'~'.repeat(w),0xb2ebff)
  type(x-k+side*scale*2,y+k+side*scale,'@'.repeat(max(1,w-1)),0xffffff)
 }
 const plane=['             /#','            /@/','          /@@/',' _______/@@/','  \\\\######/','       /@@#','      /@/|#','  ___/@/ |#','   /##/  |#','  / /    |/']
 plane.forEach((line,j)=>{
  const s=round(scale)
  for(let i=0;i<s;i++)type(x-7*s,y+(j-5)*s+i,line.split('').map(a=>a.repeat(s)).join(''),0xfffbdf)
 })
}
function paint(t){
 t%=30
 const go=smooth((t-1.65)/.85),fall=smooth((t-6.55)/.9)-smooth((t-9.4)/2.15)
 const step=(t-1.7)*11.6+max(0,t-13)*1.6,beat=sin(step),lift=cos(step)
 const run=go*(1-fall)*(1-smooth((t-18.6)/1.75))
 const arrival=.52+.21*smooth((t-1.65)/5)+.27*smooth((t-11)/9)+.35*smooth((t-21)/2)
 const ground=253+51*smooth((t-2)/18)+44*smooth((t-21)/2)
 const tilt=smooth((t-22)/3.4),focus=smooth((t-18)/2.5)
 const cam=1+.23*(1-go)+.36*fall+.28*smooth((t-14)/2)*(1-smooth((t-16.3)/2.5))+.45*tilt
 const cy=180+fall*42-tilt*310
 const cx=180+sin(t*2.4)*run*7+tilt*24
 const h=1-.56*fall-.14*(1-go),bounce=run*abs(lift)*4
 const tick=t*4
 for(let j=0;j<H;j++){
  const y=(j*2-180)/cam+cy
  const baseY=(y-ground)/arrival+303+bounce
  const bodyY=(baseY-303)/h+303
  const roll=fall*.27+run*beat*.035
  for(let i=0;i<W;i++){
   const x=(i*2-180)/cam+cx
   let u=x,v=y
   if(y<87&&x>94){
    u+=t*.73*clamp((87-y)/18)
    v+=1.6*sin(x*.042+t*.5)
   }else if(y<100){u+=sin(y*.21+t*3)*1.7}
   if(y>120&&y<245&&(x<104||x>288)){
    v+=sin(t*6+x*.22)*2.4+sin(t*9+x*.04)*1.4
   }
   if(v>305&&v<353&&u<186&&ground<300)u=210+u*.68
   let val=back[at(u,v)]
   if(y<0){
    const wave=sin(x*.034+t*.24)+cos(y*.087+t*.12)+.26*sin(x*.09+y*.092)
    const edge=(y+70)*.017+wave
    val=edge>1.35?key('@',0xe8f8ff):edge>.96?key('8',0x9edcff):key('x',0x3899ff)
   }
   if(y>241&&y<312&&t<2.65&&abs(y-255-(t-1.6)*go*75)<1.8)val=key('=',0xfff8e7)
   const dx=(x-180)/arrival
   const bx=180+dx+(bodyY-238)*roll
   const by=bodyY-dx*roll
   let sx=bx,sy=by
   if(by<144) sx+=sin(t*8+bx*.5)*clamp((144-by)/20)*1.8
   if(by>207){
    const inner=abs(dx)<28
    const a=clamp((by-208)/44),sign=inner?1:-1
    sy+=a*(run*sign*beat*7+run*max(0,sign*lift)*13)
    if(!inner)sx+=a*(dx<0?-1:1)*(beat*run*6-12*fall)
   }
   const index=at(sx,sy)
   if(sx>=0&&sx<N&&sy>=0&&sy<N&&parts[index])val=cells[index]
   ink[j*W+i]=val
  }
 }
 // All moving details are typed into the same grid, including the ribbon.
 if(t>15&&t<22.5){
  const split=smooth((t-20.9)/.74)
  for(let i=0;i<W;i++){
   if(abs(i-90)<split*92)continue
   const y=176-72*smooth((t-15)/4.85)-.00085*(i-80)**2+sin(i*.08+t*6)*(1+split*6)+22*split
   type(i,y,'#',0xff3848);type(i,y+1,'@',0xf62039);type(i,y+2,'=',0xff8790)
  }
 }
 for(let k=1;k<120;k++){
  const a=(rand(k)+t*(.36+rand(k+9)))%1
  if(t>1.75&&t<22.6){
   const spread=20+fall*40+run*14
   type(90+(rand(k+4)-.5)*spread*2,(ground-cy)*cam/2+90-a*spread*.73,a>.55?'.':'+',0xfff2cd)
  }
  if(t>20.95&&t<24.2){
   const age=t-20.95
   type(rand(k)*180+age*8,100-age*rand(k+7)*110+age*age*27,'+/~*'[k%4],[0xff4e47,0xffde50,0xfefff0,0x31edff][k%4])
  }
 }
 if(t>=23.5)jet(t)
 display()
}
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
build(source);ready=true;render();requestAnimationFrame(loop)
$('#play').onclick=()=>{playing=!playing;render()};
$('#wind').oninput=render;
function download(data,name){
  if(!data)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(data);a.download='sprint.'+name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('#save').onclick=()=>canvas.toBlob(blob=>download(blob,'png'));
$('#txt').onclick=()=>download(new Blob([letters.join('').match(/.{180}/g).join('\n')],{type:'text/plain'}),'txt');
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

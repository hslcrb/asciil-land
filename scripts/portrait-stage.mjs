import assert from 'node:assert/strict'

export function portraitStage(width,height,{anchorX=.5,anchorY=.5}={}){
 assert(height>width&&width>0)
 assert([anchorX,anchorY].every(v=>v>=0&&v<=1))
 const scale=Math.max(1080/width,1206/height)
 const even=n=>2*Math.round(n/2)
 const w=even(width*scale),h=even(height*scale)
 const x=even((1080-w)*anchorX),y=even((1206-h)*anchorY)
 assert(x<=0&&y<=0&&x+w>=1080&&y+h>=1206)
 const shade=[[0,.86],[220,.72],[330,.65],[450,.24],[564,0]]
 const stops=shade.map(([pos,alpha])=>'rgba(11,11,12,'+alpha+') '+pos/10.8+'cqw')
 const css=`
 section{grid-row:1/3;display:block;position:relative;min-height:0}
 section canvas{position:absolute;max-height:none;width:${w/10.8}cqw;height:${h/10.8}cqw;left:${x/10.8}cqw;top:${y/10.8}cqw}
 section::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(${stops.join(',')});opacity:var(--heading,1)}
 main h1{z-index:2;opacity:var(--heading,1);text-shadow:0 2px 12px #0005}`
 return {kind:'portrait',css,onFrame:'',dissolve:'',w,h,x,y,
   fit:'scale='+w+':'+h+',crop=1080:1206:'+(-x)+':'+(-y)+',pad=1080:1920:0:0',
   composite:'[v][still]overlay=0:0',
   background(p){
     const wash=p.createLinearGradient(0,0,0,1206)
     for(const [pos,a] of shade)wash.addColorStop(pos/1206,'rgba(11,11,12,'+a+')')
     p.fillStyle=wash
     p.fillRect(0,0,1080,1206)
   }
 }
}

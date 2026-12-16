import {GlobalFonts,createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
for(const key of ['L','M','B']){
 assert(GlobalFonts.registerFromPath('fonts/Busan'+key+'.woff2','BusanDandiGothic'))
}
const ctx=createCanvas(1,1).getContext('2d')
export function fitTitle(name){
 const title='《'+name.trim()+'》'
 const units=Array.from(new Intl.Segmenter('ko',{granularity:'grapheme'}).segment(title),s=>s.segment)
 // Keep the title inside the central band, away from the top and the action rail.
 for(let size=65;size>=10;size--){
   ctx.font='700 '+size+'px BusanDandiGothic'
   const width=t=>ctx.measureText(t).width
   const n=Math.min(units.length,Math.floor(126/(size*1.18)))
   if(n===0||width(title)>760*n)continue
   const rows=[]
   let line=''
   for(const unit of units){
     if(width(line+unit)>760){
       const at=line.lastIndexOf(' ')
       if(at>line.length*.57){rows.push(line.slice(0,at));line=line.slice(at+1)}
       else {rows.push(line);line=''}
     }
     line+=unit
   }
   if(line==='》'&&rows.length){
     const tail=Array.from(rows.pop())
     line=tail.pop()+line
     rows.push(tail.join(''))
   }
   rows.push(line)
   if(rows.length>n||rows.some(s=>width(s)>760))continue
   return {rows,size,leading:size*1.18,center:322}
 }
 throw Error('Title exceeds the safe area: '+name)
}
export function scrollPlan(count,seconds){
 assert(count>0&&seconds>0)
 const fps=30,frames=Math.round(seconds*fps)
 const line=44,view=624,distance=Math.max(0,count*line-view)
 const duration=(frames-1)/fps
 assert(duration>0 && distance/(frames-1)<line*.88,'Scroll skips rows')
 return {line,top:0,view,distance,duration,frames,fps}
}
// Integrate smoothstep velocity. No stationary lead-in or abrupt speed change.
export function scrollOffset(plan,time){
 const t=Math.max(0,Math.min(1,time/plan.duration))
 const ramp=.12,edge=.22,u=Math.min(t,1-t),x=u/ramp
 const area=u<ramp?edge*u+(1-edge)*ramp*(x**3-.5*x**4):u-(1-edge)*ramp/2
 const progress=area/(1-(1-edge)*ramp)
 return plan.distance*(t<.5?progress:1-progress)
}

// Canonical coordinates shared by the 1080×1920 film and the HTML player.
export function stageLayout(width,height,options={}){
 assert(width>0&&height>0)
 const cover=width*3<=height*4
 const top=cover?0:396,box=1206-top
 const scale=(cover?Math.max:Math.min)(1080/width,box/height)
 const even=n=>2*Math.round(n/2)
 const w=even(width*scale),h=even(height*scale)
 const {anchorX=.5,anchorY=.5,handoff}=options
 assert([anchorX,anchorY].every(v=>v>=0&&v<=1))
 const x=even((1080-w)*anchorX),y=top+even((box-h)*anchorY)
 if(cover)assert(x<=0&&y<=0&&x+w>=1080&&y+h>=1206)
 if(handoff)assert(cover&&handoff[0]>=0&&handoff[1]>handoff[0])
 const shade=cover?[[0,.86],[220,.72],[330,.65],[450,.24],[564,0]]:[]
 return {cover,x,y,w,h,shade,handoff}
}
export function stageCSS(layout){
 if(!layout.cover)return ''
 const {x,y,w,h,shade}=layout
 const stops=shade.map(([pos,alpha])=>'rgba(11,11,12,'+alpha+') '+pos/10.8+'cqw')
 return `
 section{grid-row:1/3;display:block;position:relative;min-height:0}
 section canvas{position:absolute;max-height:none;width:${w/10.8}cqw;height:${h/10.8}cqw;left:${x/10.8}cqw;top:${y/10.8}cqw}
 section::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(${stops.join(',')});opacity:var(--heading,1)}
 main h1{z-index:2;opacity:var(--heading,1);text-shadow:0 2px 12px #0005}`
}

// Only the catalogue name may enter the heading. Scene fonts stay in the canvas.
export function studioTitle(work){
 const name=work.title
 assert(typeof name==='string'&&name.trim()===name&&name.length>0&&!/[《》\r\n\u2028\u2029]/u.test(name),
   'Expected a plain, unwrapped title for '+work.slug)
 for(const fields of [work,work.studio||{}]){
   for(const key of Object.keys(fields)){
     if(fields===work&&key==='title')continue
     assert(!/^(title|heading)/i.test(key),'Forbidden heading override '+work.slug+'.'+key)
   }
 }
 const plan=fitTitle(name)
 return {...plan,font:'700 '+plan.size+'px BusanDandiGothic'}
}

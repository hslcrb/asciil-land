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

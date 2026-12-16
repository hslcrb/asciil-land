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
 const hold=Math.min(.85,seconds*.075)
 const line=44,top=154,view=624
 const distance=Math.max(0,(count-1)*line-44)
 const start=hold,end=seconds-hold
 // Every row must pass through the fully lit band in at least one frame.
 assert(distance/((end-start)*fps)<view-280,'Code too long for the available frames')
 return {line,top,view,distance,start,end,frames,fps}
}
export function scrollOffset(plan,t){
 return plan.distance*Math.min(1,Math.max(0,(t-plan.start)/(plan.end-plan.start)))
}

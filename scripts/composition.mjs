import {GlobalFonts,createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
for(const key of ['L','M','B']){
 assert(GlobalFonts.registerFromPath('fonts/Busan'+key+'.woff2','BusanDandiGothic'))
}
const ctx=createCanvas(1,1).getContext('2d')
export function fitTitle(name){
 const title='《'+name.trim()+'》'
 // Measure the complete heading, including both book title marks.
 let size=65
 for(let attempt=0;attempt<8;attempt++){
   const font='700 '+size+'px BusanDandiGothic'
   ctx.font=font
   const width=ctx.measureText(title).width
   if(width<=760)return {text:title,size,font,width,center:322}
   size*=758/width
 }
 throw Error('Cannot measure title: '+name)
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
 return fitTitle(name)
}

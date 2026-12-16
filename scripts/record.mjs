// Collect the final character commands. Neither a bitmap nor the input photograph
// is passed to the postprocessor.
import {createHash} from 'node:crypto'
export function recorder(work,screen){
 const ctx=screen.getContext('2d'),extra=[],frames=[]
 const cols=work.columns??640,rows=screen.height/12,size=cols*rows
 const ink=new Uint32Array(size),styles=new Uint8Array(size)
 const original=ctx.fillText.bind(ctx)
 // Decorations between grid cells (hair, wind and falling leaves).
 if(!work.textGrid)ctx.fillText=function(text,x,y,...args){
   if(work.slug!=='postcard'||text.length>1){
     const m=ctx.getTransform()
     extra.push([text,ctx.fillStyle,Math.round(ctx.globalAlpha*255),parseInt(ctx.font.match(/[0-9]+/)[0]),...[m.a,m.b,m.c,m.d,m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f].map(v=>+v.toFixed(3))])
   }
   return original(text,x,y,...args)
 }
 const hash=createHash('sha256')
 let background
 function capture(chars){
   const symbols=Array.isArray(chars)?Buffer.from(chars.join(''),'ascii'):Buffer.from(chars)
   if(symbols.length!==size||/[^ -~]/.test(symbols.toString('latin1')))throw Error('Invalid ASCII frame')
   hash.update(symbols)
   frames.push({symbols,ink:ink.slice(),extra:extra.splice(0)})
 }
 return {ink,styles,capture,save(){background=ink.slice()},reset(){if(background)ink.set(background)},
   finish(){
     const digest=hash.digest('hex')
     return {cols,rows,frames,styles,digest}
   }}
}

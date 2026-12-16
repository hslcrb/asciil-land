import {createCanvas} from '@napi-rs/canvas'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {binary} from './render.mjs'
import {scrollOffset} from './composition.mjs'
import fs from 'node:fs'

// Cache short strips so long programs never need a giant canvas.
function codeFrames(lines,plan){
 const {line,top,view}=plan
 const stride=1080*4,tileRows=36,tileHeight=tileRows*line,cache=new Map()
 const blank=Buffer.alloc(stride*view,Buffer.from([11,11,12,255]))
 function tile(index){
   if(cache.has(index))return cache.get(index)
   const paper=createCanvas(1080,tileHeight),c=paper.getContext('2d')
   c.fillStyle='#0b0b0c';c.fillRect(0,0,1080,tileHeight)
   lines.slice(index*tileRows,(index+1)*tileRows).forEach(({num,spans},i)=>{
     const y=33+i*line
     c.textAlign='right';c.font='300 23px LxgwMunhaeMono'
     c.fillStyle='rgba(225,225,232,.38)';c.fillText(String(num),81,y)
     c.textAlign='left';c.font='400 32px LxgwMunhaeMono'
     for(const {text,color,x} of spans){c.fillStyle=color;c.fillText(text,110+x,y)}
   })
   const data=Buffer.from(paper.data())
   cache.set(index,data);cache.delete(index-2)
   return data
 }
 return t=>{
   const start=Math.round(scrollOffset(plan,t))-top
   const frame=Buffer.from(blank)
   for(let y=Math.max(0,start);y<Math.min(lines.length*line,start+view);){
     const offset=y%tileHeight,len=Math.min(view+start-y,tileHeight-offset)
     tile(Math.floor(y/tileHeight)).copy(frame,(y-start)*stride,offset*stride,(offset+len)*stride)
     y+=len
   }
   return frame
 }
}
export async function film(file,id,seconds,title,plan,lines,attribution,stage){
 const panel=createCanvas(1080,1920),p=panel.getContext('2d')
 if(stage.cover){
   const wash=p.createLinearGradient(0,0,0,1206)
   for(const [y,a] of stage.shade)wash.addColorStop(y/1206,'rgba(11,11,12,'+a+')')
   p.fillStyle=wash;p.fillRect(0,0,1080,1206)
 }else{
   p.fillStyle='#0b0b0c';p.fillRect(0,0,1080,1920)
 }
 p.fillStyle='#f0eff1';p.textAlign='center';p.textBaseline='middle'
 const bracket='700 '+title.size+'px BusanDandiGothic'
 title.rows.forEach((text,i)=>{
   const y=title.center+(i-(title.rows.length-1)/2)*title.leading
   p.font=bracket
   if(title.face!=='Fraunces')return p.fillText(text,516,y)
   const sign=i?'》':'《',body=text.replace(sign,'')
   const b=p.measureText(sign).width,side=i?1:-1
   p.font=i?'67px FrauncesSoft':'54px FrauncesItalic'
   const width=p.measureText(body).width
   if(width+b>760)throw Error('Title exceeds reserved width')
   p.fillText(body,516-side*b/2,y)
   p.font=bracket;p.fillText(sign,516+side*width/2,y)
 })
 const fade=createCanvas(1080,plan.view),f=fade.getContext('2d'),g=f.createLinearGradient(0,0,0,plan.view)
 for(const [n,a] of [[0,1],[.07,1],[.30,0],[.70,0],[.93,1],[1,1]])g.addColorStop(n,'rgba(11,11,12,'+a+')')
 f.fillStyle=g;f.fillRect(0,0,1080,plan.view)
 const tmp=[panel,fade].map((cv,i)=>{const name='.studio-'+i+'.png';fs.writeFileSync(name,cv.toBuffer('image/png'));return name})
 const out='public/'+id+'-studio.mp4',fps=String(plan.fps)
 try{
   const {w,h,x,y,handoff}=stage
   const fit=stage.cover?'scale='+w+':'+h+',crop=1080:1206:'+(-x)+':'+(-y)+',pad=1080:1920:0:0':'scale='+w+':'+h
   const dissolve=handoff?',format=rgba,fade=out:st='+handoff[0]+':d='+(handoff[1]-handoff[0]).toFixed(3)+':alpha=1':''
   const composite=stage.cover?'[v][still]overlay=0:0':'[still][v]overlay='+x+':'+y
   const graph='[0:v]'+fit+',setsar=1,fps='+fps+',eq=saturation=1-0.36*exp(-1.6*t):eval=frame,fade=in:d=1.35,fade=out:st='+(seconds-1.1)+':d=1.1[v];[1:v]loop=loop=-1:size=1:start=0'+dissolve+'[still];'+composite+'[main];[main][3:v]overlay=0:1206[page];[page][2:v]overlay=0:1206,format=yuv420p[out]'
   const proc=spawn(binary,['-loglevel','error','-y','-i',file,...tmp.flatMap(name=>['-framerate',fps,'-i',name]),'-f','rawvideo','-s','1080x'+plan.view,'-pix_fmt','rgba','-r',fps,'-i','pipe:0','-filter_complex_threads','2','-filter_complex',graph,'-map','[out]','-map','0:a','-t',String(seconds),'-c:a','copy',...(attribution?['-metadata','comment='+attribution]:[]),'-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-maxrate',Math.floor(135000/seconds)+'k','-bufsize','4000k','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']})
   const done=once(proc,'close'),getFrame=codeFrames(lines,plan)
   for(let i=0;i<plan.frames;i++){
     if(!proc.stdin.write(getFrame(i/plan.fps)))await once(proc.stdin,'drain')
   }
   proc.stdin.end()
   if((await done)[0]!==0||fs.statSync(out).size>25*1024*1024)throw Error('Vertical export failed '+id)
 }finally{for(const path of tmp)fs.unlinkSync(path)}
}

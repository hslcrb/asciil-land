import {lettering} from './lettering.mjs'
import {input} from './input.mjs'
import {fitTitle,scrollPlan,scrollOffset,stageLayout,stageCSS} from './composition.mjs'
import {film} from './vertical.mjs'
import {prepare} from './source.mjs'
import fs from 'node:fs'
import {loadImage} from '@napi-rs/canvas'
import {execFileSync} from 'node:child_process'
import exifr from 'exifr'
import {binary} from './render.mjs'
const read=p=>fs.readFileSync(p,'utf8')
const write=(p,s)=>{fs.mkdirSync(p.slice(0,p.lastIndexOf('/')),{recursive:true});fs.writeFileSync(p,s)}
export async function original(w){
 if(w.publishOriginal===false)return null
 const file=w.original||fs.readdirSync('originals').find(p=>p.startsWith(w.slug+'.'))
 if(!file||!/^[-\w]+\.(png|jpe?g|webp)$/i.test(file))throw Error('Original required for '+w.slug)
 const path='originals/'+file,buf=fs.readFileSync(path)
 const img=await loadImage(buf)
 let data=buf
 if(buf.toString('ascii',8,12)==='WEBP'){
   data=null
   for(let i=12;i+8<=buf.length;){
     const length=buf.readUInt32LE(i+4)
     if(buf.toString('ascii',i,i+4)==='EXIF'){
       data=buf.subarray(i+8,i+8+length)
       if(data.toString('ascii',0,4)==='Exif')data=data.subarray(6)
       break
     }
     i+=8+length+(length%2)
   }
 }
 if(buf.toString('ascii',1,4)==='PNG'){
   data=null
   for(let i=8;i+12<=buf.length;){
     const length=buf.readUInt32BE(i)
     if(buf.toString('ascii',i+4,i+8)==='eXIf'){data=buf.subarray(i+8,i+8+length);break}
     i+=12+length
   }
 }
 const tags=data&&await exifr.parse(data,{reviveValues:false,translateValues:true,mergeOutput:true,icc:false,xmp:false,iptc:false})
 const exif=Object.entries(tags||{}).filter(([k,v])=>!['ExifOffset','GPSInfo','MakerNote','UserComment','SerialNumber','LensSerialNumber'].includes(k)&&['string','number','boolean'].includes(typeof v))
 write('public/'+path,buf)
 return {path:'/'+path,width:img.width,height:img.height,size:buf.length,exif}
}
export async function edition(w,file,live,skipFilm,art){
 const id=w.slug,seconds=w.seconds??30
 const audio=execFileSync(binary,['-loglevel','error','-i',file,'-vn','-c:a','copy','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{maxBuffer:8000000}).toString('base64')
 const {js,source,lines,height,width}=await prepare(w,live,audio,art)
 write('public/code/'+id+'.js',js)
 const fonts=['Light','Regular','Medium'].map((name,index)=>{
   const bytes=fs.readFileSync('fonts/'+name+'.woff2')
   return "@font-face{font-family:LxgwMunhaeMono;src:url(data:font/woff2;base64,"+bytes.toString('base64')+") format('woff2');font-weight:"+(300+index*100)+";font-display:swap}"
 }).join('\n')
 const title=fitTitle(w.title),plan=scrollPlan(lines.length,seconds)
 const stage=stageLayout(+width,+height,w.studio)
 if(stage.handoff)plan.handoff=stage.handoff
 title.face=w.titleFace
 if(w.titleRows){
   if(w.titleRows.join(' ')!==w.title)throw Error('Title mismatch')
   Object.assign(title,{rows:['《'+w.titleRows[0],w.titleRows[1]+'》'],size:54,leading:60})
 }
 const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const dandi=['L','M','B'].map((key,index)=>{
   const bytes=fs.readFileSync('fonts/Busan'+key+'.woff2')
   return "@font-face{font-family:BusanDandiGothic;src:url(data:font/woff2;base64,"+bytes.toString('base64')+") format('woff2');font-weight:"+(300+index*200)+";font-display:swap}"
 }).join('\n')
 const heading=w.titleFace==='Fraunces'?
   '《<span class="salute">'+escape(w.titleRows[0])+'</span><br><span class="nameplate">'+escape(w.titleRows[1])+'</span>》':
   title.rows.map(escape).join('<br>')
 const fields={COVER:stage.cover,STAGE:stageCSS(stage),TITLE:escape(w.title),HEADING:heading,SIZE:title.size/10.8,PLAN:JSON.stringify(plan),OFFSET:scrollOffset.toString(),H:height,W:width,D:seconds,AUDIO:audio,DATA:input(w.image),ENGINE:source,LINES:JSON.stringify(lines).replaceAll('<','\\u003c'),FONTS:fonts+dandi+lettering(w),LICENSE:(w.attribution||'')+'\n'+read('fonts/OFL.txt')+'\n'+read('fonts/Busan-LICENSE.txt')}
 const html=read('scripts/studio.html').replace(/__([A-Z]+)__/g,(_,key)=>fields[key])
 write('public/studio/'+id+'.html',html)
 if(!skipFilm)await film(file,id,seconds,title,plan,lines,w.attribution,stage)
}

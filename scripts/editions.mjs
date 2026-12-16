import {prepare} from './source.mjs'
import fs from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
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
 const exif=Object.entries(tags||{}).filter(([k,v])=>!['ExifOffset','GPSInfo','MakerNote','UserComment'].includes(k)&&['string','number','boolean'].includes(typeof v))
 write('public/'+path,buf)
 return {path:'/'+path,width:img.width,height:img.height,size:buf.length,exif}
}
export async function edition(w,file,live,skipFilm=false){
 const id=w.slug,seconds=w.seconds??30
 const audio=execFileSync(binary,['-loglevel','error','-i',file,'-vn','-c:a','copy','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{maxBuffer:8000000}).toString('base64')
 const {js,source,lines,height,width}=await prepare(w,live,audio)
 write('public/code/'+id+'.js',js)
 const fonts=['Light','Regular','Medium'].map((name,index)=>{
   const bytes=fs.readFileSync('fonts/'+name+'.woff2')
   return "@font-face{font-family:LxgwMunhaeMono;src:url(data:font/woff2;base64,"+bytes.toString('base64')+") format('woff2');font-weight:"+(300+index*100)+";font-display:swap}"
 }).join('\n')
 const fields={TITLE:w.title,H:height,W:width,D:seconds,AUDIO:audio,DATA:read(w.image),ENGINE:source,LINES:JSON.stringify(lines).replaceAll('<','\\u003c'),FONTS:fonts,LICENSE:read('fonts/OFL.txt')}
 const html=read('scripts/studio.html').replace(/__([A-Z]+)__/g,(_,key)=>fields[key])
 write('public/studio/'+id+'.html',html)
 if(skipFilm)return
 const paper=createCanvas(1080,Math.max(702,lines.length*49+20)),c=paper.getContext('2d')
 c.fillStyle='#0b0b0c';c.fillRect(0,0,1080,paper.height)
 lines.forEach(({num,spans},i)=>{
   const y=38+i*49
   c.textAlign='right';c.font='300 23px LxgwMunhaeMono'
   c.fillStyle='rgba(225,225,232,.38)';c.fillText(String(num),81,y)
   c.textAlign='left';c.font='400 32px LxgwMunhaeMono'
   for(const {text,color,x} of spans){c.fillStyle=color;c.fillText(text,110+x,y)}
 })
 const panel=createCanvas(1080,1920),p=panel.getContext('2d')
 p.fillStyle='#0b0b0c';p.fillRect(0,0,1080,1920)
 const fade=createCanvas(1080,702),f=fade.getContext('2d'),g=f.createLinearGradient(0,0,0,702)
 for(const [n,a] of [[0,1],[.14,0],[.8,0],[1,1]])g.addColorStop(n,'rgba(11,11,12,'+a+')')
 f.fillStyle=g;f.fillRect(0,0,1080,702)
 const tmp=[panel,paper,fade].map((cv,i)=>{const name='.studio-'+i+'.png';fs.writeFileSync(name,cv.toBuffer('image/png'));return name})
 const out='public/'+id+'-studio.mp4'
 try{
   const graph='[0:v]scale=1080:1152:force_original_aspect_ratio=decrease,setsar=1,eq=saturation=1-0.36*exp(-1.6*t):eval=frame,fade=in:d=1.35,fade=out:st='+(seconds-1.1)+':d=1.1[v];[1:v]loop=loop=-1:size=1:start=0[still];[still][v]overlay=(W-w)/2:(1152-h)/2:shortest=1[main];[2:v]loop=loop=-1:size=1:start=0,crop=1080:702:0:(ih-oh)*t/'+seconds+'[scroll];[main][scroll]overlay=0:1152[page];[page][3:v]overlay=0:1152,format=yuv420p[out]'
   execFileSync(binary,['-loglevel','error','-y','-i',file,...tmp.flatMap(name=>['-framerate',String(w.fps||15),'-i',name]),'-filter_complex_threads','2','-filter_complex',graph,'-map','[out]','-map','0:a','-t',String(seconds),'-c:a','copy','-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-maxrate',Math.floor(140000/seconds)+'k','-bufsize','4000k','-movflags','+faststart',out],{stdio:'inherit'})
   if(fs.statSync(out).size>25*1024*1024)throw Error('Studio film too large')
 }finally{for(const path of tmp)fs.unlinkSync(path)}
}

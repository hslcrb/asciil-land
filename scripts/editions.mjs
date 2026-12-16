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
function lines(src){
 return src.trim().split('\n').flatMap(line=>line.match(/.{1,49}/gu)||[' '])
}
export function edition(w,file,live,skipFilm=false){
 const id=w.slug,seconds=w.seconds??30
 const source=read(w.scene).split('let playing=')[0]
 const py=read('public/code/'+id+'.py').split('DATA = b"""')[0]
 const js=lines(source),python=lines(py)
 write('public/code/'+id+'.js',read(w.scene))
 const audio=execFileSync(binary,['-loglevel','error','-i',file,'-vn','-c:a','copy','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{maxBuffer:8000000})
 const fields={TITLE:w.title,H:live.match(/<canvas width="\d+" height="(\d+)"/)[1],D:seconds,AUDIO:audio.toString('base64'),DATA:read(w.image),ENGINE:source,LINES:JSON.stringify([js,python]).replaceAll('<','\\u003c')}
 const html=read('scripts/studio.html').replace(/__([A-Z]+)__/g,(_,key)=>fields[key])
 write('public/studio/'+id+'.html',html)
 if(skipFilm)return
 const paper=createCanvas(1080,Math.max(460,js.length*44+30)),c=paper.getContext('2d')
 c.fillStyle='#111919';c.fillRect(0,0,1080,paper.height)
 c.font='bold 29px Postal'
 js.forEach((l,i)=>{
   c.fillStyle='#ffad82';c.fillText(String(i+1).padStart(3,'0'),45,36+i*44)
   c.fillStyle='#ccded7';c.fillText(l,127,36+i*44)
 })
 const panel=createCanvas(1080,1920),p=panel.getContext('2d')
 p.fillStyle='#111919';p.fillRect(0,0,1080,1920)
 p.fillStyle='#090e0e';p.fillRect(0,128,1080,1056)
 p.font='bold 33px Postal';p.fillStyle='#9be4c3'
 p.fillText('ASCII LAND     /     '+id.toUpperCase(),48,82)
 p.fillText('PROCESS     /     '+w.scene,48,1260)
 p.fillText('ASCIILAND.RHEE.LIFE',48,1860)
 const fade=createCanvas(1080,460),f=fade.getContext('2d'),g=f.createLinearGradient(0,0,0,460)
 for(const [n,a] of [[0,1],[.19,0],[.78,0],[1,1]])g.addColorStop(n,'rgba(17,25,25,'+a+')')
 f.fillStyle=g;f.fillRect(0,0,1080,460)
 const tmp=[panel,paper,fade].map((cv,i)=>{const name='.studio-'+i+'.png';fs.writeFileSync(name,cv.toBuffer('image/png'));return name})
 const out='public/'+id+'-studio.mp4'
 try{
   const graph='[0:v]scale=1080:1056:force_original_aspect_ratio=decrease,setsar=1,eq=saturation=1-0.36*exp(-1.6*t):eval=frame,fade=in:d=1.35,fade=out:st='+(seconds-1.1)+':d=1.1[v];[1:v]loop=loop=-1:size=1:start=0[still];[still][v]overlay=(W-w)/2:128+(1056-h)/2:shortest=1[main];[2:v]loop=loop=-1:size=1:start=0,crop=1080:460:0:(ih-oh)*t/'+seconds+'[scroll];[main][scroll]overlay=0:1300[page];[page][3:v]overlay=0:1300,format=yuv420p[out]'
   execFileSync(binary,['-loglevel','error','-y','-i',file,...tmp.flatMap(name=>['-framerate',String(w.fps||15),'-i',name]),'-filter_complex_threads','2','-filter_complex',graph,'-map','[out]','-map','0:a','-t',String(seconds),'-c:a','copy','-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-maxrate',Math.floor(140000/seconds)+'k','-bufsize','4000k','-movflags','+faststart',out],{stdio:'inherit'})
   if(fs.statSync(out).size>25*1024*1024)throw Error('Studio film too large')
 }finally{for(const path of tmp)fs.unlinkSync(path)}
}

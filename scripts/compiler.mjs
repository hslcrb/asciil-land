import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

export function compiler(work,fps,seconds){
 const hash=createHash('sha256'),packets=[]
 const slug=work.slug,width=work.columns??(work.layout==='portrait'?180:640)
 let last
 function capture(chars,rgba,w,h){
   const grid=Array.isArray(chars)?Buffer.from(chars.join(''),'ascii'):Buffer.from(chars)
   if(!grid.length||grid.length%width||last&&grid.length!==last.length||/[^ -~]/.test(grid.toString('latin1')))throw Error('Invalid ASCII frame '+slug)
   hash.update(grid)
   // A compact colour preview also carries changes where the glyph stays fixed.
   const preview=Buffer.alloc(96*36*3)
   for(let y=0,p=0;y<36;y++)for(let x=0;x<96;x++){
     const offset=(Math.floor((y+.5)*h/36)*w+Math.floor((x+.5)*w/96))*4
     for(let c=0;c<3;c++)preview[p++]=(rgba[offset+c]+rgba[offset+c-4]+rgba[offset+c+4]+rgba[offset+c+4*w])>>2
   }
   const delta=Buffer.from(grid)
   if(last)for(let i=0;i<grid.length;i++)delta[i]^=last[i]
   packets.push(deflateSync(Buffer.concat([delta,preview]),{level:5}).toString('base64'))
   last=grid
 }
 function finish(){
   const digest=hash.digest('hex')
   const fields={SLUG:slug,TITLE:work.title,WIDTH:width,HEIGHT:last.length/width,FPS:fps,COUNT:fps*seconds,DIGEST:digest,DATA:packets.join('\n')}
   const py=readFileSync('scripts/replay.py','utf8').replace(/__([A-Z]+)__/g,(_,key)=>fields[key])
   const file='public/code/'+slug+'.py'
   if(Buffer.byteLength(py)>=25*1024*1024)throw Error('Python file too large '+slug)
   mkdirSync('public/code',{recursive:true})
   writeFileSync(file,py)
   execFileSync(process.env.PYTHON||'python3',[file,'--check'],{stdio:'inherit'})
   return digest
 }
 return {capture,finish}
}

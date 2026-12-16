import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'

// Analyse the finished sequence, independently of the image loader or motion code.
export function compileArt(art,slug){
 const {cols,rows,frames,styles,digest}=art
 const total=cols*rows,first=frames[0]
 const changed=new Uint8Array(total),alphabet=new Set()
 let repeats=0
 for(const {symbols,ink} of frames){
   for(let i=0;i<total;i++){
     if(first.symbols[i]!==symbols[i]||first.ink[i]!==ink[i])changed[i]=1
     if(i%cols && symbols[i]===symbols[i-1])repeats++
     else alphabet.add(symbols[i])
   }
 }
 // Keep only strips with motion. Short gaps cost less than another loop.
 const ranges=[]
 for(let row=0;row<rows;row++){
   const end=(row+1)*cols
   let start=-1,last=-1
   for(let i=row*cols;i<end;i++)if(changed[i]){
     if(start<0)start=i
     else if(i-last>12){ranges.push([start,last+1]);start=i}
     last=i
   }
   if(start>=0)ranges.push([start,last+1])
 }
 const active=ranges.reduce((size,[a,b])=>size+b-a,0)
 const positions=new Uint32Array(active)
 let p=0
 for(const [a,b] of ranges)for(let i=a;i<b;i++)positions[p++]=i
 const glyphs=Buffer.alloc(total+active*(frames.length-1))
 glyphs.set(first.symbols)
 let stable=true
 for(let t=1,at=total;t<frames.length;t++){
   const current=frames[t].symbols,previous=frames[t-1].symbols
   for(const i of positions){
     const delta=current[i]^previous[i]
     glyphs[at++]=delta
     if(delta)stable=false
   }
 }
 const codes=gzipSync(stable?glyphs.subarray(0,total):glyphs,{level:5})
 const restored=gunzipSync(codes),grid=restored.subarray(0,total)
 const test=createHash('sha256').update(grid)
 for(let t=1,at=total;t<frames.length;t++){
   if(!stable)for(const i of positions)grid[i]^=restored[at++]
   test.update(grid)
 }
 assert.equal(test.digest('hex'),digest)
 const effects=gzipSync(JSON.stringify(frames.map(f=>f.extra)))
 const rangesZip=gzipSync(JSON.stringify(ranges))
 const atlas=makeAlphabet(slug,alphabet,styles)
 const limit=17_900_000-codes.length-effects.length-rangesZip.length-atlas.length
 assert(limit>0,"Character data exceeds standalone limit")
 // Keep exact colour when it fits. Otherwise take fewer ink samples, never fewer glyphs.
 function inks(step){
   const intervals=Math.ceil((frames.length-1)/step)
   const bytes=Buffer.alloc(3*(total+active*intervals))
   let pos=0
   for(let channel=0;channel<24;channel+=8)
     for(const ink of first.ink)bytes[pos++]=ink>>>channel
   for(let k=1;k<=intervals;k++){
     const before=frames[(k-1)*step].ink,after=frames[Math.min(k*step,frames.length-1)].ink
     for(let channel=0;channel<24;channel+=8)
       for(const i of positions)bytes[pos++]=(after[i]>>>channel)-(before[i]>>>channel)
   }
   return gzipSync(bytes,{level:4})
 }
 let step=1
 while(active*Math.ceil((frames.length-1)/step)*3>65000000)step++
 let colors=inks(step)
 while(colors.length>limit&&step<frames.length){
   step=Math.min(frames.length,Math.ceil(step*colors.length/limit*1.04))
   colors=inks(step)
 }
 assert(colors.length<=limit,'Artwork exceeds standalone limit')
 console.log(slug,{ranges:ranges.length,active,repeats,step,glyphBytes:codes.length,inkBytes:colors.length,digest})
 const encode=buf=>buf.toString('base64')
 return {cols,rows,step,stable,active,repeats,count:frames.length,alphabet:alphabet.size,
  packed:[codes,colors,rangesZip,atlas,effects].map(encode)}
}

// Character stencils and ink response curves for this edition, with no source image.
function makeAlphabet(slug,alphabet,styles){
 const canvas=createCanvas(6,12),c=canvas.getContext('2d')
 const platform=slug==='platform',postcard=slug==='postcard'
 const bytes=Buffer.alloc(128*72+2*65536+styles.length)
 c.font=platform?'bold 10px Postal':'bold 11px Postal'
 if(platform)c.textAlign='center'
 for(const code of alphabet){
   c.clearRect(0,0,6,12)
   c.fillText(String.fromCharCode(code),platform?3:0,platform?9.5:postcard?9:10)
   const pixels=c.getImageData(0,0,6,12).data
   for(let i=0;i<72;i++){
     const alpha=pixels[i*4+3]
     bytes[code*72+i]=platform?Math.max(alpha,Math.round(.25*(pixels[(i+6)%72*4+3]+pixels[(i+66)%72*4+3]))):alpha
   }
 }
 for(let mode=0;mode<2;mode++)for(let a=0;a<256;a++)for(let value=0;value<256;value++){
   const m=a>>4
   let light=value*(.78+.047*m)+m*1.5
   if(mode)light=Math.max(0,(value-180)*1.15+180)*(.874+.027*m)+m*.55
   if(mode&&(slug==='hillside'||slug==='crescent'||slug==='asiana'))light=value*(.91+.019*m)+m*.4
   if(platform)light=5+value*(.105+2.1*(a/255)**.7)
   if(postcard)light=value*(mode?.82:.56)*(1-a/255)+Math.min(255,value*1.52)*a/255
   bytes[128*72+mode*65536+a*256+value]=Math.min(255,light)
 }
 bytes.set(styles,128*72+2*65536)
 return gzipSync(bytes)
}

// Convert a privately held original into printable ASCII and RGB444 ink.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {writeFileSync}=require('node:fs')
;(async()=>{
 const ctx=createCanvas(640,240).getContext('2d')
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(await loadImage(process.argv[2]),0,0,640,240)
 const p=ctx.getImageData(0,0,640,240).data
 const ramp=' .:;-~=+!icoxzuvnrtfJLXUO0Z8MW#%@'
 let rows='',ink=''
 for(let i=0;i<p.length;i+=4){
   const y=k=>.25*p[k]+.6*p[k+1]+.15*p[k+2]
   const l=y(i),dx=y(i+4)-y(i-4),dy=y(i+2560)-y(i-2560)
   rows+=Math.abs(dx)>53+Math.abs(dy)?'|':Math.abs(dy)>54+Math.abs(dx)?'=':ramp[Math.floor(Math.sqrt(l/256)*ramp.length)]
   for(let c=0;c<3;c++)ink+=Math.round(p[i+c]/17).toString(16)
 }
 writeFileSync('platform-data.js','const source='+JSON.stringify({rows,ink})+';\n')
})()

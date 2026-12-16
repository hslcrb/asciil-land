// Keep only one colour per character. No source photograph is shipped.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs')
;(async()=>{
 const img=await loadImage(process.argv[2])
 if(img.width!==1144||img.height!==858)throw Error('Sky contour requires the 1144 × 858 original')
 const ctx=createCanvas(640,240).getContext('2d')
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,0,0,640,240)
 const rgb=ctx.getImageData(0,0,640,240).data.filter((_,i)=>i%4!==3)
 fs.writeFileSync('busan-data.js','const source='+JSON.stringify(Buffer.from(rgb).toString('hex'))+';\n')
})()

// Convert a single reference to text and per-character ink, once, offline.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('fs')
const N=360
loadImage(process.argv[2]).then(img=>{
 const c=createCanvas(N,N).getContext('2d')
 c.imageSmoothingQuality='high'
 c.drawImage(img,0,0,N,N)
 const rgb=c.getImageData(0,0,N,N).data
 const out=[],chars=[],ink=[],mask=[]
 const ramp='.,:;-~+ilxvucrzotahk8MW#%@'
 const pixel=(x,y)=>4*(Math.min(N-1,Math.max(0,Math.floor(y*N/1536)))*N+Math.min(N-1,Math.max(0,Math.floor(x*N/1024))))
 for(let j=0;j<N;j++){
  let str='',row='',layers=''
  for(let i=0;i<N;i++){
   let x=(i+.5)*1024/N,y=(j+.5)*1536/N,k=pixel(x,y)
   // Trace the two silhouettes in original coordinates.
   let part=0
   if(y<687&&Math.hypot((x-466)/69,(y-584)/84)<1)part=1
   if(y<686&&Math.hypot((x-689)/66,(y-598)/82)<1)part=1
   if(y>=580&&y<695&&x>385&&x<772&&y>578+Math.abs(553-x)*.24)part=1
   if(y>594&&y<950&&x>349-13*Math.sin(y*.03)&&x<745+11*Math.sin(y*.025))part=1
   if(x>170&&x<405&&Math.abs(y-(718-(x-175)*.47))< (x>285?49:21))part=1
   if(x>718&&x<968&&Math.abs(y-(665+(x-750)*.34))<(x<830?48:20))part=1
   if(y>=910&&y<1120&&Math.abs(x-(411-(y-910)*.48))<(y<984?47:29))part=2
   if(y>=912&&y<1108&&Math.abs(x-(635+(y-910)*.27))<(y<1000?53:28))part=2
   if(y>=930&&y<=1296&&Math.abs(x-526)<(y<1060?85:y<1205?52:64))part=3
   if(y>=490&&y<634&&x>622&&x<868){
    if(!part)k=pixel(884+(x%102),y)
    if(part&&y<580)k=pixel(465+(688-x)*.97,y-8)
    if(part&&x>730&&y>585)k=pixel(508,y)
   }
   if(part&&Math.hypot((x-692)/70,(y-562)/51)<1&&y<572+6*Math.sin(x*.13))k=pixel(470+(684-x)*.92,y-6)
   if(y>=815&&y<910&&rgb[k]>rgb[k+1]*1.5&&rgb[k]>145)k=pixel(x,y-32)
   let r=rgb[k],g=rgb[k+1],b=rgb[k+2]
   const v=(r*2+g*5+b)/8
   const index=Math.min(ramp.length-1,Math.floor(3+v*.085+((i*17+j*53)%7)*.33))
   str+=ramp[index]
   const code=(Math.round(r/17)<<8)+(Math.round(g/17)<<4)+Math.round(b/17)
   row+=code.toString(16).padStart(3,'0')
   layers+=part
  }
  chars.push(str);ink.push(row);mask.push(layers)
 }
 fs.writeFileSync('stadium.js','const source='+JSON.stringify({chars,ink,mask})+';\n')
})

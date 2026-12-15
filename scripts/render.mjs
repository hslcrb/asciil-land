import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas'
import {readFileSync,writeFileSync,chmodSync,statSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import vm from 'node:vm'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const binary=process.env.FFMPEG || (process.platform==='linux'&&process.arch==='x64'?require.resolve('@ffmpeg-installer/linux-x64/ffmpeg'):'ffmpeg')
if(binary.endsWith('/linux-x64/ffmpeg')) chmodSync(binary,0o755)
GlobalFonts.registerFromPath(require.resolve('@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-700-normal.woff'),'Postal')
export async function render(work,seconds,file){
  const portrait=work.layout==='portrait',fps=work.fps||15
  const w=portrait?1080:1920,h=portrait?1620:1080
  const small=createCanvas(w,h),screen=portrait?small:createCanvas(3840,2160)
  const output=small.getContext('2d')
  const world={document:{querySelector:()=>screen,createElement:()=>createCanvas(1,1)}}
  const engine=readFileSync(work.scene,'utf8').split('let playing=')[0].replaceAll('px monospace','px Postal')
  const {build,paint}=vm.runInNewContext(engine+'\n;({build,paint})',world)
  if(work.textGrid)build(JSON.parse(readFileSync(work.image,'utf8').split('source=')[1].trim().slice(0,-1)))
  else {
  const image=readFileSync(work.image,'utf8').split('base64,')[1].split('"')[0]
  build(await loadImage(Buffer.from(image,'base64')))
  }
  // Filtered noise with two slow swells. No external sound recordings.
  const pcm=Buffer.alloc(44100*seconds*2)
  let seed=71,low=0,high=0
  for(let i=0;i<pcm.length/2;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=seed/2147483648-1,t=i/44100
    low+=.032*(noise-low); high+=.34*(noise-high)
    const crest=work.slug==='rainbow'?.45+.23*Math.sin(.87*t)+.22*Math.sin(.38*t+1):(1+Math.sin(1.26*t+.8*Math.sin(t*.63)))/2
    const fade=Math.min(1,t*3,(seconds-t)*3)
    pcm.writeInt16LE(Math.round(fade*(low*13500+high*(900+4800*crest**3))),2*i)
  }
  if(work.slug==='sprint'){
    // Footfalls, impact, crowd swells and flyby. Leave headroom for a music edit.
    let filtered=0
    for(let i=0;i<44100*seconds;i++){
      const t=i/44100
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const n=seed/2147483648-1
      filtered+=.05*(n-filtered)
      const run=t>2.25&&t<7.56||t>14.3&&t<21
      const age=t<14? (t-2.25)%.265:(t-14)%.222
      const hit=run?Math.sin(440*age)*Math.exp(-age*29):0
      const swell=x=>Math.exp(-x*x)
      const crowd=.08+.34*swell(t-12.6)+.5*swell((t-21.5)/1.65)
      let hum=0
      for(let k=1;k<10;k++)hum+=Math.sin(t*(1510+53*k)+14*Math.sin(t*3+k))*85
      const fly=swell((t-27.7)/1.42)
      const signal=hit*5400+crowd*(filtered*17500+hum*4+n*900)+
        filtered*(17000*swell((t-7.56)*6)+17500*fly)+
        Math.sin(1870*t-32*(t-26)**2)*fly*630+
        n*5400*swell((t-21.04)*27)+
        Math.sin(t*14300)*3500*swell((t-2.19)*12)
      pcm.writeInt16LE(Math.round(signal*Math.min(1,t*5,(seconds-t)*3)),2*i)
    }
  }
  writeFileSync('.surf.raw',pcm)
  const proc=spawn(binary,['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r',String(fps),'-i','pipe:0','-f','s16le','-ar','44100','-ac','1','-i','.surf.raw','-c:v','libx264','-threads','2','-preset','veryfast','-crf','19','-maxrate',Math.floor(125000/seconds)+'k','-bufsize','3000k','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']})
  const done=once(proc,'close')
  for(let i=0;i<seconds*fps;i++){
    paint(i/fps,i/fps,1)
    if(!portrait)output.drawImage(screen,0,0,w,h)
    if(!proc.stdin.write(small.data())) await once(proc.stdin,'drain')
  }
  proc.stdin.end()
  if((await done)[0]!==0||statSync(file).size<1024)throw Error('Encoding failed')
}

import './lettering.mjs'
import {input} from './input.mjs'
import {recorder} from './record.mjs'
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas'
import {readFileSync,writeFileSync,chmodSync,statSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import vm from 'node:vm'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
export const binary=process.env.FFMPEG || (process.platform==='linux'&&process.arch==='x64'?require.resolve('@ffmpeg-installer/linux-x64/ffmpeg'):'ffmpeg')
if(binary.endsWith('/linux-x64/ffmpeg')) chmodSync(binary,0o755)
GlobalFonts.registerFromPath(require.resolve('@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-700-normal.woff'),'Postal')
export async function render(work,seconds,file){
  const tall=work.layout==='flight',station=tall||work.layout==='station',portrait=work.layout==='portrait',fps=work.fps||15
  const w=tall?2880:station?3840:portrait?1080:1920,h=tall?3840:station?2880:portrait?1620:1080
  const small=createCanvas(w,h),screen=(portrait||station)?small:createCanvas(3840,2160)
  const output=small.getContext('2d')
  guardScene(screen)
  const recording=recorder(work,screen)
  const world={recording,document:{querySelector:()=>screen,createElement:()=>guardScene(createCanvas(1,1))}}
  const engine=readFileSync(work.scene,'utf8').split('let playing=')[0].replaceAll('px monospace','px Postal')
  const {capture}=recording
  const {build,paint,grid}=vm.runInNewContext('const recordedInk=recording.ink,recordedStyle=recording.styles;\n'+engine+'\n;({build,paint,grid:()=>typeof cells==="undefined"?letters:cells})',world)
  if(Array.isArray(work.image))build(await Promise.all(work.image.map(path=>loadImage(readFileSync(path)))))
  else if(work.textGrid)build(JSON.parse(input(work.image).split('source=')[1].trim().slice(0,-1)))
  else {
  const image=input(work.image).split('base64,')[1].split('"')[0]
  build(await loadImage(Buffer.from(image,'base64')))
  }
  if(station)recording.save()
  // Filtered noise with two slow swells. No external sound recordings.
  const pcm=Buffer.alloc(44100*seconds*2)
  const chimes=[[2.8,293.66],[4.2,440],[8.4,369.99],[12.5,554.37],[13.15,659.25],
    [13.62,880],[15.3,493.88],[19.6,329.63],[23.1,440],[25.7,293.66]]
  let seed=71,low=0,high=0
  for(let i=0;i<pcm.length/2;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=seed/2147483648-1,t=i/44100
    low+=.032*(noise-low); high+=.34*(noise-high)
    const crest=work.slug==='rainbow'?.45+.23*Math.sin(.87*t)+.22*Math.sin(.38*t+1):(1+Math.sin(1.26*t+.8*Math.sin(t*.63)))/2
    const fade=Math.min(1,t*3,(seconds-t)*3)
    if(tall){
      const approach=Math.sin(Math.PI*t/seconds)**.65
      const engine=2*Math.PI*(83*t-4.4*Math.log(Math.cosh((t-14)/3)))
      const rumble=low*(2300+5800*approach)+high*(280+460*approach)
      const turbines=approach*(320*Math.sin(engine)+140*Math.sin(engine*2.013)+47*Math.sin(engine*8.04))
      let notes=0
      for(const [start,hz] of [[4,220],[7,329.63],[11,369.99],[14.6,277.18],[16.3,440],[20,554.37],[23,493.88],[25,329.63]]){
        const age=t-start
        if(age<0||age>6)continue
        const ph=age*hz*2*Math.PI
        notes+=Math.min(1,age*5)*Math.exp(-age*.65)*(Math.sin(ph)+.3*Math.sin(2.002*ph))
      }
      pcm.writeInt16LE(Math.round(fade*(rumble+turbines+830*notes)),2*i)
      continue
    }
    if(work.slug==='hillside'||work.slug==='crescent'){
      const phase=2*Math.PI*t/seconds
      const breeze=.5+.32*Math.sin(phase*2-2.8)+.13*Math.cos(phase*3)
      const leaves=(high-low)*(.55+.35*Math.sin(phase*9)+.1*Math.cos(phase*21))
      const air=low*(2200+4100*breeze)+leaves*(530+2400*breeze)
      let birds=0
      for(const start of [3.33,3.64,4.05,16.2,16.51,23.7,24.17]){
        const age=t-start
        if(age>0&&age<.22){
          const pitch=2040+230*Math.sin(start*4)
          const trill=pitch*age+1200*age*age-6400*age**3
          birds+=Math.sin(Math.PI*age/.22)**2*Math.sin(2*Math.PI*trill)
        }
      }
      pcm.writeInt16LE(Math.round(fade*(air+birds*320)),2*i)
      continue
    }
    if(work.slug==='gwangan'){
      const swell=.5+.25*Math.sin(t*1.68+.7*Math.sin(.72*t))+.22*Math.cos(2.32*t)
      const wash=low*(7200+6100*swell)+high*(260+1800*swell**4)
      let bells=0
      for(const [start,freq] of chimes){
        const age=t-start
        if(age<0||age>5)continue
        const phase=age*freq*2*Math.PI
        bells+=Math.min(1,age*16)*Math.exp(-age*1.1)*
          (Math.sin(phase)+.24*Math.sin(2.007*phase)+.08*Math.sin(3.97*phase))
      }
      pcm.writeInt16LE(Math.round(fade*(wash+870*bells)),2*i)
      continue
    }
    if(work.slug==='busan'){
      const air=.55+.2*Math.sin(.42*t)+.13*Math.sin(.84*t+1)
      pcm.writeInt16LE(Math.round(fade*(low*(3000+4600*air)+high*(230+660*air))),2*i)
      continue
    }
    if(station){
      const approach=Math.min(1,Math.max(0,(t-1)/8)),speed=Math.max(0,1-(t-1.9)/25)
      const phase=2*Math.PI*(87*t+46*(t-t*t/54))
      const rail=Math.sin(phase)*440+Math.sin(phase*2)*140
      const brake=Math.exp(-(((t-23)/3)**2))*Math.sin(2*Math.PI*817*t+4*Math.sin(t*3))*200
      const air=Math.exp(-(((t-27)/.85)**2))*1900
      pcm.writeInt16LE(Math.round(fade*(low*(3600+12000*speed*approach)+high*(450+2100*speed*approach+air)+rail*approach+brake)),2*i)
      continue
    }
    pcm.writeInt16LE(Math.round(fade*(low*13500+high*(900+4800*crest**3))),2*i)
  }
  writeFileSync('.surf.raw',pcm)
  const proc=spawn(binary,['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r',String(fps),'-i','pipe:0','-f','s16le','-ar','44100','-ac','1','-i','.surf.raw','-c:v','libx264','-threads','2','-preset','veryfast','-crf','19','-maxrate',Math.floor(125000/seconds)+'k','-bufsize',station?'10000k':'3000k','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart',...(work.attribution?['-metadata','comment='+work.attribution]:[]),file],{stdio:['pipe','inherit','inherit']})
  const done=once(proc,'close')
  for(let i=0;i<seconds*fps;i++){
    if(station){
      recording.reset()
      const raw=paint(i/fps,true)
      capture(grid())
      if(!proc.stdin.write(raw))await once(proc.stdin,'drain')
      continue
    }
    paint(i/fps,i/fps,1)
    if(!portrait)output.drawImage(screen,0,0,w,h)
    const raw=small.data()
    capture(grid())
    if(!proc.stdin.write(raw)) await once(proc.stdin,'drain')
  }
  proc.stdin.end()
  if((await done)[0]!==0||statSync(file).size<1024)throw Error('Encoding failed')
  const result=recording.finish(),digest=result.digest
  console.log(work.slug,seconds*fps,'frames',digest)
  return result
}

// Titles are composited separately. Check only text actually drawn in the artwork.
export function guardScene(canvas){
 const ctx=canvas.getContext('2d')
 for(const method of ['fillText','strokeText']){
   const draw=ctx[method].bind(ctx)
   ctx[method]=function(text,...args){
     if(/[《》]/u.test(text))throw Error('겹화살괄호는 작품 제목에만 사용합니다')
     return draw(text,...args)
   }
 }
 return canvas
}

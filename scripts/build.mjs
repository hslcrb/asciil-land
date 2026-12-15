import {readFileSync,writeFileSync,mkdirSync,copyFileSync,unlinkSync,existsSync,renameSync,mkdtempSync} from 'node:fs'
import {render} from './render.mjs'
const read=p=>readFileSync(p,'utf8')
const write=(path,data)=>{mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true});writeFileSync(path,data)}
mkdirSync('public',{recursive:true})
const works=JSON.parse(read('works.json'))
// Move stale generated assets out of the web root, including on cached builds.
if(!works.some(w=>w.slug==='sprint')){
 const paths=['sprint.mp4','sprint.jpg','downloads/sprint.html','frames/sprint','live/sprint']
 let archive
 for(const path of paths){
   if(!existsSync('public/'+path))continue
   mkdirSync('.quarantine',{recursive:true})
   archive ??= mkdtempSync('.quarantine/sprint-')
   renameSync('public/'+path,archive+'/'+path.replaceAll('/','-'))
 }
}
for(const work of works){
 if(typeof work.prompt!=='string'||!work.prompt.trim())throw Error('Missing image prompt: '+work.slug)
}
write('public/works.json',JSON.stringify(works))
for(const work of works){
 const {slug,cover,scene,image,title}=work,seconds=work.seconds??30
 const file='public/'+slug+'.mp4'
 if(!process.argv.includes('--reuse')) {
   await render(work,seconds,file)
   unlinkSync('.surf.raw')
 }
 copyFileSync(cover,'public/'+cover)
 let page=read('scripts/player.html').replace('__TITLE__',title).replace('__SECONDS__',seconds)
 if(work.layout==='portrait')page=page.replaceAll('16/9','2/3').replace('300px','250px')
 write('public/frames/'+slug+'/index.html',page.replace('__MEDIA__','/'+slug+'.mp4'))
 const single=page.replace('__MEDIA__','data:video/mp4;base64,'+readFileSync(file).toString('base64'))
 if(Buffer.byteLength(single)>25*1024*1024)throw Error('Standalone exceeds asset limit')
 write('public/downloads/'+slug+'.html',single)
 let live=read('index.html').replace('숲길 끝 빨간 우체통과 햇살에 반짝이는 푸른 바다',work.alt||title).replaceAll('미래에서 온 엽서',title)
 if(work.layout==='portrait')live=live.replaceAll('16/9','2/3').replace('177.7778vh','66.6667vh')
   .replace('640 × 180','180 × 180').replace('width="3840" height="2160"','width="2160" height="3240"')
   .replace('바람','속도').replace('4K PNG','PNG').replace('min-width:min(94vw,620px)','min-width:min(94vw,320px)')
 for(const [src,path] of [['source.js',image],['summer.js',scene]])
   live=live.replace('<script src="'+src+'"></script>',()=>'<script>'+read(path)+'</script>')
 write('public/live/'+slug+'/index.html',live)
}

import {studioTitle} from './composition.mjs'
import {lettering} from './lettering.mjs'
import {input} from './input.mjs'
import {original,edition} from './editions.mjs'
import {cpSync,rmSync,readFileSync,writeFileSync,mkdirSync,copyFileSync,unlinkSync} from 'node:fs'
import {render} from './render.mjs'
const read=p=>readFileSync(p,'utf8')
const write=(path,data)=>{mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true});writeFileSync(path,data)}
mkdirSync('public',{recursive:true})
cpSync('fonts','public/fonts',{recursive:true})
rmSync('public/code',{recursive:true,force:true})
const works=JSON.parse(read('works.json'))
for(const work of works){
 studioTitle(work)
 if(typeof work.prompt!=='string'||!work.prompt.trim())throw Error('Missing image prompt: '+work.slug)
}
for(const w of works)w.asset=await original(w)
mkdirSync('public/docs',{recursive:true})
for(const name of read('DEVLOG.md').matchAll(/!\[[^\]]*\]\((\/docs\/[A-Za-z0-9_.-]+)\)/g))copyFileSync('.'+name[1],'public'+name[1])
write('public/works.json',JSON.stringify(works))
for(const work of works){
 const {slug,cover,scene,image,title}=work,seconds=work.seconds??30
 const file='public/'+slug+'.mp4'
 const art=await render(work,seconds,file)
 unlinkSync('.surf.raw')
 copyFileSync(cover,'public/'+cover)
 let page=read('scripts/player.html').replace('__TITLE__',title).replace('__SECONDS__',seconds)
 if(work.layout==='flight')page=page.replaceAll('16/9','3/4').replace('300px','240px')
 if(work.layout==='station')page=page.replaceAll('16/9','4/3')
 if(work.layout==='portrait')page=page.replaceAll('16/9','2/3').replace('300px','250px')
 const vertical=page.replaceAll(work.layout==='flight'?'3/4':work.layout==='station'?'4/3':work.layout==='portrait'?'2/3':'16/9','9/16').replace('max(300px','max(0px')
 write('public/frames/'+slug+'-studio/index.html',vertical.replace('__MEDIA__','/'+slug+'-studio.mp4'))
 write('public/frames/'+slug+'/index.html',page.replace('__MEDIA__','/'+slug+'.mp4'))
 const single=(work.attribution?page+'\n<!-- '+work.attribution+' -->':page).replace('__MEDIA__','data:video/mp4;base64,'+readFileSync(file).toString('base64'))
 if(Buffer.byteLength(single)>25*1024*1024)throw Error('Standalone exceeds asset limit')
 write('public/downloads/'+slug+'.html',single)
 let live=read('index.html').replace('숲길 끝 빨간 우체통과 햇살에 반짝이는 푸른 바다',work.alt||title).replaceAll('미래에서 온 엽서',title)
 if(work.layout==='flight')live=live.replaceAll('16/9','3/4')
   .replace('width="3840" height="2160"','width="2880" height="3840"')
   .replace('바람','속도').replace('94vw,620px','94vw,320px')
 if(work.layout==='station')live=live.replaceAll('16/9','4/3').replace('177.7778vh','133.3333vh')
   .replace('640 × 180','640 × 240').replace('height="2160"','height="2880"').replace('바람','속도').replace('〒','≡')
 if(work.layout==='portrait')live=live.replaceAll('16/9','2/3').replace('177.7778vh','66.6667vh')
   .replace('640 × 180','180 × 180').replace('width="3840" height="2160"','width="2160" height="3240"')
   .replace('바람','속도').replace('4K PNG','PNG').replace('min-width:min(94vw,620px)','min-width:min(94vw,320px)')
 for(const [src,path] of [['source.js',image],['summer.js',scene]])
   live=live.replace('<script src="'+src+'"></script>',()=>'<script>'+input(path)+'</script>')
 if(work.sceneFonts?.length)live=live.replace('</style>',()=>lettering(work)+'</style>')
 if(work.attribution)live+='\n<!-- '+work.attribution+' -->'
 await edition(work,file,live,process.argv.includes('--skip-film'),art)
 write('public/live/'+slug+'/index.html',live)
}

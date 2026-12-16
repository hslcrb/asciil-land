import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'

const read=name=>readFileSync('out/'+name,'utf8')
const journal=read('journal/index.html')
assert(journal.includes('/docs/visual-guide.webp'))
assert(readFileSync('docs/visual-guide.webp').equals(readFileSync('out/docs/visual-guide.webp')))
for(const {slug,asset,publishOriginal} of JSON.parse(read('works.json'))){
 const page=read(slug+'/index.html')
 for(const name of ['studio/'+slug+'.html',slug+'-studio.mp4','code/'+slug+'.js',slug+'.mp4','downloads/'+slug+'.html']){
   const size=statSync('out/'+name).size
   assert(size>100&&size<25*1024*1024,name)
   assert(page.includes('/'+name),'Missing link '+name)
 }
 if(publishOriginal!==false){
   assert(page.includes(asset.path))
   assert(readFileSync('.'+asset.path).equals(readFileSync('out'+asset.path)))
 }
 const studio=read('studio/'+slug+'.html')
 assert(studio.includes('data:audio/mp4;base64,')&&!studio.includes('__ENGINE__'))
 console.log('Verified editions and source files:',slug)
}
for(const face of ['Light','Regular','Medium']){
 const file='fonts/'+face+'.woff2'
 assert(readFileSync(file).equals(readFileSync('out/'+file)))
}
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
const scratch=mkdtempSync(join(tmpdir(),'scene-'))
try{
 for(const {slug} of JSON.parse(read('works.json'))){
   const file='code/'+slug+'.js'
   execFileSync(process.execPath,[resolve('out',file)],{cwd:scratch})
   const html=readFileSync(join(scratch,slug+'.html'),'utf8')
   assert(html.includes(read(file))&&html.includes('data:audio/mp4;base64,'))
   assert(!/<script[^>]+src=/.test(html))
   assert(read(slug+'/index.html').includes('/frames/'+slug+'-studio/'))
   assert(read('frames/'+slug+'-studio/index.html').includes('/'+slug+'-studio.mp4'))
 }
}finally{rmSync(scratch,{recursive:true,force:true})}

// The file is complete even when the automatic roll fades both ends.
import {fitTitle,studioTitle,scrollPlan,scrollOffset} from './composition.mjs'
assert(!journal.includes('제작 일지<span>.</span>'))
for(const weight of ['L','M','B']){
 const path='fonts/Busan'+weight+'.woff2'
 assert(readFileSync(path).equals(readFileSync('out/'+path)))
}
for(const {title,slug,seconds=30,authorship} of JSON.parse(read('works.json'))){
 assert(authorship?.human&&authorship?.generative)
 for(const file of ['index.html',slug+'/index.html']){
   const html=read(file)
   assert(html.includes(authorship.human)&&html.includes(authorship.generative))
 }
 const studio=read('studio/'+slug+'.html')
 assert(studio.includes('BusanDandiGothic')&&studio.includes('<h1>《')&&studio.includes('》</h1>'))
 const rows=JSON.parse(studio.split('const plan=')[1].split(',sources=')[1].split(',duration=+bar.max')[0])
 const numbers=rows.filter(r=>r.num).map(r=>r.num)
 const count=read('code/'+slug+'.js').trimEnd().split('\n').length
 assert.deepEqual(numbers,Array.from({length:count},(_,i)=>i+1))
 for(const duration of [seconds,seconds*2]){
   const plan=scrollPlan(rows.length,duration)
   const offsets=Array.from({length:plan.frames},(_,i)=>scrollOffset(plan,i/plan.fps))
   assert.equal(offsets[0],0)
   assert.equal(offsets.at(-1),rows.length*plan.line-plan.view)
   const middle=Math.floor(plan.frames/2)
   const cruise=offsets[middle]-offsets[middle-1]
   assert(offsets[1]>0 && offsets[1]<cruise*.3)
   assert(Math.abs(offsets.at(-1)-offsets.at(-2)-offsets[1])<1e-6)
   for(let i=1;i<offsets.length;i++){
     const delta=offsets[i]-offsets[i-1]
     assert(delta>0 && delta<plan.line && delta<=cruise+1e-6)
   }
 }
 console.log('Full scroll checked',slug,count)
}
const long=fitTitle('비가 그친 어느 여름날 부산역 앞 광장에서 올려다본 구름과 푸른 하늘의 기억')
assert(long.width<=760&&long.size<65&&!long.text.includes('\n'))

import {stageFor} from './stages.mjs'
for(const [width,height] of [[4,3],[3840,2880],[1236,928],[1447,1087],[16,9],[1,1]]){
 const stage=stageFor({},width,height)
 assert.equal(stage.kind,'landscape')
 assert.equal(stage.fit,'scale=1080:810:force_original_aspect_ratio=decrease')
 assert.equal(stage.composite,'[still][v]overlay=(W-w)/2:396+(810-h)/2')
 assert.equal(stage.css+stage.dissolve+stage.onFrame,'')
}
for(const [width,height] of [[3,4],[2,3],[9,16]]){
 for(const anchor of [0,.5,1]){
   const stage=stageFor({studio:{anchorX:anchor,anchorY:anchor}},width,height)
   const {w,h,x,y}=stage
   assert(stage.kind==='portrait'&&x<=0&&y<=0&&x+w>=1080&&y+h>=1206)
   assert(w===1080||h===1206)
   assert(Math.abs(w*height-h*width)<=Math.max(width,height))
   assert(stage.css.includes('linear-gradient')&&!stage.dissolve&&!stage.onFrame)
 }
}
assert.throws(()=>stageFor({studio:{profile:'asiana'}},3,4))
assert.throws(()=>stageFor({studio:{anchorX:.5}},4,3))
for(const {slug,sceneFonts=[],sceneLicense} of JSON.parse(read('works.json')))
for(const file of [...sceneFonts.map(f=>f+'.ttf'),sceneLicense].filter(Boolean)){
 const bytes=readFileSync('fonts/'+file)
 assert(bytes.equals(readFileSync('out/fonts/'+file)))
 const data=file.endsWith('.ttf')?bytes.toString('base64'):bytes.toString().trim()
 for(const path of ['studio/'+slug+'.html','live/'+slug+'/index.html']){
   assert(read(path).includes(data),'Missing '+file+' in '+path)
 }
}
for(const work of JSON.parse(read('works.json'))){
 const html=read('studio/'+work.slug+'.html')
 assert(!/__STAGE__|__FRAME__/.test(html))
 const [,width,height]=html.match(/<canvas width="(\d+)" height="(\d+)"/)
 const stage=stageFor(work,+width,+height)
 assert.equal(html.includes('section::after'),+height>+width)
 assert.equal(html.includes("setProperty('--heading'"),work.slug==='asiana')
 if(work.layout==='station')assert(stage.kind==='landscape'&&width*3===height*4)
 if(work.slug==='asiana')assert(stage.kind==='asiana'&&stage.y===0&&stage.dissolve)
}

// The studio heading and the lettering drawn inside the scene are independent.
const flight={slug:'fixture',title:'Thank you ASIANA!'}
assert.equal(studioTitle(flight).text,'《Thank you ASIANA!》')
for(const work of JSON.parse(read('works.json'))){
 const plan=studioTitle(work)
 const html=read('studio/'+work.slug+'.html')
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 assert.equal(plan.font,'700 '+plan.size+'px BusanDandiGothic')
 assert(html.includes('<h1>'+escape(plan.text)+'</h1>'),work.slug)
 assert.equal(plan.text,'《'+work.title+'》')
 assert(plan.width<=760)
 for(const page of ['index.html',work.slug+'/index.html']){
   assert(read(page).includes('<h1>'+escape(plan.text)+'</h1>'),work.slug+' '+page)
 }
 assert(html.includes('font:700 '+plan.size/10.8+'cqw/1.18 BusanDandiGothic'))
}
for(const invalid of [{titleRows:['Thank you','ASIANA!']},{titleFace:'Fraunces'},
 {title:'Thank you\nASIANA!'},{title:'《Thank you ASIANA!》'},{studio:{headingFont:'serif'}}]){
 assert.throws(()=>studioTitle({...flight,...invalid}))
}
import {guardScene} from './render.mjs'
import {createCanvas} from '@napi-rs/canvas'
const scenePen=guardScene(createCanvas(64,64)).getContext('2d')
scenePen.fillText('첫 줄\n둘째 줄\n셋째 줄',0,10)
assert.throws(()=>scenePen.fillText('《',0,10))
assert.throws(()=>scenePen.strokeText('》',0,10))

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

// The first and last rows must both reach the clear band above the lower controls.
import {fitTitle,scrollPlan,scrollOffset} from './composition.mjs'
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
   const seen=new Set()
   for(let i=0;i<plan.frames;i++){
     const shift=scrollOffset(plan,i/plan.fps)
     const first=Math.max(0,Math.ceil((94+shift-plan.top)/plan.line))
     for(let row=first;row<rows.length&&plan.top+row*plan.line-shift<340;row++)seen.add(row)
   }
   assert.equal(seen.size,rows.length,slug+' lines outside clear area')
 }
 console.log('Full scroll checked',slug,count)
}
const long=fitTitle('비가 그친 어느 여름날 부산역 앞 광장에서 올려다본 구름과 푸른 하늘의 기억')
assert(long.rows.length>1&&long.rows.length*long.leading<=126)

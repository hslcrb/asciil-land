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

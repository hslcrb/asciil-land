import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'

const read=name=>readFileSync('out/'+name,'utf8')
const journal=read('journal/index.html')
assert(journal.includes('/docs/visual-guide.webp'))
assert(readFileSync('docs/visual-guide.webp').equals(readFileSync('out/docs/visual-guide.webp')))
for(const {slug,asset,publishOriginal} of JSON.parse(read('works.json'))){
 const page=read(slug+'/index.html')
 for(const name of ['studio/'+slug+'.html',slug+'-studio.mp4','code/'+slug+'.py','code/'+slug+'.js',slug+'.mp4','downloads/'+slug+'.html']){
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

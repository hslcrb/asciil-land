import {readFileSync} from 'node:fs'
import {GlobalFonts} from '@napi-rs/canvas'
import assert from 'node:assert/strict'

const families=['FrauncesSoft','FrauncesItalic']
for(const family of families){
 const file='fonts/'+family+'.ttf'
 assert(GlobalFonts.registerFromPath(file,family),'Missing '+file)
}
// The browser must have the exact same outlines before sampling the title.
export function lettering(work){
 if(!work.titleFace)return ''
 assert.equal(work.titleFace,'Fraunces')
 return families.map(family=>{
   const data=readFileSync('fonts/'+family+'.ttf').toString('base64')
   return "@font-face{font-family:"+family+";src:url(data:font/ttf;base64,"+data+") format('truetype');font-display:block}"
 }).join('\n')+'\n/* '+readFileSync('fonts/Fraunces-OFL.txt','utf8')+' */'
}

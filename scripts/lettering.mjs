import {readFileSync} from 'node:fs'
import {GlobalFonts} from '@napi-rs/canvas'
import assert from 'node:assert/strict'

const families=[...new Set(JSON.parse(readFileSync('works.json')).flatMap(w=>w.sceneFonts||[]))]
for(const family of families){
 const file='fonts/'+family+'.ttf'
 assert(GlobalFonts.registerFromPath(file,family),'Missing '+file)
}
// The browser must have the exact same outlines before sampling the scene lettering.
export function lettering(work){
 if(!work.sceneFonts?.length)return ''

 return work.sceneFonts.map(family=>{
   const data=readFileSync('fonts/'+family+'.ttf').toString('base64')
   return "@font-face{font-family:"+family+";src:url(data:font/ttf;base64,"+data+") format('truetype');font-display:block}"
 }).join('\n')+'\n/* '+readFileSync('fonts/'+work.sceneLicense,'utf8')+' */'
}

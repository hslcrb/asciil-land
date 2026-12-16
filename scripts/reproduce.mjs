import {readFileSync,unlinkSync} from 'node:fs'
import {render} from './render.mjs'
const work=JSON.parse(readFileSync('works.json')).find(w=>w.slug===process.argv[2])
if(!work)throw Error('Unknown scene')
const digest=await render(work,work.seconds??30,work.slug+'.mp4')
unlinkSync('.surf.raw')
if(digest!==process.argv[3])throw Error('Scene version mismatch')

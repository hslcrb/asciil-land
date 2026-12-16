import assert from 'node:assert/strict'
import {asianaStage} from './asiana-stage.mjs'
import {portraitStage} from './portrait-stage.mjs'

// Original Gwangan composition. Keep the title above the entire frame.
const landscape={
 kind:'landscape',css:'',onFrame:'',dissolve:'',
 fit:'scale=1080:810:force_original_aspect_ratio=decrease',
 composite:'[still][v]overlay=(W-w)/2:396+(810-h)/2',
 background(p){
   p.fillStyle='#0b0b0c'
   p.fillRect(0,0,1080,1920)
 }
}
export function stageFor(work,width,height){
 assert(width>0&&height>0)
 const {profile,...options}=work.studio||{}
 if(profile){
   assert(profile==='asiana'&&work.slug==='asiana','Unknown or misplaced special edition')
   return asianaStage(width,height,work.seconds??30)
 }
 if(height>width)return portraitStage(width,height,options)
 assert(!Object.keys(options).length,'Landscape artwork cannot use portrait framing')
 return landscape
}

import assert from 'node:assert/strict'
import {portraitStage} from './portrait-stage.mjs'

// Keep the upper sky. The in-scene salute takes over at 14.5 seconds.
export function asianaStage(width,height,seconds){
 assert(width*4===height*3&&seconds>=14.5)
 const stage=portraitStage(width,height,{anchorY:0})
 return {...stage,kind:'asiana',
   dissolve:',format=rgba,fade=out:st=13.3:d=1.200:alpha=1',
   onFrame:`qs('main').style.setProperty('--heading',Math.max(0,Math.min(1,(14.5-elapsed)/1.2)))`}
}
